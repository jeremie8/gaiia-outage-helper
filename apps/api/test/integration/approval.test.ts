import { computeCredits, draftNotices, DEFAULT_NOTICE_TEMPLATES } from '@oca/core';
import {
  DEFAULT_POLICY,
  policySettingsSchema,
  creditRunSchema,
  creditRunSummarySchema,
  type Notice,
} from '@oca/shared';
import { expect, it, vi } from 'vitest';
import { buildApp } from '../../src/app.js';
import { createMockDataSource } from '../../src/datasource/mock.js';
import { createSqliteRunStore } from '../../src/extensions/runs/sqlite-store.js';

it('saves the incident policy and edited notices with an approved run', async () => {
  const mock = createMockDataSource();
  const incident = (await mock.listIncidents()).find((item) => item.status === 'RESOLVED');
  if (!incident) throw new Error('Missing resolved fixture');
  const original = await mock.getIncidentContext(incident.id);
  const context = {
    ...original,
    accounts: original.accounts.map((account) => ({
      ...account,
      communicationPreferences: { email: true, sms: false },
      primaryContact: {
        email: 'test@example.com',
        mobilePhone: null,
        communicationTypeSubscriptions: [],
      },
    })),
  };
  const createAccountNote = vi.fn((id: string, html: string) =>
    Promise.resolve({ id: `${id}-${html.length}` }),
  );
  const app = await buildApp({
    dataSource: {
      ...mock,
      getIncidentContext: () => Promise.resolve(context),
      listAccountNotes: () => Promise.resolve([]),
      createAccountNote,
    },
    dataSourceKind: 'mock',
    policy: DEFAULT_POLICY,
    runStore: createSqliteRunStore(':memory:'),
  });
  const policy = { ...DEFAULT_POLICY, minimumOutageHours: 0 };
  expect(
    (
      await app.inject({
        method: 'PUT',
        url: `/api/incidents/${incident.id}/policy`,
        payload: policy,
      })
    ).statusCode,
  ).toBe(200);
  const effective = policySettingsSchema.parse(
    (await app.inject(`/api/incidents/${incident.id}/policy`)).json(),
  ).policy;
  expect(effective).toEqual(policy);
  const credits = computeCredits(context, effective, Date.now());
  const notices: Notice[] = draftNotices(context, credits, DEFAULT_NOTICE_TEMPLATES).map(
    (notice) =>
      notice.channel === 'email' ? { ...notice, body: `Edited ${notice.accountId}` } : notice,
  );
  expect(notices.some((notice) => notice.channel === 'email')).toBe(true);
  const response = await app.inject({
    method: 'POST',
    url: `/api/incidents/${incident.id}/approve`,
    payload: {
      policy: effective,
      excludedAccountIds: [],
      expectedTotalsByCurrency: credits.totalsByCurrency,
      notices,
    },
  });
  expect(response.statusCode).toBe(200);
  const runs = creditRunSummarySchema
    .array()
    .parse((await app.inject(`/api/incidents/${incident.id}/runs`)).json());
  const run = creditRunSchema.parse((await app.inject(`/api/runs/${runs[0]!.id}`)).json());
  expect(run.policy).toEqual(policy);
  for (const notice of notices.filter((item) => item.channel === 'email')) {
    expect(createAccountNote.mock.calls.find(([id]) => id === notice.accountId)?.[1]).toContain(
      notice.body,
    );
  }
  await app.close();
});
