# Session 33a: Editable notice templates, notice in the note, shorter explanations

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Credit policy", "Notes", E2), `packages/shared/src/{dto,policy,credit}.ts`, `packages/core/src/{credits/explain.ts,notices/,notes/}`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The human reviewed the app and redesigns the approval flow to look like what an agent would really do: on approve, each account is **credited** and its customer gets a **notice** (email or SMS) that the agent drafted and could edit. Nothing is actually sent: the backend writes the notice text into the account's approval note. This session lays the shared contracts and pure logic; later sessions build the API (33b) and the web (33c–33e) on them. Explanations also get shorter: a rule is mentioned only when it changed the amount.

Don't add packages.

## Do

1. **Notice templates (`packages/shared`, `packages/core/src/notices/`).**
   - `noticeTemplatesSchema`: `{ email: { subject, body }, sms: { body } }` (strings).
   - Placeholders: `{customerName}`, `{amount}`, `{outageStart}`, `{outageEnd}`, `{outageDuration}`, `{incidentName}`. Export the list with a one-line description each (the web shows it as help).
   - `DEFAULT_NOTICE_TEMPLATES` reproduce today's wording from `draftNotices`.
   - `draftNotices(context, result, templates = DEFAULT_NOTICE_TEMPLATES)` fills placeholders. Unknown placeholders stay as typed. Channel selection and skip reasons are unchanged. The SMS 160-character rule stays: if the filled SMS is too long, shorten `{customerName}` first, then fall back to the existing generic SMS.
   - `renderNotice(template, values)` is exported for the web preview.
2. **Approve contract (`packages/shared/src/dto.ts`).**
   - `approveRequestSchema` gains `notices: z.array(noticeSchema).default([])`: the final text for each included account, as edited by the agent.
   - `noteResultSchema` gains `notice: z.enum(['email', 'sms', 'none']).default('none')`, the channel recorded for that account.
   - Old requests without `notices` still parse.
3. **Policy settings contract (`packages/shared`).**
   - `policySettingsSchema`: `{ policy: CreditPolicy, source: 'config' | 'global' | 'incident' }`, the effective policy and where it came from.
   - Used by 33b's `GET /api/policy` and `GET /api/incidents/:id/policy`.
4. **Notice in the note (`packages/core/src/notes/note.ts`).**
   - `buildNoteHtml(account, context, ref, editedPolicy, notice?)`. When a notice is given, append `Customer notified by email: <subject>` (or `by SMS`), then the body, escaped, line breaks as `<br>`.
   - The `Ref:` line stays last, so dedupe still works.
5. **Shorter explanations (`packages/core/src/credits/explain.ts`).**
   - The rounding sentence appears only when rounding actually raised the credited time. When rounding is off, or the hours are already whole days, say nothing about rounding.
   - The cap is already only mentioned when it applied; keep that.
   - Audit the other sentences with the same rule: a setting that didn't change the number isn't mentioned. List what you dropped or kept in your summary.
   - Price and outage facts stay. They are inputs, not settings.
   - Notes and CSV use the same text, so they shorten too.
6. **Tests.**
   - Templates: placeholders filled; unknown placeholder kept; SMS too long → shortened name, then generic text.
   - Approve schemas: an old request still parses; a note result without `notice` defaults to `none`.
   - Note: the notice block for email and SMS, HTML-escaped, with `Ref:` still last.
   - Explanations: no rounding text when rounding is off or the hours are whole days; rounding text when it rounded up.
   - Update existing tests that assert the old wording.

## Files you may touch

`packages/shared/src/**`, `packages/core/src/**`, colocated tests. Also `apps/web` or `apps/api` files, only if `pnpm typecheck` breaks because a signature changed. Keep those edits minimal and list them.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(core): add notice templates, notice in notes and shorter explanations`.
