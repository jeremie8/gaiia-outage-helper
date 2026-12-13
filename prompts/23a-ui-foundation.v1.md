# Session 23a: UI foundation with Tailwind

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/` (all of it) and `apps/web/vite.config.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The app gets a clean admin-dashboard look with light and dark mode, built on Tailwind CSS v4. This session sets up the foundation and restyles the app shell and the incident list. Session 23b restyles the review and approval screens with the same building blocks.

`tailwindcss` and `@tailwindcss/vite` are already in `apps/web/package.json` and installed. Don't add other packages.

## Do

1. Wire Tailwind: add the `@tailwindcss/vite` plugin in `vite.config.ts`; `index.css` starts with `@import "tailwindcss";`.
2. Design tokens in `index.css` with `@theme`: semantic colors (`bg`, `surface`, `surface-muted`, `border`, `text`, `text-muted`, `accent`, `success`, `warning`, `danger`, each with a readable foreground), radius, and a system font stack. Dark mode redefines the same tokens, so components never write `dark:` per color.
   - Dark mode follows the system by default. A toggle in the header switches between system, light and dark; the choice is kept in `localStorage` (wrapped in `try/catch`) and applied as a `data-theme` attribute on `<html>` before first paint (small inline script in `index.html`).
   - Use `@custom-variant dark` keyed on that attribute plus the system preference.
3. Small UI building blocks in `apps/web/src/ui/`, styled with Tailwind classes only: `Button` (primary, secondary, ghost; disabled state), `Badge` (neutral, success, warning, danger, info), `Card` (with optional title and actions), `Alert` (info, warning, danger; `role="alert"` for danger), `Spinner`/loading text, and table class helpers (header, row hover, numeric right-aligned cells with tabular numbers). Keep each tiny; no component library.
4. App shell: a top bar with the product name, the live/mock badge and the theme toggle; content in a centered max-width container with consistent page padding. Readable at 375 px wide (tables scroll horizontally inside their card, the page doesn't).
5. Restyle the incident list with the building blocks: table in a card, status as a colored badge (resolved = success, ongoing = warning, other = neutral), severity badge, muted secondary text, clear loading, empty and error states.
6. Remove the CSS modules this session replaces (`App.module.css`, `features/incidents/IncidentList.module.css`). Leave `features/review/*.module.css` for session 23b.
7. Update the Stack line in `AGENTS.md`: `apps/web` uses Tailwind CSS v4 with small building blocks in `apps/web/src/ui/`; no UI kit.
8. Tests: the theme toggle cycles system → light → dark and sets `data-theme`; the choice survives a remount; a broken `localStorage` doesn't crash the app. Existing tests keep passing; they query by role and text, not by class.

## Files you may touch

`apps/web/vite.config.ts`, `apps/web/index.html`, `apps/web/src/index.css`, `apps/web/src/App.tsx`, `apps/web/src/App.module.css` (delete), `apps/web/src/main.tsx`, `apps/web/src/ui/**`, `apps/web/src/features/incidents/**`, `AGENTS.md` (Stack line only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: the incident list looks like a clean admin dashboard in light and dark mode. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add tailwind foundation, dark mode and restyled incident list`.
