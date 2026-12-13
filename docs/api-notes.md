# gaiia API notes

Facts verified against the sandbox on 2026-12-10, with read-only queries. Full schema: [`schema.graphql`](./schema.graphql) (introspected SDL). Exploration helper: `node --env-file=.env scripts/explore/gql.mjs <file.graphql>` (prints rate-limit headers to stderr, JSON to stdout).

## Basics

- Endpoint: `POST https://api.gaiia.com/api/v1`, JSON body `{ query, variables }`.
- Auth header: `X-Gaiia-Api-Key: $GAIIA_API_KEY`. Never log it.
- All timestamps are UTC ISO strings. Formats vary: incidents return `2025-05-12T07:00:00.000Z`, subscriptions return `2023-08-01T14:02:59+00:00`. Parse with `Date`, never compare strings.
- Money is integer cents ("smallest currency unit") everywhere. Currency is an enum: `CAD | USD | ARS | COP | BMD | GBP | EUR`. The sandbox is 100% `USD`.
- Docs pages are a client-rendered SPA. The text below was read from the docs JS bundle (`app.gaiia.com/static/js/*.chunk.js`), not from a browser.

## Rate limits (docs: /docs/rate-limits)

- Leaky bucket, **20,000 points per application**. Points refill over time. The refill rate is **not documented**.
- Cost "is calculated based on multiple factors, including the number of records returned". Observed: `accounts(first: 250) { nodes { id } }` costs 251; `first: 101` costs 102. Cost follows the **requested** `first`, not the rows returned: `account { notes(first: 250) }` costs 252 even when the account has no notes. Ask for page sizes you actually need.
- `totalCount` adds cost (the API reads every record). Request it on the first page only, if at all.
- Separate per-query cap: estimated nodes > **500,000** is rejected with `MAX_NODE_LIMIT_EXCEEDED`, before any points are deducted.
- Every response carries headers: `X-Rate-Limit-Allowed`, `X-Rate-Limit-Cost`, `X-Rate-Limit-Limit`, `X-Rate-Limit-Used`, `X-Rate-Limit-Remaining`, and `X-Rate-Limit-Retry-At` when rejected.
- When exceeded: GraphQL error `extensions.code = "RATE_LIMITED"` with `cost, limit, used, remaining, retryAt`. Correct handling: wait until `retryAt`, then retry once. The docs say to rely only on headers/extensions, not on computed costs.
- For this app (tens of accounts per incident) the budget is irrelevant in practice, but the client must still honor `RATE_LIMITED` + `retryAt`.

## Pagination (docs: /docs/pagination)

- Relay cursor connections: `first`/`after` forward, `last`/`before` backward. `first` and `last` are mutually exclusive on billing fields.
- Connection = `{ edges { cursor node }, nodes, pageInfo { hasNextPage hasPreviousPage startCursor endCursor }, totalCount }`.
- Default page size **50**, documented max **250**. Some fields override it. Verified limits:

| Field | Max `first` | Over the limit |
|---|---|---|
| top-level lists (`accounts`, `incidents`, `billingSubscriptions`, `notes`, …) | 250 | HTTP **500**, `extensions.code = "EXCESSIVE_PAGINATION"`, message `"first" needs to be less than or equal to 250.` |
| `Incident.impactedAccounts` | 250 | same |
| `Account.notes` | 250 | same |
| `Account.billingSubscriptions` | **100** | same |
| `Account.invoices` | **10** | same |

- Gotcha: the pagination error comes back as HTTP 500, not 400. Don't treat every 500 as transient.
- Loop on `pageInfo.hasNextPage` with `after: endCursor`. Nested connections need their own loop (rare at our sizes; implement once in a helper).

## Global IDs (docs: /docs/global-ids)

- Format `{snake_case_type}_{shortUuid}`, e.g. `account_pwE84wz4Mw15LPX5YE8Z3o`, `incident_3KvR4AZGWxLFctDi4sWbuK`.
- The short part is the UUID encoded in Flickr base-58 (`short-uuid` library), left-padded to 22 chars. Stable; treat as opaque strings.

## Errors (docs: /docs/errors, /docs/bulk-mutations)

