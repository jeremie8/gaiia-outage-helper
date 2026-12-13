import { render } from '@testing-library/react';
import { DEFAULT_POLICY, incidentContextResponseSchema } from '@oca/shared';
import { computeCredits } from '@oca/core';
import { expect, it, vi } from 'vitest';
import { RunsPanel } from '../runs/RunsPanel.js';
import { NoticesPanel } from '../notices/NoticesPanel.js';
import { PolicyEditorPanel } from '../policy-editor/PolicyEditorPanel.js';

it('renders no content for the extension panels', () => {
  const context = incidentContextResponseSchema.parse({
    incident: {
      id: 'i',
      readableId: 1,
      name: 'Outage',
      status: 'ONGOING',
      severity: 'HIGH',
      startedAt: '2026-06-10T00:00:00Z',
      resolvedAt: null,
      estimatedResolvedAt: null,
      impactedAccountIds: [],
    },
    accounts: [],
    subscriptions: [],
    fetchedAt: '2026-06-10T00:00:00Z',
    priorRuns: [],
  });
  const result = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'));
  const { container } = render(
    <>
      <RunsPanel context={context} result={result} />
      <NoticesPanel context={context} result={result} excludedAccountIds={[]} />
      <PolicyEditorPanel policy={DEFAULT_POLICY} basePolicy={DEFAULT_POLICY} onChange={vi.fn()} />
    </>,
  );
  expect(container.childNodes).toHaveLength(0);
});
