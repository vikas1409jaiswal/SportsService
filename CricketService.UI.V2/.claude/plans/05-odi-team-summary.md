# Plan 05: ODI Team Summary

Spec: `.claude/spec/05-odi-team-summary.md`. Branch: `feature/odi-team-summary`.

## Steps

1. **`src/teamSummary.ts`** (pure, no React)
   - `TeamSummaryRow` type: `teamName`, `firstYear`, `lastYear`, `matches`, `won`, `lost`, `tied`,
     `tieWon`, `tieLost`, `noResult`.
   - `buildTeamSummaryRows(matches: OdiMatch[]): TeamSummaryRow[]`: reads `team1.team.name`,
     `team2.team.name`, `matchDate`, `result` from each `rawMatch` (skips a match with a non-text field).
     Result parsing: text before ` won by` is the winner; `Match tied` with optional `(<team> won ...)`;
     `No result` / `Match abandoned`. Winner is matched by exact name equal to one of the two teams, so
     `India` never matches `West Indies`. Sorted by name, case-insensitive.
   - `formatSpan`, `formatWinLossRatio` (3 decimals, `-` if divisor 0), `formatWinPercentage` (2 decimals,
     truncated, `0.00` if no decided matches).
   - Check: unit tests, including Canada-, Bangladesh- and Asia XI-style cases from the picture.
2. **`src/components/TeamSummaryTable.tsx`**: props `rows`; collapsible `Team Summary` (h2 holding a button
   with `aria-expanded`, open at first) and the 11-column table.
   - Check: component tests (collapse and open, headers, a row's cells).
3. **`src/CricketRecordsPage.tsx`**: `useQuery(odiMatchesQueryOptions)`; `Loading...`,
   `Error loading team summary.`, otherwise the table; rows built with `useMemo`.
   - Check: page tests with a fetch mock (no request when cache fresh, loading, error, rows shown).
4. **`src/styles.css`**: collapsible header button, right-aligned number columns, grey header row, row
   dividers, horizontal scroll wrapper. Reuse existing variables and table styles.
5. **Update tests** that expect `Records are coming soon.` (`CricketRecordsPage.test.tsx`, `App.test.tsx`
   if it checks it); render with `renderWithQueryClient`. New tests written by `test-writer` from the spec.
6. **Real run**: API on 5001, `npm run dev`, open `#/` records tab, compare India, Canada, Bangladesh and
   Asia XI rows with the picture, check collapse, check network shows no extra request after the ODI page.
7. **Docs**: `CLAUDE.md` Layout line for `teamSummary.ts` and `TeamSummaryTable.tsx`; update the
   `CricketRecordsPage` description.
8. `npm run typecheck`, `npm test`, `npm run build`.

## Risks

- The match list is about 46 MB; grouping it is one pass (~tens of ms), done once with `useMemo`.
- Result text variants not seen (for example a tie-breaker written without a team name): they count as
  `Tied` only, never as an error.
- Team names in `result` may differ from `team.name` (short names). Wins that cannot be matched would be
  missed; the real run compares totals (`Won + Lost + Tied + NR` should equal `Mat` for each team) to catch
  this.
