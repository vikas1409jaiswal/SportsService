# 05: ODI Team Summary on the Cricket Records page

Branch: `feature/odi-team-summary`

## Overview

The `Cricket Records` page is a placeholder. Show a collapsible section `Team Summary` with one row per ODI
team (Span, Mat, Won, Lost, Tied, Tie+W, Tie+L, NR, W/L, %W), like the ESPNcricinfo "Result Summary" table.
The numbers are computed in the browser from the ODI matches list that is already loaded and cached (spec 04).
No new request and no API change.

## Depends on

- 01 to 04, merged (the ODI matches query and its cache).

## API used

No new endpoint. Uses the existing `odiMatchesQueryOptions`
(`GET /CricketMatch/internationalMatches?format=2`, array of matches). Fields read from each match:
- `team1.team.name`, `team2.team.name`: the two teams
- `matchDate`: text like `May 26 1995`; the year is the last 4-digit part
- `result`: text like `India won by 5 wickets`, `Match tied`, `Match tied (England won the Super Over)`,
  `No result`

A match that lacks these fields as text is skipped (it never breaks the table).

## Requirements

### Section
1. The page keeps the h1 `Cricket Records` and shows a card section titled `Team Summary` (h2), as a
   collapsible: the title row is a button (`aria-expanded`) that opens and closes the table. Open at first.
2. The data comes from `useQuery(odiMatchesQueryOptions)`. While it loads: `Loading...`. On failure:
   `Error loading team summary.` The `Refresh` button is not added here (the ODI Matches page has it).
3. Visiting the page makes no request when the cached ODI list is fresh (same cache as the ODI page).

### Table
4. Columns, in order: `Team`, `Span`, `Mat`, `Won`, `Lost`, `Tied`, `Tie+W`, `Tie+L`, `NR`, `W/L`, `%W`.
   `Team` is left-aligned, the others right-aligned. Rows are sorted by team name (A to Z, case-insensitive).
5. Per team, over the ODI matches the team played:
   - `Span`: `<first year>-<last year>` from `matchDate` (e.g. `1971-2026`, `1975-1975`).
   - `Mat`: matches played.
   - `Won`: results `<team> won by ...`. `Lost`: the other team's `won by ...` result.
   - `Tied`: results starting `Match tied`. `Tie+W`: tied matches whose bracket says the team won
     (`Match tied (<team> won ...)`). `Tie+L`: tied matches whose bracket says the opponent won.
     `Tied` includes `Tie+W` and `Tie+L`; `Won` and `Lost` do not.
   - `NR`: results starting `No result` (or `Match abandoned`).
   - A result that is none of the above adds only to `Mat`.
6. `W/L` = (`Won` + `Tie+W`) / (`Lost` + `Tie+L`), shown with 3 decimals; `-` when the divisor is 0.
7. `%W` = (`Won` + `Tie+W` + 0.5 × (`Tied` − `Tie+W` − `Tie+L`)) / (`Mat` − `NR`) × 100, 2 decimals, `0.00`
   when `Mat` − `NR` is 0. Decimals are cut, not rounded (the sample table shows `66.66`, not `66.67`).
8. Team name is matched on the exact name in `result` text (`<team> won by`); a result is never counted for a
   team whose name only appears inside another name (`India` vs `West Indies`): match on the text before
   ` won`.

### Look
9. Uses the existing card, colours and table styles. Header row grey, thin row dividers, numbers aligned right;
   table scrolls sideways on narrow screens.

## Files to change or create

All under `CricketService.UI.V2/`:
- New: `src/teamSummary.ts` (pure: build the summary rows from matches; no React)
- New: `src/components/TeamSummaryTable.tsx` (collapsible section and table)
- `src/CricketRecordsPage.tsx`: show the section; use the query
- `src/api/odiMatchesApi.ts`: only if a typed read of `rawMatch` is needed (kept small)
- `src/styles.css`: collapsible header, table alignment
- Tests next to each file; update `CricketRecordsPage.test.tsx` (the "coming soon" text goes away)
- `CLAUDE.md`: Layout line

## New dependencies

None.

## Rules

- Follow the Naming section of `CLAUDE.md`. TypeScript strict, no `any`.
- Do not change the API or the database.

## Out of scope

- Other formats (Test, T20I), sorting or filtering by column, a team page link, share/link icons from the
  sample, other Cricket Records sections.

## Definition of done

- [ ] `Cricket Records` shows `Team Summary` with all 11 columns, sorted by team name.
- [ ] Section collapses and opens; the button has the right `aria-expanded`.
- [ ] India, Canada, Bangladesh, Asia XI rows match the sample picture where the data is the same
      (formulas checked: Canada W/L `0.395`, Bangladesh W/L `0.582`, Asia XI %W `66.66`).
- [ ] No extra request when the ODI cache is fresh; loading and error states shown.
- [ ] No console errors. Type-check, tests and build pass.

## Decisions

- Formulas for `W/L` and `%W` were worked out from the sample picture (tie-breaker wins count as wins; an
  unresolved tie counts half in `%W`). Numbers can differ from the picture where this database has other
  matches than the picture's source.
