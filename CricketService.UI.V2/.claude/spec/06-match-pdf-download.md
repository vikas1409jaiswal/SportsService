# 06: PDF download for every ODI match

Branch: `feature/match-pdf-download`

## Overview

Add a `PDF` button to every row of the ODI matches table. A click downloads a PDF of that match's scorecard.
The PDF is built in the browser from the match data that is already loaded and cached (spec 04). No new
request and no API change. (The existing `POST /PDF/cricketMatches/generatePdf` only saves files on the server
disk and returns an empty 200, so it cannot give a download.)

## Depends on

- 01 to 05, merged (matches table, scorecard reader, query cache).

## API used

No endpoint. Reads the match already in the table: `OdiMatch` fields (`matchTitle`, `matchDate`, `venue`,
`result`, `matchNumber`) and `readMatchScorecard(match)` (series, season, toss, player of the match, umpires,
two innings with batting rows, bowling rows, extras, fall of wickets, did not bat).

## Requirements

### Button
1. The matches table gets a last column `PDF`. Every row has a button `PDF` with accessible name
   `PDF <matchTitle>` (the `Scorecard` button stays).
2. A click downloads one file named `<matchNumber>_<matchTitle>.pdf`. Characters not allowed in file names
   (`\ / : * ? " < > |`) become `_`, spaces become `_`. With no `matchNumber`, the name is
   `<matchDate>_<matchTitle>.pdf`.
3. The click makes no API request; it works from cached data. The only requests are for the two team logo images
   from the app's own `public/team-logos/` folder (rule 4).

### PDF content (same layout as the server PDF)
The layout is ported from the server code: `CricketService.Data/Utils/MatchPDFHandler.cs` (`AddPDFLimitedOverCricketMatch`),
`PDFHandlerExtensions.cs` (`AddMatchDetailsSection`, `AddMatchDetails`, `AddScorBoardHeader`, `AddBattingScoreCard`,
`AddBowlingScoreCard`, `AddScorboardCell`), `Helpers/MatchTheme.cs`, `BaseColorHelper.cs`, `PageEventHelper.cs`.
One A4 portrait page, units in points, margins left/right/top 10 and bottom 25. Colours (RGB):
light khaki 234,255,128; peach orange 255,187,153; pale lavender 203,204,255; medium spring bud 204,255,153;
blizzard blue 179,229,255; saffron 255,187,51; bright ube 204,153,255.
4. **Match details block** (top, 3 columns 1:4:1): left and right cells show the logos of team 1 and team 2
   (like the server, fitted in a box of the cell width and 100 high, centred). A team with no logo file, or a logo that
   cannot be loaded, shows its name (bold, centred) instead. Logos are the same files the server uses
   (`CricketService.Data/StaticData/TeamImage`), copied to `public/team-logos/` for the 29 ODI teams, with the
   file name of each team in `src/teamLogoFiles.ts`; they are fetched on the click and embedded as PNG or JPEG; the middle is a 2-column table (1:3, font 8, black
   borders) with key cells on bright ube and value cells on saffron, rows in this order: `Match Number`,
   `Season`, `Series`, `Match Title`, `Result`, `Toss`, `Venue`, and `Player Of The Match` only when present.
5. **Scoreboards in two columns**, team 1 on the left, team 2 on the right:
   - a black bar with white bold text `<Team> Batting Scoreboard` over each column;
   - batting table, columns `Player Name` (5), `Runs` (1), `Balls` (1), `4s` (0.75), `6s` (0.75); header row on
     light khaki; each batter row 30 high: player cell cyan with the name (bold) over the dismissal text,
     `Runs` bold, all number cells on medium spring bud, font 6; a "not out" row has a light-grey frame;
     each did-not-bat player is a row (yellow player cell, text `did not bat`, `-` in the four number cells);
   - then a row `Extras` (pale lavender label) with the extras total, a row `Total` (blue label, white text)
     with `<runs>/<wickets> (<overs> overs)` on peach orange, and a line `fall of wickets: <first 10 entries,
     comma separated>`;
   - a black bar `<Team 2> Bowling Scoreboard` (left) and `<Team 1> Bowling Scoreboard` (right), then bowling tables with
     columns `Player Name` (3), `Wickets`, `Overs`, `Runs`, `WB`, `NB` (1 each); header row on peach orange; bowler name
     bold on white, number cells on blizzard blue. The left table lists the bowlers who bowled to team 1.
6. **Result bar**: full width, red background, bold white 12 pt text, centred, with the match result.
7. **Page marks**: `Owned By: Vikas Jaiswal` top left, `Cricket Data` top right, `Page <n> of <total>` bottom centre
   (bold 10 pt), as in `PageEventHelper.cs`.
8. Numbers: a missing number shows `-`. Total runs, wickets and extras use `getInningsTotalRuns`, `getInningsWickets`
   (the same numbers as the scorecard dialog). The innings overs are the sum of the overs bowled in that innings' bowling
   table (counted in balls, shown as `o.b`), because the match list has no overs total.
9. When the scorecard cannot be read (`readMatchScorecard` returns null), the PDF has the match details block with
   the fields that exist, and the result bar. No scoreboards. No crash.

### Errors and loading
10. The PDF library loads on the first click (separate chunk), so the first page load does not grow.
11. If building the PDF fails, show an inline message `Could not create the PDF.` near the table; no
    uncaught exception. The message clears on the next successful click.

## Files to change or create

All under `CricketService.UI.V2/`:
- New: `src/matchPdf.ts` (`getMatchPdfFileName`, `buildMatchPdf`, `downloadMatchPdf`; no React)
- New: `src/teamLogoFiles.ts` (team name to logo file name) and `public/team-logos/*` (29 images, about 2 MB, copied
  from the server's `StaticData/TeamImage`; not bundled into the JS)
- `src/components/MatchesTable.tsx`: `PDF` column, button, error message
- `src/styles.css`: only if the error message needs a style
- `package.json`, `package-lock.json`: new dependencies
- Tests next to each file: new `matchPdf.test.ts`; update `MatchesTable.test.tsx` and `OdiMatchesPage.test.tsx`
  (column count)
- `CLAUDE.md`: Layout line for `matchPdf.ts`

## New dependencies

- `jspdf` (create the PDF)
- `jspdf-autotable` (tables)

## Rules

- Follow the Naming section of `CLAUDE.md`. TypeScript strict, no `any`.
- Do not change the API or the database.

## Out of scope

- Other formats (Test, T20I), PDF for many matches at once, a PDF button inside the scorecard dialog,
  logos for teams that are not ODI teams, player photos, multi-page layouts, printing, saving to a server folder.

## Definition of done

- [ ] Every row on every page has a working `PDF` button; the file name follows rule 2.
- [ ] The PDF follows rules 4 to 8 and looks like the server PDF (layout, colours, page marks), checked by
      opening a real file next to a server-made one; totals match the dialog.
- [ ] Both team logos show in the header (a PNG and a JPEG team checked); a team without a logo shows its name.
- [ ] The whole match fits on one A4 page; a match with an unreadable scorecard still downloads a short PDF.
- [ ] No API request on click (only the two logo images); the library is a separate chunk (not in the main bundle).
- [ ] Failure shows `Could not create the PDF.`
- [ ] No console errors. Type-check, tests and build pass.

## Decisions

- Browser generation chosen by the user over a new API endpoint. After seeing a first version with plain tables, the
  user asked for the same format as the server PDF, so the layout is ported from the server code (rules 4 to 7).
