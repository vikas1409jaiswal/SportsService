# 04: Cache API responses with TanStack Query

Branch: `feature/api-response-cache`

## Overview

The ODI matches request is about 46 MB and takes about 12 s, and the data rarely changes. Today it is fetched on
every page load. Use TanStack Query (React Query, `useQuery`) to cache API responses, and save the cache in the
browser so a reload also shows the matches at once without calling the API.

## Depends on

- 01, 02 and 03, merged.

## API used

No new endpoint. `GET /CricketMatch/internationalMatches?format=2` is called only when there is no usable cached
copy, or when the user presses `Refresh`.

## Requirements

### Caching
1. The ODI matches are loaded with `useQuery`. The query key contains the API address and the format, so another
   format or API address never reads this copy.
2. A loaded copy counts as fresh for 24 hours: during that time no request is made on mount, on tab switch, on
   window focus or on reconnect. After 24 hours the next visit loads from the API.
3. The cache is saved in the browser (IndexedDB: the response is too large for `localStorage`) and restored when
   the app starts, so it survives reloading and closing the browser. Saved data older than 24 hours is dropped.
4. On a restored fresh copy the list shows without waiting for the API. While the saved copy is being read the
   page shows `Loading...`.
5. Only successful loads are cached. A failed or aborted request, or a response that fails the existing checks
   in `fetchOdiMatches`, stores nothing and never removes a good saved copy.
6. If the browser storage is not available or fails (private mode, quota), the page still works: it loads from
   the API and shows the matches; no error is shown for the failed save.
7. A failed load is not retried automatically: the page shows `Error loading matches.` as today.

### Refresh
8. The ODI page has a `Refresh` button above the table (shown when the load has finished, with a result or an
   error). Pressing it ignores the cached copy, loads from the API, shows `Loading...`, and replaces the saved
   copy on success. If the refresh fails, the page shows `Error loading matches.` and the previous saved copy is
   kept for the next visit.
9. The page shows when the shown data was loaded: `Updated <date and time>`, in the browser's locale.

### Unchanged
10. The list, paging, scorecard dialog and tab switching behave as in specs 01 to 03. Switching tabs makes no
    request.

## Files to change or create

All under `CricketService.UI.V2/`:
- New: `src/queryClient.ts` (creates the query client with the rules above, and the IndexedDB persister)
- `src/main.tsx`: wrap the app in the persisting provider
- `src/api/odiMatchesApi.ts`: query key and query options for the ODI matches (the existing `fetchOdiMatches` is
  kept and used by the query)
- `src/OdiMatchesPage.tsx`: use `useQuery`; `Refresh` button and `Updated` text
- `src/styles.css`: small style for the refresh row
- Tests next to each file; test helper that renders with a fresh query client (no retries); update existing tests
- `package.json`: the dependencies below
- `CLAUDE.md`: Layout, dependencies and a short note on caching

## New dependencies

Approved by the user:
- `@tanstack/react-query`: queries and the cache
- `@tanstack/react-query-persist-client`: provider that restores and saves the cache
- `@tanstack/query-async-storage-persister`: saves the cache to an async storage
- `idb-keyval`: tiny IndexedDB key/value helper used as that storage

Nothing else is added.

## Rules

- Follow the Naming section of `CLAUDE.md`.
- TypeScript strict, no `any`.
- Do not change the API or the database.
- Only the ODI matches query exists, so only it is cached.

## Out of scope

- Other endpoints (none are used yet), a cache across browser tabs, clear-cache settings, the React Query
  devtools.
- Automatic background refresh, or asking the server whether the data changed (the API has no endpoint for it).
- Making the response smaller (a lighter API list endpoint is separate work).

## Definition of done

- [ ] First visit loads from the API; a reload then shows the list with no request to the API (checked in the
      browser's network list).
- [ ] A copy older than 24 hours is ignored and the API is called again.
- [ ] `Refresh` loads from the API again and the `Updated` time changes.
- [ ] With IndexedDB unavailable the page still loads from the API.
- [ ] A failed load keeps the previous saved copy and shows `Error loading matches.`
- [ ] No console errors. Type-check, tests and build pass.

## Decisions

- 24 hours is used for both freshness and how long the saved copy is kept (one constant, easy to change).
- The saved copy lives in each browser profile until it expires.
