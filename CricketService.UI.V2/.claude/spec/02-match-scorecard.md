# 02: Professional look and match scorecard

Branch: `feature/match-scorecard`

## Overview

Two changes to the ODI matches page from spec 01:
1. A more professional look: page header, card layout, clearer table, consistent colours and spacing.
2. Each row gets a `Scorecard` button. It opens the match detail with the full scorecard of both teams.

## Depends on

- 01 (ODI matches list), merged.
- `CricketService.Api` on `http://localhost:5001` with ODI matches seeded.
- Naming rules in `CLAUDE.md`.

## API used

No new request. The list call from spec 01 (`GET /CricketMatch/internationalMatches?format=2`) already returns
the full scorecard of every match, so the scorecard is read from the match the row came from. (The single-match
endpoint `GET /CricketMatch/internationalMatches/{matchNumber}?format=2` returns the same object; it is not
used.)

Fields used, checked against the live API (1000 ODI matches):

| Where | Field | Type | Example |
| --- | --- | --- | --- |
| match | `matchTitle`, `matchDate`, `venue`, `result` | string | as in spec 01 |
| match | `series`, `matchNumber`, `matchType`, `season` | string | `England [Marylebone Cricket Club] tour of Australia`, `ODI no. 1`, `day (40-over match)`, `1970/71` |
| match | `tossDecision` | string | `Australia, elected to field first` |
| match | `playerOfTheMatch` | `{ playerName: string, href: string }` | `John Edrich` |
| match | `umpires` | string[] | `["Lou Rowan", "Tom Brooks"]` |
| `team1`, `team2` | `team.name` | string | `England` |
| `team1`, `team2` | `extras` | string holding a number | `"10"` |
| `team1`, `team2` | `battingScoreCard` | array | see below |
| `team1`, `team2` | `bowlingScoreCard` | array | see below |
| `team1`, `team2` | `fallOfWickets` | string[] | `["1-21 (Geoff Boycott)"]` |
| `team1`, `team2` | `didNotBat` | `{ name, href }[]` | `Ashley Mallett` |

- Batting row: `playerName.name`, `outStatus` (string), `runsScored`, `ballsFaced`, `minutes`, `fours`, `sixes`
  (numbers), `strikeRate` (number, may have many decimals).
- Bowling row: `playerName.name`, `oversBowled`, `maidens`, `runsConceded`, `wickets`, `wideBall`, `noBall`
  (numbers), `economy` (number, many decimals).
- **Each team block is one innings of that team:** its `battingScoreCard` is that team's batting and its
  `bowlingScoreCard` is the opposition bowlers who bowled against it. (Checked on all 1000 matches: no bowler
  is ever on the batting team's own side.)
- There is no field for the team total or overs. The total is computed: sum of `runsScored` plus `extras`.
  Wickets are the number of `fallOfWickets` entries; when there are none, the number of batting rows whose
  `outStatus` is not `not out` (checked: `outStatus` is either `not out` or a dismissal text).
- The API leaves a number out when it is unknown (the key is absent). In the live data (4263 ODI matches at
  the time of checking, still growing) 956 matches have batting rows without `minutes` (14911 rows),
  `fours` (506), `sixes` (455) or `runsScored` and `ballsFaced` (34): older matches did not record them.
  A missing number is normal, not an error.
- Other data gaps seen in the live data: 57 of 2000 team innings have no batting or bowling rows (abandoned or
  no-result matches); 106 have no `fallOfWickets`; `didNotBat` is empty in most; `playing11` is missing in
  those 57.

## Requirements

### Look
1. A page header bar with the app name `Cricket Service` and the page title `ODI International Matches`.
   The old `<h2>` title inside the table moves into the header.
2. The content sits in a centred card on a light background, with a maximum width; text uses one system
   font stack and a clear size scale (title, body, small).
3. The table has a distinct header row that stays visible while the rows scroll, row hover highlight,
   comfortable padding, and the `Date` column does not wrap. Long `Result` text wraps.
4. Colours come from CSS variables defined once (background, card, text, muted text, border, primary).
   Text and background contrast is at least 4.5:1.
5. Buttons and the pager have hover, focus-visible and disabled styles. Everything works with the keyboard.
6. The page shows a match count line above the table, for example `1000 matches`.
7. `Loading...` and `Error loading matches.` keep their text but are shown as a centred message inside the
   card.
8. On a phone-sized screen (320 px wide) there is no horizontal scroll of the page itself; the table scrolls
   sideways inside its card, and the pager wraps.

### Scorecard button and dialog
9. A new last column with header `Scorecard` has a `Scorecard` button in every row.
10. Clicking it opens a dialog (`role="dialog"`, labelled by its title) on top of the page. The list behind it
    keeps its page and scroll position.
11. The dialog closes with a `Close` button, with the `Escape` key, and by clicking the dark backdrop. Focus
    moves into the dialog when it opens and returns to the clicked `Scorecard` button when it closes. The page
    behind does not scroll while it is open.
12. The dialog header shows: `matchTitle`; below it `matchNumber`, `matchDate`, `venue`; `series` and `season`;
    `result` highlighted. Fields that are empty strings are left out.
13. A match info block shows: toss (`tossDecision`), `Player of the match` (name), `Umpires` (names joined by
    `, `). Each is left out if empty.
14. For each of `team1` and `team2`, in that order, an innings section titled
    `<team name> innings` and the innings total as `<runs> / <wickets>`, computed as in the API section
    (for example `158 / 10`).
15. The batting table of an innings has columns `Batter`, `Dismissal`, `R`, `B`, `M`, `4s`, `6s`, `SR` filled
    from `playerName.name`, `outStatus`, `runsScored`, `ballsFaced`, `minutes`, `fours`, `sixes`,
    `strikeRate`. Strike rate shows 2 decimals. A number the API leaves out shows `-` (and counts as 0 in the innings total).
    Rows keep the API order. Numeric columns are right-aligned.
16. Under the batting table: `Extras` with the `extras` value; `Did not bat` with the names joined by `, `
    (left out if none); `Fall of wickets` with the entries joined by `, ` (left out if none).
17. The bowling table of an innings is titled `Bowling` and has columns `Bowler`, `O`, `M`, `R`, `W`, `Wd`,
    `Nb`, `Econ` filled from `playerName.name`, `oversBowled`, `maidens`, `runsConceded`, `wickets`,
    `wideBall`, `noBall`, `economy`. Economy shows 2 decimals. A number the API leaves out shows `-`. Rows keep the API order.
18. An innings with no batting rows shows `Scorecard not available` in place of its tables, and its total is
    left out. If both innings have none, the dialog still opens and shows the header and info block.
19. If a match's scorecard data is malformed (a batting or bowling row without a player name, a batting row
    without dismissal text, or a number field that holds something other than a number), the dialog shows `Scorecard not available for this match.` in place of the innings. The match
    list itself is not affected.
