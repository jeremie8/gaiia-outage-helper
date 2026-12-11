# Prompting journey

This project is built by coding agents, one prompt per session. Each session is a project: a lead agent makes small commits on its own branch, the human reviews the branch as a whole, and the orchestrator merges and pushes on "accept". Agents never push or merge. This file records every prompt version, what happened, and what changed between attempts.

## Prompt file convention

- Every session prompt is a file: `prompts/NN-slug.vK.md` (`NN` = session number from `PLAN.md`, `K` = version, starting at 1). Parallel sessions use a letter suffix: `11a-`, `11b-`, `11c-`.
- **A prompt that was run is never edited in place.** If its result is rejected, the next attempt is a new file `NN-slug.v(K+1).md`; the old file stays as the record.
- The latest version of a session is the highest `K`. `PLAN.md` embeds v1 of each prompt; later versions live only here in `prompts/`.
- Exception: session 00's prompt was given as `00-discovery-and-plan.md` with no suffix. It counts as v1. A rerun would be `00-discovery-and-plan.v2.md`.
- Each session (accepted or rejected) gets a journal entry below, appended in run order, using the template at the end of this file.

## Summary

Filled in by session 13.

| Session | Versions tried | One-shot? | Lesson |
|---|---|---|---|
| 00 discovery and plan | v1 | yes | Read-only API discovery before writing the spec turned up three policy conflicts that would otherwise have been guessed. |

## Journal

### 00 — Discovery, spec and plan

- **Prompt file**: `00-discovery-and-plan.md` (v1)
- **Date**: 2026-12-10
- **Branch**: jv/discovery-plan
- **Outcome**: accepted (2026-12-11)
- **One-shot**: yes (no rejection; follow-ups applied the human's answers to the open questions)
- **Commit**: `chore: discovery, spec and plan` (amended to include the follow-ups)
- **What it produced**: `docs/schema.graphql` (introspected SDL), `docs/api-notes.md`, `SPEC.md`, `CLAUDE.md`, `PLAN.md`, prompts `01`–`13` (v1), this file, `ORCHESTRATOR.md`, discovery queries in `scripts/explore/`.
- **What surprised me**:
  - **There is no billing interval anywhere.** No monthly/yearly field on product, version or subscription. The cycle is per account (`billingSettings.billingPeriodDay`), always one calendar month, confirmed from invoice `fromDate`/`toDate`. And 47 of 61 sandbox accounts have no billing period at all. That became open question OQ-1.
  - **"Equipment" has no flag.** The Router rental is a recurring `DEBIT` like an internet plan; only its category type (`OTHER`) tells it apart. Discounts are separate subscriptions with positive prices. Both conflict with the draft policy and went to Open questions instead of being decided.
  - **The docs site is a client-rendered SPA.** A web fetch sees an empty shell. The rate-limit, pagination and error pages were recovered from the docs JS bundle.
  - **Pagination errors return HTTP 500** (`EXCESSIVE_PAGINATION`), and query cost follows the requested `first`, not the rows returned.
  - Nested page caps differ per field: 250 for impacted accounts and notes, 100 for account subscriptions, 10 for account invoices.
  - `createNote` has no `errors` field and notes have no external id, so idempotency has to come from a ref string inside the note content.
  - `UpdateIncidentInput.startedAt` is required even when only `resolvedAt` changes.
- **Follow-up (2026-12-11)**: the human answered the 13 open questions. SPEC.md gained a "Decisions" section. Prompts 02, 03, 05, 06, 08, 10 and 11a–c were updated in place, which is allowed because none had run yet. Main changes:
  - the policy is per ISP (`config/credit-policy.json`, `GET /api/policy`);
  - the 4h minimum applies to each subscription's affected time;
  - cents round up;
  - the notice channel rule is a setting;
  - the seed now also creates `[JV-POC]` customers and subscriptions (incident B). The schema shows two limits: `activatedAt` can't be backdated, and active subscriptions may need a billing cycle the API can't enable. Session 05 probes the second one;
  - the test-data prefix was renamed from `[JD-POC]` to `[JV-POC]`, including in this session's own brief.
- **Notes**: no sandbox data was created. `.env` in this worktree is a symlink to the main checkout's `.env` (git-ignored).

## Entry template

Copy this block for each session run, accepted or rejected. For a rejected attempt, add a new entry for the next version rather than editing the old one.

```markdown
### NN — <session title>

- **Prompt file**: `NN-slug.vK.md`
- **Date**: YYYY-MM-DD
- **Branch / worktree**: session/NN-slug-vK
- **Outcome**: accepted | rejected
- **One-shot**: yes | no (accepted on vK after K-1 rejections)
- **Diff stats**: N files changed, +X / −Y
- **Commits**: <`git log --oneline main..<branch>`>   (accepted only)
- **What it produced**: <one or two lines>
- **Rejected because**: <the human's reason, verbatim>   (rejected only)
- **Changed in the next version**: <what vK+1 adds, removes or clarifies, and why>   (rejected only)
- **What surprised me / lesson**: <one or two lines>
```
