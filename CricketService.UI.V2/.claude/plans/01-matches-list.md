# Plan 01: ODI matches list

1. **Project setup** (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`)
   - Vite + React + TypeScript strict. Dev server `port: 44440`, `strictPort: true` (fails loudly if V1 holds
     the port, instead of silently moving to another port and hitting CORS).
   - Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`), `typecheck`.
   - Vitest with jsdom and `@testing-library/jest-dom`.
   - Check: `npm install`, `npm run typecheck`, `npm run build`.
2. **API layer** (`src/config.ts`, `src/api/matches.ts`)
   - `config.ts`: the one constant `API_BASE_URL = "http://localhost:5001"`.
   - `matches.ts`: `fetchOdiMatches()` calls `/CricketMatch/internationalMatches?format=2`, throws on a non-OK
     status, and checks the body: an array whose items are objects with string `matchUuid`, `matchDate`,
     `matchTitle`, `venue`, `result`. Anything else (not an array, bad item) returns `[]` for a non-array and
     throws for malformed items, so the page shows the matching message.
   - Type `Match` has only those five fields.
3. **Paging logic** (`src/paging.ts`): pure functions `pageCount(total, size)` and `pageSlice(items, page, size)`;
   no React. Check: unit tests.
4. **Table** (`src/components/MatchesTable.tsx`, `src/styles.css`)
   - Props: `matches`, `pageSize` (default 12), `title`. Holds the current page; renders heading, table,
     `No data found.` row for empty, and the pager with the disabled rules of requirement 6.
   - Plain CSS; the table wrapper has `overflow-x: auto` for phones.
5. **Page and app** (`src/MatchesPage.tsx`, `src/App.tsx`): loads on mount, shows `Loading...`, then the table
   or `Error loading matches.`. Ignores a response that arrives after the page unmounted.
6. **Tests** (`test-writer` from the spec, then `test-runner`): loading, error, success columns and first row,
   12 rows per page, `Page 1 of N`, pager buttons and disabled states, empty and non-array response. The API
   is mocked with the spec's response shape.
7. **Real run**: start the API (already running) and `npm run dev`; open `http://localhost:44440`, check the
   Definition of done items in a browser (including no console or CORS errors, and the error state with the
   API stopped).
8. **Docs**: fill Layout and Commands in `CricketService.UI.V2/CLAUDE.md`.

**Main risk:** parsing 8.7 MB of JSON in the browser makes the first load slow (a second or two). The spec
accepts it; the loading message covers it. If it is too slow in the real run, report it instead of changing the
API.

**Second risk:** port 44440 is also V1's port. If V1 is running, `strictPort` makes `npm run dev` fail with a
clear error. Nothing else runs on it now.
