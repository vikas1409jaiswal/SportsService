# Plan 04: Cache API responses with TanStack Query

Spec: `.claude/spec/04-api-response-cache.md`. Branch: `feature/api-response-cache`.

## Steps

1. **Install** the four dependencies from the spec (`npm install`), checking that versions fit React 19.
2. **`src/queryClient.ts`**
   - `CACHE_MAX_AGE_MS` = 24 h.
   - `createAppQueryClient()`: `staleTime` and `gcTime` = 24 h (gcTime must be at least the persist max age),
     `retry: false`, no refetch on window focus or reconnect.
   - `createIndexedDbPersister(storage?)`: `createAsyncStoragePersister` over `idb-keyval` get/set/del
     (storage injectable so tests use a fake). Its key is one fixed name.
3. **`src/main.tsx`**: `PersistQueryClientProvider` with the client, the persister and `maxAge` = 24 h, around
   `<App />`.
4. **`src/api/odiMatchesApi.ts`**: export `ODI_MATCHES_QUERY_KEY` (API address and format) and
   `odiMatchesQueryOptions` whose `queryFn` calls the existing `fetchOdiMatches(signal)`.
5. **`src/OdiMatchesPage.tsx`**: replace the `useEffect` load with `useQuery(odiMatchesQueryOptions)`.
   - Loading while pending, restoring or refetching; error when the last fetch failed; list otherwise.
   - `Refresh` calls `refetch()`. `Updated` uses `dataUpdatedAt`.
   - A failed refresh with old data in the cache still shows `Error loading matches.` (the old data stays in the
     cache and in storage).
6. **Styles**: small flex row for the button and updated text.
7. **Tests**: a `renderWithQueryClient` test helper (new client per test, `retry: false`); update existing tests
   that render the page or `App`; new tests by a subagent from the spec: `queryClient` options, persister with a
   fake storage, page (cached data skips fetch, Refresh, Updated, failed refresh, error without retry), App (tab
   switch makes no second request).
8. **Real run** (headless Chrome, live API): first load calls the API once, reload makes no call, aged copy
   triggers a call, Refresh calls and changes `Updated`, tab switch adds none, IndexedDB blocked still loads;
   measure first load, reload time and write time.
9. **Docs**: `CLAUDE.md`.

## Risks

- The persister saves the cache as JSON text, so the 46 MB result is stringified on save and parsed on restore.
  This can take a second or more and some memory; saves are throttled and happen in the background. The real run
  measures it. If it is too slow, the fallback is persisting with a structured-clone storage of our own (a spec
  change).
- Browsers may refuse a very large IndexedDB write (quota): the page keeps working with the in-memory cache.
- Dev mode React StrictMode mounts twice; Query de-duplicates the request, so one API call is expected.