- Most errors return **HTTP 200**.
- Expected mutation errors are data: `result { <entity> errors { code message } }`. Example: `createIncident` → `CreateIncidentResult { incident, errors: [CreateIncidentError { code: INVALID_DATE | DUPLICATE_NETWORK_SITE, message }] }`.
- Other errors are top-level GraphQL `errors[]` with `message` and `extensions.code`. Seen: `GRAPHQL_VALIDATION_FAILED` (HTTP 400), `EXCESSIVE_PAGINATION` (HTTP 500), `INCIDENT_NOT_FOUND` (HTTP 200, `incident(id)` with an unknown id), `RATE_LIMITED`, `MAX_NODE_LIMIT_EXCEEDED`.
- Bulk mutations say in their description whether they are "Partial success" or "All-or-nothing". `addImpactedAccountsToIncident` is **All-or-nothing**: if any account does not exist, none is added (`SOME_ACCOUNTS_DO_NOT_EXIST`).
- Gateway/network failures: 4xx/5xx or no response. You don't know what was written; re-query before retrying a mutation.

## Billing period: where it lives

**There is no billing interval field (monthly, yearly, …) on `Product`, `ProductVersion` or `BillingSubscription`.** Recurrence is per account, and every observed cycle is one calendar month.

- `Account.billingSettings: BillableEntitySettings`:
  - `billingCycleEnabled: Boolean!` — sandbox: `true` for 13 of 61 accounts, `false` for 48.
  - `billingPeriodDay: Int` — the day of month the period starts. Sandbox values: 1, 2, 3, 5, 6, 7, 8, 21, 26, 28; **`null` for 47 of 61 accounts** (all with the cycle disabled).
  - `invoiceDay: Int` — same values as `billingPeriodDay` in every sampled account.
  - `minimumMonthsToBill: Int!` — `1` everywhere. Confirms the unit is months.
  - `nextInvoiceDate: Date`.
- `Invoice.fromDate` / `toDate` (`Date`, inclusive): all 50 sampled subscription invoices span exactly one calendar month minus a day, starting on the account's `billingPeriodDay` (e.g. `2026-01-03 → 2026-02-02`, `2026-06-01 → 2026-06-30`). Period length is therefore 28–31 days, depending on the month.
- `Product.numberOfRecurrences` = how many cycles a fee/discount is billed before it expires (`2` on one discount), not the interval.
- `BillingSubscription.numberOfRecurrenceDelay` = cycles skipped before billing starts. Null in the sandbox.
- `BillingCycleAnchor { currentPeriodStart currentPeriodEnd }` exists in the schema but no queryable field returns it.

Consequence for the formula: "billing period" = the calendar-month period that contains the outage, anchored on `billingPeriodDay`. For accounts with `billingPeriodDay = null`, there is no period to anchor on. See SPEC.md, Open questions.

## Real values: `paymentStrategy`, `usageType`, product types

From all 72 sandbox subscriptions (`billingSubscriptions(first: 100)`, one page, `hasNextPage: false`):

| status | paymentStrategy | usageType | product.type | productCategory.type | count |
|---|---|---|---|---|---|
| ACTIVE | RECURRING | LICENSED | DEBIT | INTERNET_PLAN | 52 |
| PENDING | RECURRING | LICENSED | DEBIT | INTERNET_PLAN | 7 |
| CANCELLED | RECURRING | LICENSED | DEBIT | INTERNET_PLAN | 9 |
| ACTIVE | RECURRING | LICENSED | DEBIT | OTHER ("Additional Router") | 1 |
| ACTIVE / SUSPENDED / CANCELLED | RECURRING | LICENSED | DISCOUNT | OTHER ("discount") | 1 / 1 / 1 |

- `PaymentStrategy: ONE_TIME | RECURRING | PREPAID`. Schema: "how the product can be debited by the billing system". Only `RECURRING` exists in the sandbox. `ONE_TIME` = billed once (install fee). `PREPAID` is not observable here; meaning inferred from the name only.
- `UsageType: LICENSED | METERED`. Schema: "how the product can be used by the customer". Only `LICENSED` exists (flat price × quantity). `METERED` would be billed from `usageRecords`; no example to confirm.
- `ProductType: DEBIT | DISCOUNT | FEE`. Discounts are separate recurring subscriptions with a **positive** `price` (e.g. 1111 = $11.11 off). `ProductVersion.percentage` + `percentageApplicationType` exist for percentage discounts/fees; all null in the sandbox.
- `ProductCategoryType: INTERNET_PLAN | MOBILE_PLAN | MOBILE_ADD_ON | OTHER | VOICE_PLAN | TV_PLAN | TV_ADD_ON`. Equipment rental (the Router, $4.50/month) is `DEBIT` + `RECURRING` + category `OTHER`. **There is no equipment flag.**
- Prices in the sandbox: Super 500 = 5799, Mega 250 = 3699, Router = 450, discounts 1111 and 1000 (cents, USD).
- `customPrice`, `discountedPrice`, `customPercent`: all null on every sandbox subscription. `quantity` is 1 everywhere.
- `SubscriptionStatus: PENDING | ACTIVE | SUSPENDED | CANCELLED`. Only the **current** status is exposed. `suspendedAt` is the latest suspension; there is no resume timestamp or status history. `unassignedAt` is set on cancelled subscriptions. `activatedAt` is null on pending ones.

