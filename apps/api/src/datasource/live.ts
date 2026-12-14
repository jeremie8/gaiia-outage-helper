import type { Account, Incident, Subscription } from '@oca/shared';
import { GaiiaError, type GaiiaClient } from '../gaiia/client.js';
import {
  AccountForCreditDocument,
  AccountNotesDocument,
  CreateNoteDocument,
  DeleteNoteDocument,
  IncidentWithImpactedAccountsDocument,
  ListIncidentsDocument,
} from '../gaiia/generated/graphql.js';
import {
  invalidData,
  mapAccount,
  mapIncident,
  assembleIncidentContext,
  mapNote,
  mapSubscription,
} from '../gaiia/mappers.js';
import {
  accountNotesSchema,
  accountPageSchema,
  accountResponseSchema,
  createNoteSchema,
  incidentResponseSchema,
  incidentRowSchema,
  listIncidentsSchema,
  subscriptionWireSchema,
} from '../gaiia/schemas.js';
import { MAX_PAGE_SIZE, paginate } from '../gaiia/paginate.js';
import { incidentSummarySchema } from '@oca/shared';
import { z } from 'zod';
import { DataSourceError, type DataSource } from './types.js';

export const MAX_CONCURRENT_REQUESTS = 4;

export interface LiveDataSourceOptions {
  client: GaiiaClient;
  now?: () => Date;
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  // One shared iterator: each worker pulls the next item when it finishes its current one.
  const queue = items.entries();
  let failed = false;
  const worker = async () => {
    for (const [index, item] of queue) {
      if (failed) return;
      try {
        results[index] = await fn(item);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export function createLiveDataSource({
  client,
  now = () => new Date(),
}: LiveDataSourceOptions): DataSource {
  async function fetchIncident(
    incidentId: string,
  ): Promise<{ incident: Incident; unreadable: number }> {
    const headers: z.infer<typeof incidentResponseSchema>['incident'][] = [];
    let impacted;
    try {
      impacted = await paginate(
        async ({ first, after }) => {
          const { incident } = await client.request(
            IncidentWithImpactedAccountsDocument,
            {
              id: incidentId,
              first,
              after,
            },
            incidentResponseSchema,
          );
          headers.push(incident);
          return incident.impactedAccounts;
        },
        { maxPageSize: MAX_PAGE_SIZE.default },
      );
    } catch (error) {
      if (error instanceof GaiiaError && error.code === 'INCIDENT_NOT_FOUND') {
        throw new DataSourceError('INCIDENT_NOT_FOUND', `incident ${incidentId} not found`);
      }
      throw error;
    }
    const [header] = headers;
    if (!header) throw invalidData(`incident ${incidentId}`, 'no incident returned');
    const ids = impacted.map((row) =>
      z.object({ account: z.object({ id: z.string().min(1) }) }).safeParse(row),
    );
    const accountIds = [...new Set(ids.flatMap((id) => (id.success ? [id.data.account.id] : [])))];
    return {
      incident: mapIncident(header, accountIds),
      unreadable: ids.filter((id) => !id.success).length,
    };
  }

  async function fetchAccount(
    accountId: string,
  ): Promise<{ account: Account; subscriptions: Subscription[] }> {
    const headers: z.infer<typeof accountPageSchema>[] = [];
    const rawSubscriptions = await paginate(
      async ({ first, after }) => {
        const { account } = await client.request(
          AccountForCreditDocument,
          {
            id: accountId,
            first,
            after,
          },
          accountResponseSchema,
        );
        if (account === null) {
          throw new DataSourceError('ACCOUNT_NOT_FOUND', `account ${accountId} not found`);
        }
        const parsed = accountPageSchema.safeParse(account);
        if (
          !parsed.success ||
          (parsed.data.billingSubscriptions.pageInfo.hasNextPage &&
            (!parsed.data.billingSubscriptions.pageInfo.endCursor ||
              parsed.data.billingSubscriptions.pageInfo.endCursor === after))
        )
          throw invalidData(`account ${accountId}`, 'invalid account or subscription connection');
        headers.push(parsed.data);
        return parsed.data.billingSubscriptions;
      },
      { maxPageSize: MAX_PAGE_SIZE.billingSubscriptions },
    );
    const [header] = headers;
    if (!header) throw invalidData(`account ${accountId}`, 'no account returned');
    try {
      return {
        account: mapAccount(header),
        subscriptions: rawSubscriptions.map((raw) => {
          const parsed = subscriptionWireSchema.safeParse(raw);
          if (!parsed.success) throw invalidData(`account ${accountId}`, 'malformed subscription');
          return mapSubscription(parsed.data, accountId);
        }),
      };
    } catch (error) {
      if (error instanceof TypeError)
        throw invalidData(`account ${accountId}`, 'malformed account data');
      throw error;
    }
  }

  return {
    async listIncidents(options) {
      const rows = await paginate(
        async ({ first, after }) =>
          (await client.request(ListIncidentsDocument, { first, after }, listIncidentsSchema))
            .incidents,
        { maxPageSize: MAX_PAGE_SIZE.default },
      );
      return rows.flatMap((row) => {
        try {
          const parsed = incidentRowSchema.parse(row);
          const incident = mapIncident(parsed, []);
          return [
            incidentSummarySchema.parse({
              ...incident,
              impactedAccountCount: parsed.impactedAccounts.totalCount,
            }),
          ];
        } catch {
          if (options?.strict) throw invalidData('incidents', 'unreadable incident');
          console.warn('Skipped an unreadable incident');
          return [];
        }
      });
    },

    async getIncidentContext(incidentId) {
      const { incident, unreadable } = await fetchIncident(incidentId);
      const fetched = await mapWithConcurrency(
        incident.impactedAccountIds,
        MAX_CONCURRENT_REQUESTS,
        async (id) => {
          try {
            return await fetchAccount(id);
          } catch (error) {
            if (
              (error instanceof DataSourceError &&
                (error.code === 'ACCOUNT_NOT_FOUND' || error.code === 'INVALID_DATA')) ||
              (error instanceof GaiiaError &&
                (error.code === 'ACCOUNT_NOT_FOUND' || error.code === 'INVALID_RESPONSE'))
            )
              return null;
            throw error;
          }
        },
      );
      const valid = fetched.filter((entry) => entry !== null);
      const missing = unreadable + fetched.length - valid.length;
      return {
        ...assembleIncidentContext({
          incident,
          accounts: valid.map((entry) => entry.account),
          subscriptions: valid.flatMap((entry) => entry.subscriptions),
          fetchedAt: now().toISOString(),
        }),
        warnings: missing
          ? [
              {
                code: 'IMPACTED_ACCOUNT_UNREADABLE',
                message: `${missing} impacted account${missing === 1 ? " couldn't" : "s couldn't"} be read and ${missing === 1 ? 'was' : 'were'} left out`,
              },
            ]
          : [],
      };
    },

    async listAccountNotes(accountId) {
      const notes = await paginate(
        async ({ first, after }) => {
          const { account } = await client.request(
            AccountNotesDocument,
            {
              id: accountId,
              first,
              after,
            },
            accountNotesSchema,
          );
          if (!account) {
            throw new DataSourceError('ACCOUNT_NOT_FOUND', `account ${accountId} not found`);
          }
          return account.notes;
        },
        { maxPageSize: MAX_PAGE_SIZE.default },
      );
      return notes.map(mapNote);
    },

    async deleteAccountNote(_accountId, noteId) {
      const { deleteNote } = await client.request(
        DeleteNoteDocument,
        { noteId },
        z.object({
          deleteNote: z.object({
            note: z.object({ id: z.string() }).nullable(),
            errors: z.array(z.object({ code: z.string() })).nullish(),
          }),
        }),
      );
      const errors = deleteNote.errors ?? [];
      if (errors.some(({ code }) => code !== 'NOTE_ALREADY_DELETED' && code !== 'NOTE_NOT_FOUND'))
        throw new Error('deleteNote failed');
      if (!deleteNote.note && errors.length === 0) throw new Error('deleteNote returned no note');
    },

    async createAccountNote(accountId, html) {
      const { createNote } = await client.request(
        CreateNoteDocument,
        {
          input: { linkedEntityId: accountId, linkedEntityType: 'ACCOUNT', content: html },
        },
        createNoteSchema,
      );
      if (!createNote.note) {
        throw invalidData(`note on account ${accountId}`, 'createNote returned no note');
      }
      return { id: mapNote(createNote.note).id };
    },
  };
}
