# Outage Credit Assistant — Spec

Status: policy decisions answered by the human on 2026-12-11 (see [Decisions](#decisions)). Every policy value is a per-ISP setting; the values below are the defaults.

## Problem

When a network incident takes customers offline, an ISP usually owes them a service credit. gaiia already knows which accounts were hit (`Incident.impactedAccounts`) and what each one pays (`Account.billingSubscriptions`). Nothing turns that into credits. Today someone does it by hand in a spreadsheet: slow, inconsistent between incidents, and hard to audit. The public API has no mutation to apply a credit, so the output must be something the billing team can act on, plus a trace in gaiia that support can see.

## User

A billing or support lead at an ISP, after an outage is resolved. They know the incident and the policy. They want a number per customer they can defend, a file billing can process, and a note on each account so frontline support can answer "did I get a credit?" without asking them.

## Scope

### Core

1. **Pick an incident.** List incidents (name, status, severity, start, end, impacted account count). Resolved incidents are creditable. Ongoing ones can be previewed (using "now" as the end), not approved.
2. **Compute credits.** For each impacted account and each of its subscriptions, compute the credit under the active policy. Every number comes with a plain-language explanation.
3. **Review.** Table: one row per account (expandable to its subscription lines), credit, explanation, exclude toggle. Totals per currency, live as rows are excluded.
4. **Approve.** One action that:
   - returns a CSV for the billing team (download in the browser);
   - writes one note per included account in gaiia via `createNote`, so support sees it. Re-running never creates a duplicate note (see [Notes and idempotency](#notes-and-idempotency)).

### Extensions (priority order, cut from the bottom)

- **E1. Credit runs and recalculation.** Every approval is saved as a run. If the incident changes later, the app shows what changed and computes only the difference still owed.
- **E2. Customer notices.** Draft a per-account message, pick the channel from communication preferences, skip opted-out customers. Preview only.
- **E3. Policy editor with live preview.** Edit policy values in the UI; credits and totals update immediately.

## Architecture in one paragraph

`packages/core` holds the credit engine as pure TypeScript (no I/O, no clock). It runs in **both** the browser and the API. The API (`apps/api`, Fastify) fetches the incident and its accounts from gaiia (or from fixtures in mock mode), normalizes them into shared domain types (`packages/shared`), and returns that "incident context" to the web app. The web app (`apps/web`, React) computes credits locally with `core`, so exclusions and policy edits are instant. On approval the web app sends `{ policy, excludedAccountIds, expectedTotals }`; the API recomputes with the same `core` function, rejects the request if totals differ (409), then writes notes and returns the CSV. The server is the authority; the browser is the preview.

## Credit policy

### Definitions

- **Outage window**: `[incident.startedAt, incident.resolvedAt)`. Duration in hours.
- **Service interval** of a subscription: when it was actually being delivered and billed.
  - start = `activatedAt`. Null (`PENDING`) → not in service.
  - end = earliest of `unassignedAt` (cancelled) and, if the current status is `SUSPENDED`, `suspendedAt`. Otherwise open-ended.
  - Limitation: the API exposes only the current status and the latest `suspendedAt`, with no resume time. A subscription suspended and resumed before the outage looks `ACTIVE` and is credited, which is correct. A subscription suspended during a *past* outage and since resumed can't be detected. Accepted for a POC.
- **Affected time** of a subscription = overlap of the outage window and its service interval.
- **Billing period**: one calendar month starting on the account's `billingSettings.billingPeriodDay`. Its length (28–31 days) is the period that contains `startedAt`. There is no other interval in gaiia; see `docs/api-notes.md`. Accounts with `billingPeriodDay = null` (47 of 61 in the sandbox) use the calendar month containing `startedAt` (policy `noBillingPeriodFallback`).
- **Effective monthly price** = first non-null of `customPrice.priceInCents`, `discountedPrice.priceInCents`, `productVersion.price`; then × `quantity`. `customPercent` is ignored; when it is set, the line carries a `customPercentIgnored` warning shown in its explanation.

### Policy values (per ISP, these are the defaults)

| Key | Default | Meaning |
|---|---|---|
| `minimumOutageHours` | `4` | A subscription whose **affected time** is shorter than this earns no credit. 4h00m exactly qualifies. |
| `roundUpToWholeDays` | `true` | Affected time is rounded up to whole days before prorating. |
| `capAtOneBillingPeriod` | `true` | A subscription's credit never exceeds its effective monthly price. |
| `creditablePaymentStrategies` | `[RECURRING]` | `ONE_TIME` (install fees) and `PREPAID` are not credited. |
| `creditableProductTypes` | `[DEBIT]` | `DISCOUNT` and `FEE` lines are not credited. Only main-service charges are credited, at their gross price. |
| `creditableCategoryTypes` | all except `OTHER` | Excludes equipment rental, which has no flag of its own. |
| `excludedStatuses` | `[PENDING]` | Plus the service-interval rule above for `SUSPENDED` / `CANCELLED`. |
| `noBillingPeriodFallback` | `calendarMonth` | Accounts with no `billingPeriodDay`: the calendar month containing `startedAt`. Alternative `fixed30Days`. |
| `noticeRequiredContactSubscription` | `null` | E2. `null`: the account's email/SMS opt-ins decide the channel. A slug such as `account-updates`: the primary contact must also be subscribed to it. |

Cents are always rounded **up**, in the customer's favour. This is fixed, not a setting.

### Where the policy lives

- `DEFAULT_POLICY` in `@oca/shared` holds the defaults above.
- `config/credit-policy.json` holds the default policy. The API validates it at startup and the default policy editor writes changes to it.
- An incident can have its own saved policy; otherwise it uses the current default. Removing its custom policy restores the default.
- `GET /api/policy` returns the default policy. The approved run stores the exact policy used.

### Algorithm, per subscription

1. If the incident is not resolved → the window ends at `now` and the whole result is marked provisional. Approval is disabled.
2. If payment strategy, product type or category is not creditable → 0, reason names the rule.
3. Compute affected time. Empty → 0, reason "not in service during the outage" (pending, cancelled before, suspended before, activated after).
4. If affected time < `minimumOutageHours` → 0, reason "affected for 3h, under the 4h minimum".
5. `creditedDays = ceil(affectedHours / 24)`.
6. `periodDays` = length of the billing period containing `startedAt`. One period and one cap per subscription per incident, even when the outage crosses a period boundary.
7. `raw = price × creditedDays / periodDays`.
8. `credit = min(ceil(raw), price)` in cents: rounded up to the cent, then capped.

Account credit = sum of its lines. Totals are grouped by currency (the sandbox is all USD).

### Explanations

Every line carries structured steps; the UI and note render them as text. Example for a 3-day outage:

> Super 500 — $57.99/month. Outage 72h (Jun 10 00:00 → Jun 13 00:00 UTC), in service the whole time. 72h rounds up to 3 days. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 3 ÷ 30 = **$5.80**.

Zero lines also explain themselves: "Router — not credited: equipment (category OTHER) is excluded by policy."

### Worked examples

All use **Super 500 at $57.99/month** (5799 cents, quantity 1), an account with `billingPeriodDay = 1`, and an incident in June 2026 (period Jun 1 → Jun 30, 30 days), unless stated.

| # | Case | Inputs | Computation | Credit |
|---|---|---|---|---|
| 1 | 2h outage | Jun 10 08:00 → 10:00 | 2h < 4h minimum | **$0.00** |
| 2 | Exactly 4h | Jun 10 08:00 → 12:00 | 4h → 1 day; 5799 × 1 ÷ 30 = 193.3 → up | **$1.94** |
| 3 | 3-day outage | Jun 10 00:00 → Jun 13 00:00 (72h) | 3 days; 5799 × 3 ÷ 30 = 579.9 → up | **$5.80** |
| 4 | 3 days + 2h | Jun 10 00:00 → Jun 13 02:00 (74h) | rounds up to 4 days; 5799 × 4 ÷ 30 = 773.2 → up | **$7.74** |
| 5 | 3 days in a 31-day period | Jul 10 → Jul 13, period Jul 1 → Jul 31 | 5799 × 3 ÷ 31 = 561.2 → up | **$5.62** |
| 6 | Longer than a billing period | Jun 1 00:00 → Jul 16 00:00 (45 days) | period Jun 1 → Jun 30; 5799 × 45 ÷ 30 = 8698.5 → capped at 5799 | **$57.99** |
| 7 | Activated mid-outage | Outage Jun 10 00:00 → Jun 13 00:00; `activatedAt` Jun 11 12:00 | affected 36h → 2 days; 5799 × 2 ÷ 30 = 386.6 → up | **$3.87** |
| 8 | Suspended before the outage | `status SUSPENDED`, `suspendedAt` May 20 | service interval ends May 20, no overlap | **$0.00** |
| 9 | Suspended mid-outage | `status SUSPENDED`, `suspendedAt` Jun 11 12:00, same outage as #3 | affected 36h → 2 days | **$3.87** |
| 10 | Pending subscription | `status PENDING`, `activatedAt` null | not in service | **$0.00** |
| 11 | Cancelled before the outage | `unassignedAt` May 31 | no overlap | **$0.00** |
| 12 | Activated just before resolution | Outage as #3; `activatedAt` Jun 12 21:00 | affected 3h < 4h minimum | **$0.00** |
| 13 | Account with no billing period | Outage as #5 (July), `billingPeriodDay` null | calendar month Jul 1 → Jul 31; same as #5 | **$5.62** |

Account-level example, same 3-day outage as #3, real sandbox products:

| Line | Price | Default rule | Credit |
|---|---|---|---|
| Mega 250 (DEBIT, INTERNET_PLAN) | $36.99 | 3699 × 3 ÷ 30 = 369.9 → up | $3.70 |
| Router (DEBIT, category OTHER) | $4.50 | equipment excluded | $0.00 *($0.45 if the ISP credits `OTHER`)* |
| "test" discount (DISCOUNT) | −$11.11 | discounts not credited | $0.00 |
| **Account total** | | | **$3.70** |

## Notes and idempotency

- One note per included account per run, linked with `linkedEntityType: ACCOUNT`. Content is HTML (gaiia notes are HTML):

  ```html
  <div><strong>[JV-POC] Outage credit approved: $5.80 USD</strong></div>
  <div>Incident: Upper Westside fiber cut (#3), Jun 10 00:00 → Jun 13 00:00 UTC, 72h.</div>
  <div>Super 500 — $57.99/month. Outage 72h (Jun 10 00:00 → Jun 13 00:00 UTC), in service the whole time. 72h is 3 days. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 3 ÷ 30 = $5.80.</div>
  <div>To be applied by billing. Ref: OC-incident_3KvR4AZGWxLFctDi4sWbuK-R1</div>
  ```

- **Dedupe key**: the visible `Ref: OC-<incidentId>-R<runNumber>` string. Before creating, the API reads the account's notes (non-deleted, non-reply) and skips the account if any note contains that ref. The source of truth is gaiia itself, so a re-run from another machine or after wiping local state is still safe. Without E1, `runNumber` is always 1.
- A visible ref is used because gaiia strips HTML comments on write (verified with `pnpm seed --check-notes`), so a hidden marker can't carry the dedupe key.
- Per-account results are reported back: `created`, `already-existed`, `failed (message)`. A partial failure doesn't roll back created notes (there is no transaction); re-running fills the gaps.

## CSV export

One row per credited subscription line of an included account (zero lines omitted). UTF-8, comma-separated, RFC 4180 quoting, header row:

`run_ref, incident_id, incident_name, outage_start_utc, outage_end_utc, account_id, account_readable_id, account_name, subscription_id, product_name, currency, monthly_price, credited_days, period_days, credit_amount, explanation`

Amounts are decimal strings (`5.80`), not cents, because billing reads them by hand. File name: `outage-credits-<incident readableId>-R<run>.csv`.

## E1 — Credit runs and recalculation

- **Run** = `{ id, incidentId, runNumber, approvedAt, incidentSnapshot { name, startedAt, resolvedAt, impactedAccountIds }, policy, lines[{ accountId, subscriptionId, creditCents, currency, explanation }], excludedAccountIds, totals }`.
- On opening an incident with prior runs, compare the current incident with the latest snapshot: window changed, accounts added/removed. Show a banner listing the changes.
- **Delta** per subscription = `max(0, newCredit − sum of credits already approved for it)`. The review table shows "previously credited", "now owed", "delta". Only deltas go into the CSV and notes. Notes use the next run number, so they never collide with earlier refs.
- Credits already given are never changed. Negative deltas (incident shortened) are shown as "over-credited by $X" and are not clawed back.
- An account excluded in an earlier run has 0 previously credited, so it shows its full amount as owed.
- Previous runs are listed per incident and viewable read-only (snapshot, policy, lines, totals).
- **Persistence: SQLite via Node's built-in `node:sqlite`**, one file at `data/credit-runs.sqlite` (git-ignored). Why:
  - zero extra dependency and no native build step (verified working, no flag, on Node 26);
  - transactions, so a run and its lines are written atomically (a JSON file needs hand-rolled temp-file + rename and still has no partial-update safety);
  - "sum of credits per subscription for an incident" is one SQL query;
  - the file can be opened with any SQLite browser for audit.
  - Trade-off: requires Node ≥ 22.13. Acceptable since cloud hosting is out of scope. Inside gaiia this would be a real table (see below).

## E2 — Customer notices

- Pure function in `core`: `(account, accountCredit, incident) → Notice`.
- Channel: email if `communicationPreferences.emailMessagingEnabled` and the primary contact has an email; else SMS if `smsMessagingEnabled` and a `mobilePhone` exists; else **skipped: opted out**.
- If the policy's `noticeRequiredContactSubscription` is set (e.g. `account-updates`), a primary contact not subscribed to it is also **skipped: opted out**. Default `null`.
- Accounts with a $0 credit get no notice.
- Email: subject + short body. SMS: ≤ 160 characters, plain text. Both state the credit amount and the outage window in plain words.
- UI: a panel listing each account, channel badge (Email / SMS / Skipped), and a preview. Nothing is sent.

## E3 — Policy editor with live preview

- A form for every policy value in the table above, validated by the same Zod schema the API uses. It starts from the effective incident policy.
- Changing a value recomputes in the browser via `core` (no round trip) and updates lines and totals immediately.
- The default editor saves to `config/credit-policy.json`; incident policies are stored separately and can be removed to restore the default. The approved run stores the exact policy used.

## Out of scope (whole project)

| Item | Why |
|---|---|
| Webhooks | Credits are computed on demand after an incident; nothing needs pushing in real time. |
| Sending real messages | E2 drafts only; sending to real customers from a POC is a risk with no upside. |
| Applying credits inside gaiia | The public API has no credit mutation; billing applies them from the CSV. |
| Authentication | Single local user; gaiia would supply auth and permissions in production. |
| Cloud hosting | Brief requires local, single-command run only. |
| Taxes on credits | Tax rules vary by jurisdiction and gaiia's tax setup (Avalara); credits are pre-tax amounts. |
| Metered and tiered pricing | No sandbox data to validate it (`usageType` is always `LICENSED`, tiers empty). |
| Multi-currency conversion | Totals are grouped per currency, never converted. |

## How this would live inside gaiia

- **Where**: a "Credits" tab on the Incident page, next to impacted accounts. Same review table, same approve button.
- **Engine**: the pure `core` package maps one-to-one to a domain service in gaiia's billing module. Policy becomes a tenant-level setting with an editor in billing settings (E3).
- **Applying**: instead of a CSV, approval creates credit line items on each account's next invoice (gaiia already has `Invoice.credits`). A `createCredit`-style mutation is the missing piece.
- **Runs**: E1's runs become a `credit_run` / `credit_run_line` table keyed by incident, with the same delta rule. The note becomes a typed activity entry, not free text with a ref.
- **Notices**: E2 plugs into gaiia's existing communication types (add an `outage-updates` type) and mass notifications on incidents (`Incident.massNotificationActions`).
- **Triggers**: suggest a credit run when an incident moves to `RESOLVED`, and again when `resolvedAt` changes after a run.

## Decisions

Answered by the human on 2026-12-11. The rest of this spec already applies them.

1. **Accounts with no billing period**: the calendar month the outage started in. Setting `noBillingPeriodFallback`.
2. **Equipment and discounts**: credit only main-service charges (`DEBIT`, category not `OTHER`), at gross price. Editable per ISP.
3. **`PREPAID`**: not credited.
4. **`customPercent`**: ignored; the line is flagged with a warning.
5. **Quantity**: price × `quantity`.
6. **Ongoing incidents**: preview with "now" as the end; approval only once resolved.
7. **4-hour minimum**: applies to each subscription's affected time. The 4h is a setting.
8. **Rounding**: cents always round up, in the customer's favour.
9. **Activated mid-outage**: credit the overlap.
10. **Recalculation (E1)**: credits already given never change, even if the incident is later shortened. An account excluded from an earlier run shows its full amount as owed in the next run (default, not explicitly confirmed).
11. **Notice channel (E2)**: account-level email/SMS opt-ins by default; requiring a contact subscription is a setting.
12. **Outage crossing two billing periods**: one period (the one containing `startedAt`) and one cap per subscription per incident. Chosen as the simplest; the human had no preference.
13. **Seed data**: the seed may create `[JV-POC]` customers and subscriptions in the sandbox. It creates two incidents:
    - **Incident A** has a fixed past window and links existing sandbox accounts, for realistic data.
    - **Incident B** links new `[JV-POC]` accounts whose subscriptions cover custom price, discounted price, quantity 2, `customPercent`, pending, suspended, equipment and a discount.

    The API limits what can be seeded (see `docs/api-notes.md` "Seeding constraints"):
    - Subscriptions can't be backdated, so incident B starts 2h before they were created. It stays ongoing until `pnpm seed --resolve` closes it.
    - New accounts may need their billing cycle enabled before a subscription can be `ACTIVE`, and the API has no mutation for that.

    Cases the sandbox can't express stay in an offline synthetic fixture (worked examples 1–13).

## Open questions

None blocking. New ones found while building go in each session's summary.