## Accounts and communication preferences

- `Account.communicationPreferences { smsMessagingEnabled emailMessagingEnabled }` (account level, booleans). Sandbox sms/email: false/true 26, true/true 15, false/false 19, true/false 1.
- `Account.primaryContact: Contact { email (non-null) mobilePhone homePhone workPhone communicationTypeSubscriptions: [String!]! }`. Every sandbox contact is subscribed to `account-updates, billing-payment-updates, checkout-updates, work-order-updates`. These four are the only types (`communicationTypeGroups`); there is no outage-specific type.
- Account status names seen: Active 16, Pending 36, Lead 5, Inactive 3, Suspended 1.

## Incidents

- `IncidentStatus: ONGOING | RESOLVED | POTENTIAL`; `IncidentSeverity: CRITICAL | LOW | NORMAL | HIGH`.
- `incidents(filters: IncidentFilter)` (note: `filters`, plural). `IncidentFilter { name, status, severity, isArchived: BooleanFilter }`. Archived incidents are hidden unless `isArchived: { equals: true }`. Boolean filters use `equals`, not `eq`.
- `incident(id)` returns `Incident!`; unknown id → top-level error `INCIDENT_NOT_FOUND`.
- Sandbox has 2 incidents, both `ONGOING` since 2025 with `resolvedAt: null`: "Le Test" (1 account, 1 network site) and "Upper Westside - Fiber Service Outage" (9 accounts).
- `impactedAccounts` → `IncidentImpactedAccount { id account addition { id } }`. `addition` is null for older rows.
- `Incident` has no `updatedAt`. Change detection must compare `startedAt` / `resolvedAt` / impacted account ids.

## Notes

- `createNote(input: CreateNoteInput!): CreateNoteResult!` → `{ note }`. **No `errors` field**; failures arrive as top-level GraphQL errors.
- Content is **HTML**: existing notes look like `<div>Test 1</div>`.
- Read back with `Account.notes(filter: { isDeleted: { equals: false }, isReply: { equals: false } }, orderBy: [{ field: CREATED_AT, direction: DESC }])`. Without a filter it includes replies and deleted notes.
- Notes have no external id or metadata field. Idempotency must come from a marker in the content (see SPEC.md).
- **HTML comments are stripped on write** (checked by `pnpm seed --check-notes`, 2026-12-13): `<div>[JV-POC] seed check</div><!-- jv-poc-seed-check -->` reads back as `<div>[JV-POC] seed check</div>`. A hidden marker can't carry the dedupe key; keep the visible `Ref:`.
- `deleteNote(noteId)` returns `errors` (`NOTE_ALREADY_DELETED`, `NOT_NOTE_CREATOR`, `NOTE_NOT_FOUND`). Only the note's creator can delete it. Deleted notes still exist behind `isDeleted`, hence the read filter above.
- No `viewer`/`me` query exists, so the API key's own user id can't be looked up directly to filter `createdBy`.

## Seeding constraints

Verified during sandbox seeding in sessions 11–14.

- `createAccount` needs a primary contact (first/last name, email) and communication preferences. It also needs exactly one of `physicalAddress`, `unitId` or `geoAddressId`. The result carries `errors`.
- US physical addresses require `county`. New accounts require the `Facilities Location` custom field.
- `languagePreference` on `CreateAccountInput` is hand-patched in `docs/schema.graphql` because introspection hides it; refreshing the schema loses the patch.
- `assignBillingSubscriptions` takes `BillingSubscriptionInput[]`:
  - `entityId` (the account) and `productVersionId`;
  - optional `name`, `quantity`, `customPrice`, `discountedPrice` and `customPercent`, each price with a required `reason`;
  - `status` (`PENDING | ACTIVE | SUSPENDED`; default `ACTIVE`).