20. The dialog is readable at 320 px wide: its tables scroll sideways inside the dialog.

## Files to change or create

All under `CricketService.UI.V2/`:
- `src/api/odiMatchesApi.ts`: also keeps the scorecard fields on each match (typed as unchecked until the
  dialog needs them), and a function that checks and returns the scorecard of one match
- `src/OdiMatchesPage.tsx`: holds which match is open
- `src/components/MatchesTable.tsx`: new `Scorecard` column, new look
- New components, one file each with its test: `MatchScorecardDialog.tsx`, `InningsScorecard.tsx`
- `src/styles.css`: the new look, split by area if it grows long
- `CLAUDE.md`: Layout

## New dependencies

None. Plain CSS. The dialog is a normal element with `role="dialog"` and `aria-modal="true"`, not the native
`<dialog>` element (its support in the jsdom test environment is incomplete).

## Rules

- Follow the Naming section of `CLAUDE.md`.
- TypeScript strict, no `any`. API data is checked before use (requirement 19).
- Do not change the API or the database.
- Do not copy code or styles from V1.
- The match list validation stays as in spec 01: only the five list fields can fail the whole list.

## Out of scope

- Other formats, team flags or logos, player pages or links, charts.
- Filters, search, sorting, a route or URL for a match, a separate full page for a match.
- Playing 11, internationalDebut, and the series result.
- Changing the API (a lighter list endpoint and a separate scorecard request are future work; the list
  response is about 8.7 MB because of the scorecards).
- A dark theme.

## Definition of done

- [ ] Header bar, card, sticky table header, row hover, match count (`1000 matches`) are visible in the browser.
- [ ] Every row has a `Scorecard` button; the column header is `Scorecard`.
- [ ] For match 1 (`England vs Australia`, `Jan 05 1971`) the dialog shows: title, `Melbourne Cricket Ground`,
      `Australia won by 5 wickets (with 42 balls remaining)`, toss, `Player of the match` `John Edrich`,
      umpires `Lou Rowan, Tom Brooks`, two innings sections with totals computed from the data, batting
      rows starting `Geoff Boycott c Lawry b Thomson 8 37 34 0 0 21.62`, bowling rows starting
      `Graham McKenzie 7.4 0 22 2 0 0 2.87`, extras, fall of wickets.
- [ ] A match with an empty innings (one of the 57) shows `Scorecard not available` for that innings and does
      not crash.
- [ ] `Close`, `Escape` and backdrop click close the dialog; focus returns to the clicked button; the list keeps
      its page.
- [ ] A malformed scorecard shows `Scorecard not available for this match.` (checked by test).
- [ ] No horizontal page scroll at 320 px wide; no console errors.
- [ ] Contrast of text on its background is at least 4.5:1 for body text, muted text and buttons.
- [ ] Type-check, tests and build pass.
