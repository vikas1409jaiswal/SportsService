# 07: T20 International matches and records (shared with ODI)

Branch: `feature/t20i-matches-and-records`

## Overview

Add `T20 International` under `Cricket Matches` and `T20 International Records` under `Cricket Records` in the
sidebar. They show the same screens as the ODI ones (matches table with `Scorecard` and `PDF` buttons, Team Summary
table) for T20I data. The ODI and T20I screens use the same components; the format is a parameter, so a later
format (for example Test) is one more row of configuration, not a copy of the code.

## Depends on

- 01 to 06, merged (matches table, scorecard dialog, navigation, query cache, Team Summary, match PDF).

## API used

`GET /CricketMatch/internationalMatches?format=<id>` with `format=0` for T20I (`format=2` stays ODI). Checked
against the running API: 756 T20I matches (about 7 MB); each item has the same fields as an ODI item
(`matchUuid`, `matchNumber` like `T20I no. 1`, `matchDate`, `matchTitle`, `venue`, `result`, `team1`, `team2`,
`season`, `series`, `tossDecision`, `playerOfTheMatch`, `umpires`, scorecards with `battingScoreCard`,
`bowlingScoreCard`, `extras`, `fallOfWickets`, `didNotBat`). T20I result texts seen: `X won by N runs`,
`X won by N wickets (with N balls remaining)` (also `ball`, `run`, `wicket`, with `(D/L method)` or `(DLS method)`
after it), `Match tied`, `Match tied (<team> won the one-over eliminator)`, `No result`,
`No result (abandoned with a toss)`. The Team Summary rules of spec 05 already cover these.

## Requirements

### Format setting
1. One list of supported formats (`ODI`: API id 2, `T20I`: API id 0) holds, per format: API id, page title
   (`ODI International Matches`, `T20 International Matches`), number column label (`ODI No.`, `T20I No.`),
   records title and sidebar labels. Nothing else in the app hard-codes `ODI`.
2. The matches API function and the query options take the format. Each format has its own query key (the API id is
   part of it), so each list is cached on its own (24 h fresh, saved in IndexedDB, as in spec 04). `Refresh` on a
   page reloads only that format.

### Matches page
3. `T20 International` (address `#/matches/t20i`) shows the matches page for T20I: title `T20 International Matches`,
   `Refresh`, the matches table with column `T20I No.`, paging, the `Scorecard` dialog and the `PDF` button, all
   working as for ODI. ODI behaviour and text are unchanged.
4. ODI and T20I use one `InternationalMatchesPage` component and one `MatchesTable`; the page is given the
   format. A page is kept mounted after its first visit (as now), so each format keeps its data and paging.
5. The match PDF works for T20I matches without changes to its layout. Team logos: the six T20I teams that have a
   server logo and no V2 copy yet (found by team name in `StaticData/TeamImage`) are copied to `public/team-logos/` and
   added to `src/teamLogoFiles.ts`; a team without a logo shows its name.

### Records page
6. `T20 International Records` (address `#/records/t20i`) shows the records page for T20I: `Team Records` tab with
   the collapsible `Team Summary` table (columns and rules of spec 05) built from the cached T20I matches. The
   existing ODI records address `#/records` and its text stay unchanged (`Cricket Records` title).
   The T20I page title is `T20 International Records`.
7. One `InternationalRecordsPage` component serves both; loading shows `Loading...`, failure `Error loading team
   summary.`; visiting makes no request when the cached list is fresh.

### Navigation
8. The sidebar entries become:
   - group `Cricket Matches`: `One Day International`, `T20 International`
   - group `Cricket Records`: `One Day International Records`, `T20 International Records`
   Current-link highlight, group open/close, hash routing and unknown-address fallback work as before.
9. The existing failing test `navigationItems.test.ts` (it still expects `Cricket Records` as a plain link, but spec
   `Cricket Records` has been a group since PR 16) is updated to the real structure. This is the only test that
   changes meaning; others change only for renamed types.

### Names
10. Because the code is no longer ODI only, ODI-named things are renamed (visible text unchanged):
    `odiMatchesApi.ts` to `internationalMatchesApi.ts`, `OdiMatch` to `InternationalMatch`, `OdiMatchScorecard` and the
    other `Odi*` scorecard types likewise, `odiMatchesQueryOptions` to a function `getMatchesQueryOptions(format)`,
    `OdiMatchesPage` to `InternationalMatchesPage`, `CricketRecordsPage` to `InternationalRecordsPage`.

## Files to change or create

All under `CricketService.UI.V2/`:
- New: `src/cricketFormats.ts` (the format list and helpers; no React)
- Rename: `src/api/odiMatchesApi.ts` to `src/api/internationalMatchesApi.ts`; `src/OdiMatchesPage.tsx` to
  `src/InternationalMatchesPage.tsx`; `src/CricketRecordsPage.tsx` to `src/InternationalRecordsPage.tsx` (and their tests)
- `src/components/MatchesTable.tsx` (number column label as a prop), `MatchScorecardDialog.tsx`,
  `src/matchPdf.ts`, `src/teamSummary.ts` (type renames only)
- `src/navigation/navigationItems.ts`, `src/App.tsx` (pages by address, from the format list)
- `src/teamLogoFiles.ts`, `public/team-logos/*` (6 new images, about 190 KB)
- Tests next to each file; update `navigationItems.test.ts`, `App.test.tsx`, `SidebarNav.test.tsx` as needed
- `CLAUDE.md`: Layout lines

## New dependencies

None.

## Rules

- Follow the Naming section of `CLAUDE.md`. TypeScript strict, no `any`.
- Do not change the API or the database.
- ODI visible text and behaviour stay as they are (headings, column names, messages).

## Out of scope

- Other formats (Test, women's, IPL), T20I-specific record sections beyond Team Summary, new filters or sorting,
  logos for teams without a server image (`World-XI`), changing the PDF layout.

## Definition of done

- [ ] Sidebar shows both new links; each opens its page, highlights correctly, and survives a reload at its address.
- [ ] `T20 International Matches` lists the T20I matches (756 at the time of writing) with `T20I No.`, paging,
      `Scorecard` and `PDF` working.
- [ ] `T20 International Records` shows a Team Summary for T20I (tie-breaker results counted as Tie+W / Tie+L).
- [ ] ODI pages look and behave as before; ODI and T20I lists are cached separately (visiting one does not request
      the other).
- [ ] One matches page, one records page, one table and one summary component serve both formats.
- [ ] No console errors. Type-check, tests (all green, including `navigationItems.test.ts`) and build pass.

## Decisions

- The ODI records page keeps its title `Cricket Records` and address `#/records`; only the new T20I page gets a
  format name in its title. Renaming the ODI heading is not part of this request.
- Format ids come from the API enum (`T20I` = 0, `ODI` = 2); checked with the live endpoint.