- **No way to set `activatedAt`.** A seeded subscription starts "now", so it can't overlap a past outage.
- **Billing cycle.** New accounts start with the billing cycle disabled, so their subscriptions can only be `PENDING`. The error for another status is `DISABLED_BILLING_CYCLE_NEEDS_PENDING_STATUS`. No mutation sets `billingSettings` or enables the cycle.
- `cancelBillingSubscriptions` cancels 1–40 subscriptions of one entity (all-or-nothing). There is no delete-account mutation; `updateAccount` can set `deactivationDate`.

## Mutation inputs

```graphql
input CreateIncidentInput {
  name: String!
  description: String
  status: IncidentStatus          # ONGOING | RESOLVED | POTENTIAL
  severity: IncidentSeverity
  startedAt: DateTime!
  resolvedAt: DateTime
  estimatedResolvedAt: DateTime
  impactedNetworkSiteIds: [GlobalID!]
  procedureTemplateIds: [GlobalID!]
}
# -> CreateIncidentResult { incident, errors [{ code: INVALID_DATE | DUPLICATE_NETWORK_SITE, message }] }

input UpdateIncidentInput {
  id: GlobalID!
  startedAt: DateTime!            # required on every update, even if unchanged
  name: String
  description: String
  status: IncidentStatus
  severity: IncidentSeverity
  resolvedAt: DateTime
  estimatedResolvedAt: DateTime
  impactedNetworkSiteIds: [GlobalID!]
}
# -> UpdateIncidentResult { incident, errors [...] }

input AddImpactedAccountsToIncidentInput {
  incidentId: GlobalID!
  accountIds: [GlobalID!]!        # all-or-nothing
}
# -> AddImpactedAccountsToIncidentResult { incident, numberOfNewlyAddedAccounts, errors [{ code: SOME_ACCOUNTS_DO_NOT_EXIST, message, payload }] }

input CreateNoteInput {
  linkedEntityId: GlobalID!
  linkedEntityType: NoteSupportedEntityType!   # ACCOUNT | PROPERTY | PROPERTY_GROUP | ADDRESS | NETWORK_SITE | INCIDENT | COMMERCIAL_ACCOUNT
  content: String!                             # HTML
  isPinned: Boolean
  parentNoteId: GlobalID
}
# -> CreateNoteResult { note }
```

Related, not needed by the core: `removeImpactedAccountsFromIncident` (all-or-nothing), `archiveIncidents(ids, shouldResolve)` (partial success), `updateNote`, `deleteNote`.

## Example queries that worked

Incidents with impacted accounts (cost 47):

```graphql
query Incidents {
  incidents(first: 20) {
    nodes {
      id readableId name status severity startedAt resolvedAt estimatedResolvedAt
      impactedAccounts(first: 250) {
        nodes { id addition { id } account { id readableId displayName } }
        pageInfo { hasNextPage endCursor }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}
```

Everything the credit engine needs for one account:

```graphql
query AccountForCredit($id: GlobalID!) {
  account(id: $id) {
    id readableId displayName
    communicationPreferences { smsMessagingEnabled emailMessagingEnabled }
    primaryContact { email mobilePhone communicationTypeSubscriptions }
    billingSettings { billingCycleEnabled billingPeriodDay invoiceDay currency }
    billingSubscriptions(first: 100) {
      nodes {
        id status quantity assignedAt activatedAt suspendedAt unassignedAt
        customPrice { priceInCents reason }
        discountedPrice { priceInCents reason }
        customPercent { percent reason }
        productVersion {
          id price currency paymentStrategy usageType percentage percentageApplicationType
          product { name type numberOfRecurrences productCategory { name type } }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
}
```

Invoices, to see real billing periods:

```graphql
query { invoices(first: 50) { nodes { fromDate toDate billingReason status entity { id } } } }
```

Notes on an account (dedupe check):

```graphql
query AccountNotes($id: GlobalID!) {
  account(id: $id) {
    notes(
      first: 250
      filter: { isDeleted: { equals: false }, isReply: { equals: false } }
      orderBy: [{ field: CREATED_AT, direction: DESC }]
    ) {
      nodes { id content createdAt }
    }
  }
}
```

The query files used during discovery are in `scripts/explore/`.
