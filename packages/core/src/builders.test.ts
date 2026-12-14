import {
  DEFAULT_POLICY,
  type Account,
  type AccountCredit,
  type CreditLine,
  type IncidentContext,
  type Subscription,
} from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { computeCredits } from './credits/compute.js';
import { buildCsv, buildNoteHtml, runRef } from './index.js';

const INCIDENT_ID = 'incident_3KvR4AZGWxLFctDi4sWbuK';
const REF = `OC-${INCIDENT_ID}-R1`;

function account(id: string, displayName: string, readableId: number): Account {
  return {
    id,
    readableId,
    displayName,
    billingPeriodDay: 1,
    billingCycleEnabled: true,
    communicationPreferences: { email: true, sms: false },
    primaryContact: { email: null, mobilePhone: null, communicationTypeSubscriptions: [] },
  };
}

function subscription(
  id: string,
  accountId: string,
  name: string,
  priceCents: number,
  categoryType: Subscription['product']['categoryType'] = 'INTERNET_PLAN',
): Subscription {
  return {
    id,
    accountId,
    status: 'ACTIVE',
    quantity: 1,
    activatedAt: '2026-01-01T00:00:00Z',
    suspendedAt: null,
    unassignedAt: null,
    customPriceCents: null,
    discountedPriceCents: null,
    customPercent: null,
    productVersion: {
      id: `pv-${id}`,
      priceCents,
      currency: 'USD',
      paymentStrategy: 'RECURRING',
      usageType: 'LICENSED',
    },
    product: { name, type: 'DEBIT', categoryName: 'Internet', categoryType },
  };
}

function contextWith(
  incidentName: string,
  accounts: Account[],
  subscriptions: Subscription[],
): IncidentContext {
  return {
    incident: {
      id: INCIDENT_ID,
      readableId: 3,
      name: incidentName,
      status: 'RESOLVED',
      severity: 'HIGH',
      startedAt: '2026-06-10T00:00:00Z',
      resolvedAt: '2026-06-13T00:00:00Z',
      estimatedResolvedAt: null,
      impactedAccountIds: accounts.map(({ id }) => id),
    },
    accounts,
    subscriptions,
    fetchedAt: '2026-08-01T00:00:00Z',
  };
}

const compute = (context: IncidentContext) =>
  computeCredits(context, DEFAULT_POLICY, Date.parse('2026-08-01T00:00:00Z'));

function onlyAccount(context: IncidentContext): AccountCredit {
  const [accountCredit] = compute(context).accounts;
  if (accountCredit === undefined) throw new Error('no account');
  return accountCredit;
}

const specContext = contextWith(
  'Upper Westside fiber cut',
  [account('acc-1', '[JV-POC] Alice', 101)],
  [
    subscription('sub-1', 'acc-1', 'Super 500', 5799),
    subscription('sub-2', 'acc-1', 'Router', 450, 'OTHER'),
  ],
);

function withDelta(accountCredit: AccountCredit, previous: number): AccountCredit {
  const lines = accountCredit.lines.map((line): CreditLine => ({
    ...line,
    previouslyCreditedCents: previous,
    deltaCents: Math.max(0, line.creditCents - previous),
  }));
  return { ...accountCredit, lines };
}

describe('runRef', () => {
  it('formats OC-<incidentId>-R<n>', () => {
    expect(runRef(INCIDENT_ID, 1)).toBe('OC-incident_3KvR4AZGWxLFctDi4sWbuK-R1');
    expect(runRef('inc-9', 12)).toBe('OC-inc-9-R12');
  });

  it.each([0, -1, 1.5])('rejects run number %s', (n) => {
    expect(() => runRef(INCIDENT_ID, n)).toThrow(RangeError);
  });
});

describe('buildNoteHtml', () => {
  it('matches the SPEC note layout, with the line text from explainLine', () => {
    expect(buildNoteHtml(onlyAccount(specContext), specContext, runRef(INCIDENT_ID, 1))).toBe(
      [
        '<div><strong>[JV-POC] Outage credit approved: $5.80 USD</strong></div>',
        '<div>Incident: Upper Westside fiber cut (#3), Jun 10 00:00 → Jun 13 00:00 UTC, 72h.</div>',
        '<div>Super 500 — $57.99/month. Outage 72h (Jun 10 00:00 → Jun 13 00:00 UTC), in service the whole time. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 3 ÷ 30 = $5.80.</div>',
        `<div>To be applied by billing. Ref: ${REF}</div>`,
      ].join('\n'),
    );
  });

  it('escapes user-provided text', () => {
    const context = contextWith(
      '<script>alert(1)</script>',
      [account('acc-1', 'x', 1)],
      [subscription('sub-1', 'acc-1', '<script>"Fiber" & co</script>', 5799)],
    );
    const html = buildNoteHtml(onlyAccount(context), context, REF);
    expect(html).not.toContain('<script>');
    expect(html).toContain('Incident: &lt;script&gt;alert(1)&lt;/script&gt; (#3)');
    expect(html).toContain('&lt;script&gt;&quot;Fiber&quot; &amp; co&lt;/script&gt; — $57.99');
  });

  it('totals the delta and explains it when deltaCents is set', () => {
    const html = buildNoteHtml(withDelta(onlyAccount(specContext), 194), specContext, REF);
    expect(html).toContain('Outage credit approved: $3.86 USD</strong>');
    expect(html).toContain('Already credited $1.94; this run adds $3.86.');
  });

  it('lists one total per currency', () => {
    const cad = subscription('sub-2', 'acc-1', 'TV', 3000);
    const context = contextWith(
      'Cut',
      [account('acc-1', 'A', 1)],
      [
        subscription('sub-1', 'acc-1', 'Super 500', 5799),
        { ...cad, productVersion: { ...cad.productVersion, currency: 'CAD' } },
      ],
    );
    expect(buildNoteHtml(onlyAccount(context), context, REF)).toContain(
      'Outage credit approved: $5.80 USD + CA$3.00 CAD</strong>',
    );
  });

  it('throws when nothing is payable', () => {
    expect(() => buildNoteHtml(withDelta(onlyAccount(specContext), 580), specContext, REF)).toThrow(
      RangeError,
    );
  });
});

