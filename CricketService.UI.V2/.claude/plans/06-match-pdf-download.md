# Plan 06: PDF download for every ODI match

Spec: `.claude/spec/06-match-pdf-download.md`. Branch: `feature/match-pdf-download`.

## Steps

1. **Dependencies**: `npm install jspdf jspdf-autotable` in `CricketService.UI.V2/`.
   - Check: `package.json` and `package-lock.json` list both; `npm run typecheck` still passes.
2. **`src/matchPdf.ts`** (no React): port of the server layout (spec rules 4 to 9), in points (`unit: "pt"`, A4).
   - `getMatchPdfFileName(match)`: unchanged.
   - Colour constants `PDF_COLORS` (from `BaseColorHelper.cs`): khaki, peach, lavender, spring bud, blizzard blue,
     saffron, ube.
   - `buildMatchPdf(match): Promise<jsPDF>`: dynamic `import("jspdf")` and `import("jspdf-autotable")`.
     Small functions: `drawMatchDetails` (team names + key/value table), `drawScoreboardBar` (black bars),
     `drawBattingTable` and `drawBowlingTable` (autoTable at the left or right column; player cell drawn in
     `didDrawCell` as bold name over dismissal; row fills and not-out frame via `didParseCell`), `drawResultBar`,
     `drawPageMarks` (`Owned By: Vikas Jaiswal`, `Cricket Data`, `Page n of N`).
   - Logos: `public/team-logos/` (copied from `StaticData/TeamImage`, 29 ODI teams), `src/teamLogoFiles.ts` (name to
     file), `loadTeamLogo(teamName)` (fetch, check `image/*` content type, base64 data URL; null on any failure) and
     `drawTeamLogo` (fit in the cell box, else draw the name). Logos load in parallel before drawing.
   - `getInningsOvers(innings)`: sums bowling overs in balls and formats `o.b` (put in `scorecardMath.ts` if it
     is a pure number helper, with a test).
   - `downloadMatchPdf(match)`: unchanged.
   - Reuse `readMatchScorecard`, `getInningsTotalRuns`, `getInningsWickets`, `formatCount`.
   - Check: `matchPdf.test.ts` rewritten from the spec (mocked jsPDF/autoTable): details rows and order, headers and
     column names of both tables, did-not-bat rows, Extras/Total/fall-of-wickets text, bar texts, page marks, null scorecard.
3. **`src/components/MatchesTable.tsx`**
   - Add header `PDF`, `COLUMN_COUNT` 6 to 7, a `PDF` button per row (`aria-label="PDF <matchTitle>"`).
   - `handleDownloadPdf(match)`: `try { await downloadMatchPdf(match); clear error } catch { set error }`.
     Error `Could not create the PDF.` shown above the table (`role="alert"`).
   - Prop `onDownloadPdf` (default `downloadMatchPdf`) so tests can replace it without loading jsPDF.
   - Check: `MatchesTable.test.tsx` (header, one button per row, click calls handler with that match,
     failure shows the message, next success clears it); `OdiMatchesPage.test.tsx` updated for the extra column.
4. **`src/styles.css`**: only if the error message needs a style; reuse existing `message` class first.
5. **`CLAUDE.md`**: Layout line for `matchPdf.ts`; add `jspdf`, `jspdf-autotable` to the Stack line.
6. **Tests**: written by the `test-writer` subagent from the spec, run by `test-runner`. Never weaken a test.
7. **Real run**: API on 5001, `npm run dev` (port 44440). Click `PDF` on rows on the first and a later page and
   on a match with missing numbers. Open the files: totals and names match the scorecard dialog, long tables
   break across pages. Network tab: no request on click; `jspdf` loads as a separate chunk on first click.
   Console: no errors.
8. `npm run typecheck`, `npm test`, `npm run build` (confirm a separate jsPDF chunk in the build output).

## Risks

- Bundle size: jsPDF is large; the dynamic `import()` keeps it out of the main bundle (step 8 checks it).
- `jspdf-autotable` typing with TypeScript 7 strict: use its function form `autoTable(doc, options)`.
- Match titles or names with non-Latin characters: jsPDF's built-in fonts only cover Latin-1, so such text
  may show wrongly. The real run checks a few teams and players; if it is a problem, report it, as a custom
  font would be a new dependency or asset outside this spec.
- Logos: a new team without a file in `teamLogoFiles.ts` shows its name; the dev server answers unknown paths with
  `index.html` (status 200), so the content type is checked. Images are about 2 MB in total, only 2 are fetched per click.
- Side-by-side tables must stay on one page (11 batters x 30 pt + bowling fits in 842 pt); checked on a match with
  11 batters and a long bowling list. Overs come from the bowling rows, so a match with missing bowling data shows `0`.
