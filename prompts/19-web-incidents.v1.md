# Session 19: Web: API client and incident list

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Scope → Core" 1), `packages/shared/src/dto.ts` and `apps/web/src/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

A user opens the app and sees the incidents, and can pick one.

## Do

1. `apps/web/src/api/client.ts`: typed fetchers for `GET /api/policy`, `GET /api/incidents` and `GET /api/incidents/:id/context` (with an optional `fresh` flag that adds `?fresh=1`), responses parsed with the shared Zod schemas. Typed errors for non-2xx responses.
2. `apps/web/src/features/incidents/IncidentList.tsx`: table of incidents (name, status badge, severity, start, end, duration, impacted accounts). Resolved first. Loading, empty and error states. Use TanStack Query.
3. Click → review view, with URL `?incident=<id>` (simple client-side routing; no router library). Until session 20 adds the review page, the view shows the incident name and a link back to the list. Replace the scaffold's health page; keep the live/mock indicator in the header.
4. Keep styling plain and readable: CSS modules, a neutral palette, tabular numbers. Accessible: a real `<table>`, rows reachable by keyboard.
5. Tests (`@testing-library/react`, fake fetch): list renders and orders; loading and empty states; error state renders on 502; clicking an incident sets `?incident=<id>` and shows its name.

## Files you may touch

`apps/web/src/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: open http://localhost:5173, the `[JV-POC]` incidents are listed, clicking one opens it.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add api client and incident list`.