describe('buildCsv', () => {
  const header =
    'run_ref,incident_id,incident_name,outage_start_utc,outage_end_utc,account_id,account_readable_id,account_name,subscription_id,product_name,currency,monthly_price,credited_days,period_days,credit_amount,explanation';

  const rowsOf = (csv: string) => csv.split('\r\n').slice(1, -1);

  it('starts with the SPEC header and ends every record with CRLF', () => {
    const csv = buildCsv(compute(specContext), specContext, REF);
    expect(csv.startsWith(`${header}\r\n`)).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
  });

  it('writes one row per credited line with decimal amounts, omitting zero lines', () => {
    const rows = rowsOf(buildCsv(compute(specContext), specContext, REF));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toBe(
      `${REF},${INCIDENT_ID},Upper Westside fiber cut,2026-06-10T00:00:00.000Z,2026-06-13T00:00:00.000Z,acc-1,101,[JV-POC] Alice,sub-1,Super 500,USD,57.99,3,30,5.80,"Super 500 — $57.99/month. Outage 72h (Jun 10 00:00 → Jun 13 00:00 UTC), in service the whole time. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 3 ÷ 30 = $5.80."`,
    );
  });

  it('quotes fields containing a comma or a quote', () => {
    const context = contextWith(
      'Cut',
      [account('acc-1', 'Smith, "Bob"', 1)],
      [subscription('sub-1', 'acc-1', 'Fiber', 5799)],
    );
    const [row] = rowsOf(buildCsv(compute(context), context, REF));
    expect(row).toContain(',1,"Smith, ""Bob""",sub-1,Fiber,');
  });

  it('quotes fields containing a line break', () => {
    const context = contextWith(
      'Cut',
      [account('acc-1', 'Line\nBreak', 1)],
      [subscription('sub-1', 'acc-1', 'Fiber', 5799)],
    );
    expect(buildCsv(compute(context), context, REF)).toContain(',1,"Line\nBreak",sub-1,');
  });

  it('throws when a credited account is missing from the context', () => {
    expect(() => buildCsv(compute(specContext), { ...specContext, accounts: [] }, REF)).toThrow(
      RangeError,
    );
  });

  it('uses deltaCents when set and drops lines with a zero delta', () => {
    const context = contextWith(
      'Cut',
      [account('acc-1', 'A', 1), account('acc-2', 'B', 2)],
      [
        subscription('sub-1', 'acc-1', 'Super 500', 5799),
        subscription('sub-2', 'acc-2', 'Mega 250', 3699),
      ],
    );
    const result = compute(context);
    const [first, second] = result.accounts;
    if (first === undefined || second === undefined) throw new Error('missing accounts');
    const rows = rowsOf(
      buildCsv(
        { ...result, accounts: [withDelta(first, 194), withDelta(second, 370)] },
        context,
        REF,
      ),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain(',sub-1,Super 500,USD,57.99,3,30,3.86,');
    expect(rows[0]).toContain('Already credited $1.94; this run adds $3.86.');
  });

  it('returns only the header when nothing is payable', () => {
    const csv = buildCsv({ ...compute(specContext), accounts: [] }, specContext, REF);
    expect(csv).toBe(`${header}\r\n`);
  });
});

it.each(['=', '+', '-', '@', '\t', '\r'])('escapes formula prefix %s in text', (prefix) => {
  const context = contextWith(
    prefix + 'formula',
    [account('acc-1', 'Name', 1)],
    [subscription('sub-1', 'acc-1', 'Plan', 100)],
  );
  expect(buildCsv(compute(context), context, REF)).toContain("'" + prefix + 'formula');
});

it('keeps numeric negative values unescaped', () => {
  const result = compute(specContext);
  result.accounts[0]!.lines[0]!.creditedDays = -1;
  expect(buildCsv(result, specContext, REF)).toContain(',-1,');
});

it('escapes notice text and keeps the reference last', () => {
  const email = buildNoteHtml(onlyAccount(specContext), specContext, REF, false, {
    accountId: 'acc-1',
    channel: 'email',
    subject: '<subject>',
    body: 'Hello &\nbye',
  });
  expect(email).toContain(
    '<div>Customer notified by email: &lt;subject&gt;</div>\n<div>Hello &amp;<br>bye</div>',
  );
  expect(email.endsWith(`<div>To be applied by billing. Ref: ${REF}</div>`)).toBe(true);
  const sms = buildNoteHtml(onlyAccount(specContext), specContext, REF, false, {
    accountId: 'acc-1',
    channel: 'sms',
    body: '<hi>\nbye',
  });
  expect(sms).toContain('<div>Customer notified by SMS</div>\n<div>&lt;hi&gt;<br>bye</div>');
  expect(sms.endsWith(`<div>To be applied by billing. Ref: ${REF}</div>`)).toBe(true);
});
