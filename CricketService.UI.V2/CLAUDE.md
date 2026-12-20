# CricketService.UI.V2

A new cricket web app, written from scratch with spec-driven development. It replaces `CricketService.UI.V1`,
which is kept only for reference: do not copy code from it.

Stack: TypeScript (strict), React 19, Vite, TanStack Query (with IndexedDB persistence), jsPDF + jspdf-autotable (match PDF), Vitest with Testing Library, plain CSS. It reads data from the existing
API (`CricketService.Api`, `http://localhost:5001`, Swagger at `/swagger`). The API only allows requests from
`http://localhost:44440`, so the dev server uses that port (the same as V1: run only one of them).

## Layout
- `src/apiConfig.ts`: the API address
- `src/api/`: one file per API area, e.g. `internationalMatchesApi.ts` (calls and response checks; `getMatchesQueryOptions(format)`)
- `src/queryClient.ts`: query client rules (24 h fresh, no retry) and the IndexedDB persister; `src/main.tsx` wraps the app in the persisting provider. API data is loaded with `useQuery`, so it is cached and survives reloads; each matches page has `Refresh`. Tests render with `src/renderWithQueryClient.tsx`.
- `src/cricketFormats.ts`: the supported formats (ODI, T20I) with API id, addresses, titles and labels; one more entry adds a format to the sidebar, pages and cache
- `src/pagination.ts`: paging helpers (no React)
- `src/scorecardMath.ts`: innings total, wickets and number formatting (no React)
- `src/matchPdf.ts`: builds and downloads the PDF of one match in the browser (jsPDF, loaded on first click; no API request; team logos from `public/team-logos/` named in `src/teamLogoFiles.ts`)
- `src/teamSummary.ts`: builds the per-team summary rows (Mat, Won, Lost, Tied, Tie+W, Tie+L, NR, W/L, %W) from the cached matches of a format (no React, no extra request)
- `src/components/`: UI pieces: `MatchesTable`, `MatchScorecardDialog` (match detail), `InningsScorecard` (one team's innings), `TeamSummaryTable` (collapsible Team Summary)
- `src/navigation/`: `navigationItems.ts` (the sidebar tabs as data: add a tab here plus its page in `App.tsx`), `useHashRoute.ts` (current `#/...` address)
- `src/components/AppShell.tsx` (header, `Menu` button, content), `SidebarNav.tsx` (sidebar with the `Cricket Matches` and `Cricket Records` groups)
- `src/InternationalMatchesPage.tsx`: the matches page of a format (title, table, scorecard dialog); `src/InternationalRecordsPage.tsx`: the records page of a format (Team Summary table, from the same cached query). Both take a `format` prop; `App.tsx` mounts one of each per format
- `src/App.tsx`: picks the page by address; a page stays mounted after its first visit (keeps data and paging); `src/main.tsx`
- `src/styles.css`: all styles; colours are CSS variables at the top
- `src/**/*.test.ts(x)`: tests next to the code, same name + `.test`
- `.claude/spec/`: one spec per feature
- `.claude/plans/`: one plan per spec
- `.claude/commands/`, `.claude/agents/`: the workflow below

## Commands
Run from `CricketService.UI.V2/`:
- `npm install`
- `npm run dev`: app on http://localhost:44440 (needs the API on port 5001)
- `npm run typecheck`, `npm test`, `npm run build`

## Naming
Names say what the thing is and where it belongs. The feature or data it works on is part of the name.
- **Files:** components, pages and their tests are `PascalCase.tsx` named after what they show
  (`InternationalMatchesPage.tsx`, `MatchesTable.tsx`). Everything else is `camelCase.ts` and ends with its role:
  `...Api.ts` (calls to the API), `...Config.ts`, `...Types.ts`, hooks as `useThing.ts`. A pure helper is named
  after its subject (`pagination.ts`). Tests sit next to the file: `name.test.ts(x)`.
- **Functions and methods:** start with a verb that says what they do: `fetchInternationalMatches`, `getPageCount`,
  `isMatch`. Event handlers are `handleThing`; props that take a function are `onThing`.
- **Variables:** nouns that say what they hold: `visibleMatches`, `totalPages`, `pageIndex` (zero-based; a
  one-based number is `pageNumber`). Booleans start with `is`, `has`, `can` or `should` (`isFirstPage`).
  Arrays are plural.
- **Types and components:** `PascalCase`, no `I` prefix. Props are `<Component>Props`. Use the data's own name
  (`InternationalMatch`), not a generic one (`Item`, `Data`).
- **Constants:** `UPPER_SNAKE_CASE` only for fixed values (`API_BASE_URL`, `ODI_FORMAT`).
- **Avoid:** `data`, `info`, `item`, `res`, `fn`, `temp`, `utils`, `helpers`, `common`, and one-letter names
  (except a loop index or `_`). In tests the name says what is faked: `fetchMock`, `makeInternationalMatches`.
- Visible text that tests check (headings, column names, messages) is never changed by a rename.

## Rules
- One feature = one spec = one branch. Spec and plan are reviewed before code.
- Only build the features the user asks for. No extra pages, options or "nice to have" code.
- Ask before adding a dependency not listed in the spec.
- Never commit or push on `master`. Changes go through a feature branch `feature/<slug>`.
- Merge only after the user says yes.
- Never commit secrets, `.env` files or local databases.
- Do not change the API or the database from this app's specs. If a feature needs that, say so in the spec's
  "Out of scope" or "Depends on".

## Workflow
`/build-feature <request>` runs spec, plan, build, test, review, ship and merge, with three stops for the
user: spec, plan and merge.

One stage at a time: `/create-spec <request>`, `/plan-feature`, `/test-feature`, `/code-review-feature`,
`/ship-feature`.

## Spec format
A `Branch:` line, then: Overview, Depends on, Requirements (numbered, testable), API used (endpoint, inputs,
outputs), Files to change or create, New dependencies, Rules, Out of scope, Definition of done (checklist).
