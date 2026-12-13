# Session 23h: Quieter badges

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/ui/` and `apps/web/src/features/review/ReviewTable.tsx`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The review table asks for less attention. Feedback from the human: the green credited-plan badges are too loud, and pill-shaped badges should be square with slightly rounded corners.

Don't add packages.

## Do

1. All `Badge` variants use a small corner radius (about 4–6 px, e.g. `rounded-md`) instead of `rounded-full`. Keep padding and font size so they don't get bigger.
2. Plan badges in the review table drop the green tint. Credited plans: the neutral solid badge (light gray fill, normal text). Not-credited plans: no fill, muted text, faint dashed border. The distinction is fill vs outline, not color. Keep the accessible "…, not credited" label, the grouping (`Mega 250 ×2`) and credited-first order.
3. Status badges (resolved, ongoing, note results) keep their colors; only their shape changes.
4. Adjust tests only if they assert on the removed classes; say which.

## Files you may touch

`apps/web/src/ui/**`, `apps/web/src/features/review/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: badges are squarish; credited plan badges are neutral gray, not green. The coordinator checks this with a screenshot.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `style(web): quieter, squarer badges`.
