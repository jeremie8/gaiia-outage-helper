# How we built it

## How we worked

A coordinator kept the plan and journal, and gave each fresh session one prompt in its own worktree. Codex and Claude worked on sessions; each agent reviewed its changes and made one commit. The human reviewed results, and the coordinator integrated accepted work, using cherry-picks for parallel branches. The journal records outcomes and lessons; the full entries retain the prompt and review details.

## The build in phases

- **Spec and plan:** Read-only gaiia discovery exposed policy questions; the human answered them before the plan was split into reviewable sessions.
- **Core and data:** Shared types, credit rules, explanations and export builders grew alongside the gaiia client, sandbox seed and offline fixtures.
- **API and web:** Incident routes, approval notes and CSV exports connected to the review and approval screens.
- **UI redesign:** Tailwind, dark mode and a series of table and approval refinements made the workflow easier to scan.
- **Hardening:** The team handled malformed data, CSV safety, clearer errors and repeatable test data.
- **Extensions:** Run history and credit differences, customer notice previews, and a live policy editor were built on shared foundations.
- **Human-driven redesign:** Feedback led to account and notice tabs, editable messages, simpler rows and a policy dialog.
- **Integration and docs:** Cross-feature tests checked policies, notices and runs together; this summary makes the records easier to navigate.

## Sessions

The result is the recorded outcome; a follow-up within an accepted session is noted where relevant.

