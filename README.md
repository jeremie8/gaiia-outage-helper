# Outage Credit Assistant

## What it is

An ISP agent reviews outage credits for a gaiia incident and adjusts which accounts are included. They edit customer notices and approve the result. Approval writes one note per account and exports a CSV for billing because gaiia has no credit mutation.

## Screenshots

![Accounts tab](docs/screenshots/accounts.png)
![Customer notices tab](docs/screenshots/notices.png)
![Approval result](docs/screenshots/approval.png)

## Quick start

Prerequisites: Node ≥ 22.13 and pnpm.

```sh
pnpm install
pnpm dev:mock # no API key needed
```

For live mode, put your key in `.env` and start the app:

```sh
cp .env.example .env
# Set GAIIA_API_KEY in .env
pnpm dev
```

## A tour of the app

- Choose an incident; ongoing incidents are previews and cannot be approved.
- On **Accounts**, review the calculated credits and include or exclude accounts.
- On **Customer notices**, edit templates and individual messages.
- **Approve** to write notes and download the billing CSV.
- Re-run an incident after changes to calculate the difference; open **History** to see past runs.
- Use **Reset test data** in the top bar to delete the app's notes and run history and start over.
- Use the top-bar ⚙ to edit the default policy, saved to `config/credit-policy.json`. The incident's policy button sets an override for that incident.

## How credits are calculated

| Default rule | Calculation |
|---|---|
| Minimum | At least 4 hours of affected service per subscription. |
| Rounding | Round affected time up to whole days and money up to the cent. |
| Billing period | Use the account's monthly period containing the outage start; fall back to that calendar month. |
| Cap | At most one effective monthly price per subscription. |
| Eligible plans | Recurring main-service charges in service during the outage; exclude prepaid, one-time, discounts, fees and category OTHER. |

For a three-day outage in a 30-day period, a $57.99 monthly plan earns $57.99 × 3 ÷ 30 = **$5.80**, rounded up. See [the spec](prompts/SPEC.md) for service intervals, pricing and other rules.

## Architecture

```text
web  <---->  api  <---->  gaiia or fixtures
  \             /
   packages/core
```

- `apps/web`: React review, notice and approval interface.
- `apps/api`: Fastify API, gaiia access, notes and run storage.
- `packages/core`: shared credit, CSV, note, run and notice logic.
- `packages/shared`: domain types and validation schemas.

## What's real vs. simulated

- **Real:** reading incidents, accounts and subscriptions from gaiia, and writing notes.
- **Simulated:** applying credits is a note plus a CSV; email and SMS are not sent, and their text is saved in the note.
- **Mock mode:** uses fixtures only.

## Cut, and what I'd do next

- Apply credits in gaiia and send notices when suitable APIs and production safeguards are available.
- Add authentication and hosting for more than one local user; consider webhooks for automatic updates.
- Address taxes, metered or tiered pricing, and currency conversion if needed. The POC uses pre-tax values and groups totals by currency.

## How it was built

A coordinator split the work into prompts, each run in a fresh session and worktree with one commit. I reviewed each result before the coordinator integrated it. The [journal summary](prompts/README.md) tells the story and links to the full record.

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | Install everything. |
| `pnpm dev` | Start API on :3001 and web on :5173; use live mode if `GAIIA_API_KEY` is set, otherwise mock. |
| `pnpm dev:mock` | Force mock mode. |
| `pnpm typecheck` | Type-check all packages. |
| `pnpm lint` | Run ESLint and Prettier check. |
| `pnpm test` | Run Vitest in every package. |
| `pnpm build` | Build all packages and apps. |
| `pnpm codegen` | Regenerate gaiia types from `docs/schema.graphql`. |
| `pnpm seed` | Seed the sandbox and snapshot fixtures. |
| `pnpm seed --reset-notes` | Delete app approval notes from seeded incidents for repeat testing. |
