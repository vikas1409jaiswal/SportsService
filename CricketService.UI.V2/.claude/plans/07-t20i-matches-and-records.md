# Plan 07: T20 International matches and records

Spec: `.claude/spec/07-t20i-matches-and-records.md`. Branch: `feature/t20i-matches-and-records`.

## Steps

1. **Rename first, no behaviour change** (`git mv` so history follows)
   - `src/api/odiMatchesApi.ts(.test)` to `internationalMatchesApi.ts(.test)`; `OdiMatch`, `OdiMatchScorecard`,
     `OdiInningsScorecard` to `InternationalMatch`, `InternationalMatchScorecard`, `InternationalInningsScorecard`.
   - `src/OdiMatchesPage.tsx(.test)` to `InternationalMatchesPage.tsx`; `src/CricketRecordsPage.tsx(.test)` to
     `InternationalRecordsPage.tsx`. Update imports in `MatchesTable`, `MatchScorecardDialog`, `InningsScorecard`,
     `matchPdf`, `scorecardMath`, `teamSummary` and their tests. Visible text stays.
   - Check: `npm run typecheck` and `npm test` give the same results as before (only the old navigation test may differ).
2. **`src/cricketFormats.ts`** (no React): `CricketFormatSettings` with `apiId`, `matchesAddress`,
   `recordsAddress`, `matchesTitle`, `recordsTitle`, `numberColumnLabel`, `matchesLinkLabel`, `recordsLinkLabel`;
   `ODI_FORMAT` (id 2, `#/matches/odi`, `#/records`, `ODI International Matches`, `Cricket Records`, `ODI No.`) and
   `T20I_FORMAT` (id 0, `#/matches/t20i`, `#/records/t20i`, `T20 International Matches`, `T20 International Records`,
   `T20I No.`); `CRICKET_FORMATS` list.
   - Check: `cricketFormats.test.ts` (ids, unique addresses, labels as in the spec).
3. **`src/api/internationalMatchesApi.ts`**: `fetchInternationalMatches(format, signal)` (URL uses `format.apiId`);
   `getMatchesQueryOptions(format)` returns `{ queryKey: ["internationalMatches", API_BASE_URL, format.apiId], queryFn }`.
   Remove `ODI_FORMAT_ID`, `ODI_MATCHES_QUERY_KEY`, `odiMatchesQueryOptions`.
   - Note: the key text changes from `odiMatches`, so the saved ODI cache of existing browsers is loaded once more
     (24 h fresh rule, 46 MB); acceptable, mention in the PR.
   - Check: API tests for both ids (URL, empty array, bad item), distinct query keys.
4. **Pages**: `InternationalMatchesPage({ format })` (title, `Refresh`, table, dialog) and
   `InternationalRecordsPage({ format })` (title from `format.recordsTitle`, `Team Records` tab, Team Summary), both
   using `useQuery(getMatchesQueryOptions(format))`. `MatchesTable` gets a prop `numberColumnLabel`.
   - Check: page tests run for ODI (existing expectations unchanged) and for T20I (title, `T20I No.`, requests URL
     `format=0`, separate cache: ODI page does not fetch T20I).
5. **Navigation and routing**: build `NAVIGATION_ENTRIES` from `CRICKET_FORMATS` (group `Cricket Matches` with both match
   links, group `Cricket Records` with both records links); keep `DEFAULT_ADDRESS` = ODI matches. `App.tsx` builds
   `PAGES_BY_ADDRESS` from the format list (matches and records page per format). Keep `ODI_MATCHES_ADDRESS` and
   `CRICKET_RECORDS_ADDRESS` exports only if tests still need them; otherwise read them from `ODI_FORMAT`.
   - Check: `navigationItems.test.ts` rewritten to the real structure (fixes the old failing test),
     `SidebarNav.test.tsx`, `App.test.tsx` (both new addresses mount their page; hash fallback).
6. **Logos**: copy the six T20I teams' images from `CricketService.Data/StaticData/TeamImage` (matched by team name against
   the T20I list from the API) to `public/team-logos/` and add them to `src/teamLogoFiles.ts`. `World-XI` stays without.
   - Check: every name in `TEAM_LOGO_FILES` has a file; a test of the PDF for a T20I team.
7. **Tests from the spec** by `test-writer` (spec path given), run by `test-runner`. Never weaken a test.
8. **Real run**: API on 5001, `npm run dev` (port 44440). Open `#/matches/t20i`: count 756, `T20I No.`, paging, a
   `Scorecard`, a `PDF` (open the file; both logos or names). Open `#/records/t20i`: Team Summary, a tied match with an
   eliminator counted as Tie+W / Tie+L; check `Won + Lost + Tied + NR` equals `Mat` per team. Network: ODI request
   not repeated when opening T20I, and the reverse. Reload at each address. Console: no errors.
9. **Docs**: `CLAUDE.md` Layout (`cricketFormats.ts`, renamed files, pages and their format parameter).
10. `npm run typecheck`, `npm test` (all green), `npm run build`.

## Risks

- The rename touches about 12 files and their tests; doing it first, alone, keeps the later diff reviewable.
- The T20I list is 7 MB next to the cached 46 MB ODI list in IndexedDB; two entries are fine for the browser quota, checked
  in the real run (reload offline shows both).
- Result texts not seen in the sample (a tie-breaker without a team name): they count as `Tied` only; the
  `Won + Lost + Tied + NR = Mat` check in the real run finds mismatches.
- Team names in `result` that differ from `team.name` (short names): wins missed; same check catches it.
- Keeping ODI text unchanged: tests that look for `ODI International Matches` and `Cricket Records` must still pass untouched.