| Session | Title | Result | Note |
|---|---|---|---|
| 00 | Discovery, spec and plan | Accepted | Discovered API constraints and recorded policy decisions. |
| 01 | Monorepo scaffold | Accepted | Created the workspace and app skeletons. |
| 02 | Shared domain and policy schemas | Accepted | Defined domain and policy validation. |
| 03 | Credit result, API contracts and core contract | Accepted | Defined credit results and API contracts. |
| 04 | Credit rules: window, period, price, eligibility | Accepted | Implemented service windows, periods, prices and eligibility. |
| 05 | Credit computation | Accepted | Calculated credits and tested the worked examples. |
| 08 | gaiia GraphQL client | Accepted | Added GraphQL operations, pagination and rate limits. |
| 06 | Plain-language credit explanations | Accepted | Rendered credit explanations in plain language. |
| 09 | gaiia mappers and live data source | Accepted | Mapped gaiia data into the shared domain. |
| 07 | Note and CSV builders | Accepted | Built approval notes and billing CSVs. |
| 10 | Mock data source and selection | Accepted | Added fixture-backed data and source selection. |
| 11 | Seed incident A | Accepted | Seeded an incident on existing accounts. |
| 12 | Seed test customers and subscriptions | Accepted | Seeded test customers and subscriptions. |
| 13 | Seed incident B and `--resolve` | Accepted | Seeded a second incident and resolution flag. |
| 14 | Offline fixtures and note storage check | Accepted | Captured fixtures and checked note storage. |
| 15 | App factory and ISP credit policy | Accepted | Loaded and served the default policy. |
| 16 | Incident read routes | Accepted | Served incident lists and contexts. |
| 17 | Idempotent note writer | Accepted | Avoided duplicate notes and reported per-account results. |
| 19 | Web: API client and incident list | Accepted | Added a typed API client and incident list. |
| 18 | Approval endpoint | Accepted | Recomputed approvals and returned CSVs. |
| 20 | Web: review state, header and totals | Accepted | Added review state, header and totals. |
| 21 | Web: credit review table | Accepted | Displayed account credits and exclusions. |
| 22 | Web: approve action and CSV download | Accepted | Added confirmation and CSV download. |
| 23 | Web: approval results and stale data | Accepted | Displayed approval results and handled stale totals. |
| 23a | UI foundation with Tailwind | Accepted | Introduced Tailwind, dark mode and shared UI. |
| 23b | Restyle review and approval screens | Accepted | Restyled review and approval screens. |
| 23e | Reset approval notes for repeat testing | Accepted | Enabled repeat testing by resetting POC notes. |
| 23c | Review table that reads at a glance | Accepted | Made account rows more stable and scannable. |
| 23d | Clear approval wording, search and sort | Accepted | Clarified approval effects and added search and sort. |
| 23f | Review header, totals and dialog polish | Accepted | Polished the header, totals and dialog. |
| 23g | Table toolbars and $0 accounts | Accepted | Added table controls and distinguished zero-credit accounts. |
| 23h | Quieter badges | Accepted | Made badges quieter. |
| 24 | E1 groundwork: credit deltas against prior runs | Accepted | Calculated differences against earlier runs. |
| 25 | E2 groundwork: draft customer notices | Accepted | Drafted notices from communication preferences. |
| 26 | E1 groundwork: run store and run routes | Accepted | Stored runs in SQLite and exposed run routes. |
| 27 | Extension seams: API | Accepted | Connected run storage to approval and context routes. |
| 23k | Small dev-experience fixes | Accepted | Improved standalone builds and ongoing incident refresh. |
| 23l | Seed more test incidents on existing accounts | Accepted | Added three incidents on existing accounts. |
| 23i | Core hardening: totals, CSV safety, warnings | Accepted | Hardened totals, CSV output and explanations. |
| 23j | API hardening: tolerant data, clearer errors, policy edits recorded | Accepted | Tolerated bad data and recorded policy edits. |
| 28 | Extension seams: web | Accepted | Prepared review state for the three extensions. |
| 23m | Parse gaiia responses instead of casting them | Split | Validated live responses; seed response validation remains. |
| 29b | E2: customer notices panel | Accepted | Added customer notice previews. |
| 29c | E3: policy editor with live preview | Accepted | Added policy editing with live credit previews. |
| 29a | E1: credit runs and recalculation | Accepted | Enabled run persistence and history. |
| 33a | Notice templates, notice in notes, shorter explanations | Accepted | Added editable templates and notices in notes. |
| 33b | Saved policies and notices on approve (API) | Accepted | Saved incident policies and recorded notices on approval. |
| 33d | Account rows: plans, credited time, hover details | Accepted | Added plan badges and detailed explanations. |
| 33c | Review tabs and editable notices | Accepted | Split review into accounts and notice tabs. |
| 33f | Approval steps, already-credited totals, notices polish | Accepted | Clarified approval steps and polished notices. |
| 33e | Policy settings dialog | Accepted | Added global and incident policy dialogs. |
| 33g | Simpler account rows | Accepted | Simplified account rows and explanations. |
| 33i | Policy dialog visual hierarchy | Accepted | Clarified the policy dialog hierarchy. |
| 33h | Notices table, placeholder sidebar, Approve on top | Accepted | Changed notice previews to a table. |
| 33j | One totals bar above the tabs (plus the human's live polish) | Accepted | Unified totals and actions above the tabs. |
| 33k | The default policy is the config file | Accepted | Saved the default policy to the config file. |
| 33l | Pin the totals bar while scrolling | Accepted | Kept the totals bar visible while scrolling. |
| 31 | Cross-extension integration pass | Accepted | Tested policy, notices and runs together. |
| 32 | Docs humans can read | Accepted | Short README, this summary, full journal archived. |

## Lessons

- Discovery found that many sandbox accounts lacked a billing period and equipment had no dedicated flag; policy needed human decisions.
- gaiia strips HTML comments from notes, so a visible reference carries the duplicate check.
- A large first scaffold prompted smaller sessions that were easier to review.
- Screenshots exposed confusing zero-credit wording that tests had not caught.
- Human feedback simplified account rows by removing a column and moving detail on demand.
- Parallel changes passed alone but broke a test together after a policy source was renamed; full checks after integration caught it.
- A retry must accept an existing note even if the notice was edited after a partial failure, or the run cannot finish.

Read the [full journal](JOURNAL.md), the [session prompt archive](../PLAN.md), and the [coordinator instructions](ORCHESTRATOR.md).
