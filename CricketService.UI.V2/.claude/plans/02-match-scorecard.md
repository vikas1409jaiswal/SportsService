# Plan 02: Professional look and match scorecard

1. **Keep scorecard data on each match** (`src/api/odiMatchesApi.ts`)
   - `OdiMatch` gains the match fields (`series`, `season`, `matchNumber`, `tossDecision`, `playerOfTheMatch`,
     `umpires`) and `team1`, `team2` as `unknown`-typed raw data, copied through the existing mapping. The list
     check stays the five fields only, so a bad scorecard never fails the list.
   - New types `OdiMatchScorecard`, `InningsScorecard`, `BattingRow`, `BowlingRow`.
   - New `readMatchScorecard(match)`: checks teams, batting and bowling rows field by field and returns the
     scorecard or `null` when malformed. It also reads `extras` (numeric string), `fallOfWickets`, `didNotBat`;
     missing arrays count as empty. Pure function, no React.
   - Check: unit tests (valid match, empty innings, malformed row, missing optional arrays).
2. **Scorecard maths** (`src/scorecardMath.ts`): `getInningsTotalRuns`, `getInningsWickets`, `formatDecimal`
   (2 decimals). Pure. Check: unit tests, including `extras` as a string and 158 / 10 for the real shape.
3. **Innings component** (`src/components/InningsScorecard.tsx`): title `<team> innings`, total, batting table,
   extras, did not bat, fall of wickets, bowling table; `Scorecard not available` when it has no batting rows.
4. **Dialog** (`src/components/MatchScorecardDialog.tsx`)
   - `role="dialog"`, `aria-modal`, `aria-labelledby` the title; header, info block, two innings, or the
     malformed message.
   - Closes on `Close`, `Escape`, backdrop click. Moves focus in on open, returns it to the opener on close
     (opener passed as a ref). Sets `overflow: hidden` on `body` while open and restores it.
5. **Table and page** (`src/components/MatchesTable.tsx`, `src/OdiMatchesPage.tsx`)
   - Table gets the `Scorecard` column and an `onOpenScorecard(match, button)` prop. The page owns the open
     match; the table keeps its page index because it stays mounted behind the dialog.
   - Page renders the header bar, the card, the `1000 matches` line.
6. **Styles** (`src/styles.css`): variables first, then header, card, table (sticky header via the scroll
   container with a fixed max height, hover, nowrap date), pager and button states, dialog, scorecard tables.
   Colours are picked and the contrast numbers checked with a small script before writing the tests.
7. **Tests** (`test-writer` from the spec, then `test-runner`): requirements 6, 9–20; the API is mocked with
   the spec's shape and a few edge matches (empty innings, malformed).
8. **Real run** in headless Chrome against the live API: dialog for match 1 (text from the Definition of
   done), one of the 57 empty-innings matches, Escape and focus return, 320 px width (no page scroll), console
   errors, and a screenshot of the list and the dialog that I look at.
9. **Docs**: `CLAUDE.md` Layout.

**Main risk:** the sticky table header needs a scroll container with a fixed height; combined with sideways
scroll on phones this can fight. If it does, the header stays sticky on wide screens and plain on narrow ones.

**Second risk:** focus return and `Escape` are easy to get subtly wrong in jsdom versus a real browser, so I
check both the tests and the real run.
