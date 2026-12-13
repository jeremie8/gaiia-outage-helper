import type { Account, Incident, Subscription } from '@oca/shared';
import { GaiiaError, type GaiiaClient } from '../gaiia/client.js';
import {
  AccountForCreditDocument,
  AccountNotesDocument,
  CreateNoteDocument,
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
  toIncidentSummary,
  type GaiiaAccount,
  type GaiiaIncident,
} from '../gaiia/mappers.js';
import { MAX_PAGE_SIZE, paginate } from '../gaiia/paginate.js';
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
  async function fetchIncident(incidentId: string): Promise<Incident> {
    const headers: GaiiaIncident[] = [];
    let impacted;
    try {
      impacted = await paginate(
        async ({ first, after }) => {
          const { incident } = await client.request(IncidentWithImpactedAccountsDocument, {
            id: incidentId,
            first,
            after,
          });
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
    const accountIds = [...new Set(impacted.map((row) => row.account.id))];
    return mapIncident(header, accountIds);
  }

  async function fetchAccount(
    accountId: string,
  ): Promise<{ account: Account; subscriptions: Subscription[] }> {
    const headers: GaiiaAccount[] = [];
    const rawSubscriptions = await paginate(
      async ({ first, after }) => {
        const { account } = await client.request(AccountForCreditDocument, {
          id: accountId,
          first,
          after,
        });
        if (!account) {
          throw new DataSourceError('ACCOUNT_NOT_FOUND', `account ${accountId} not found`);
        }
        headers.push(account);
        return account.billingSubscriptions;
      },
      { maxPageSize: MAX_PAGE_SIZE.billingSubscriptions },
    );
    const [header] = headers;
    if (!header) throw invalidData(`account ${accountId}`, 'no account returned');
    return {
      account: mapAccount(header),
      subscriptions: rawSubscriptions.map((raw) => mapSubscription(raw, accountId)),
    };
  }

  return {
    async listIncidents() {
      const rows = await paginate(
        async ({ first, after }) =>
          (await client.request(ListIncidentsDocument, { first, after })).incidents,
        { maxPageSize: MAX_PAGE_SIZE.default },
      );
      const incidents = await mapWithConcurrency(
        rows.map((row) => row.id),
        MAX_CONCURRENT_REQUESTS,
        (incidentId) =>
          // One malformed incident must not hide the others; opening it still reports the error.
          fetchIncident(incidentId).catch((error: unknown) => {
            if (error instanceof DataSourceError && error.code === 'INVALID_DATA') return null;
            throw error;
          }),
      );
      return incidents.filter((incident) => incident !== null).map(toIncidentSummary);
    },

    async getIncidentContext(incidentId) {
      const incident = await fetchIncident(incidentId);
      const fetched = await mapWithConcurrency(
        incident.impactedAccountIds,
        MAX_CONCURRENT_REQUESTS,
        fetchAccount,
      );
      return assembleIncidentContext({
        incident,
        accounts: fetched.map((entry) => entry.account),
        subscriptions: fetched.flatMap((entry) => entry.subscriptions),
        fetchedAt: now().toISOString(),
      });
    },

    async listAccountNotes(accountId) {
      const notes = await paginate(
        async ({ first, after }) => {
          const { account } = await client.request(AccountNotesDocument, {
            id: accountId,
            first,
            after,
          });
          if (!account) {
            throw new DataSourceError('ACCOUNT_NOT_FOUND', `account ${accountId} not found`);
          }
          return account.notes;
        },
        { maxPageSize: MAX_PAGE_SIZE.default },
      );
      return notes.map(mapNote);
    },

    async createAccountNote(accountId, html) {
      const { createNote } = await client.request(CreateNoteDocument, {
        input: { linkedEntityId: accountId, linkedEntityType: 'ACCOUNT', content: html },
      });
      if (!createNote.note) {
        throw invalidData(`note on account ${accountId}`, 'createNote returned no note');
      }
      return { id: mapNote(createNote.note).id };
    },
  };
}
