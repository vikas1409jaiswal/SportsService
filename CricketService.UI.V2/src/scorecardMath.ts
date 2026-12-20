import type { InternationalInningsScorecard } from "./api/internationalMatchesApi";

const MISSING_NUMBER_TEXT = "-";

export function getInningsTotalRuns(innings: InternationalInningsScorecard): number {
  const batterRuns = innings.batting.reduce((total, row) => total + (row.runs ?? 0), 0);
  const extras = Number(innings.extras);
  return batterRuns + (Number.isFinite(extras) ? extras : 0);
}

/** Uses fall of wickets; when the API has none, counts batters who are not "not out". */
export function getInningsWickets(innings: InternationalInningsScorecard): number {
  if (innings.fallOfWickets.length > 0) return innings.fallOfWickets.length;
  return innings.batting.filter((row) => row.dismissal.trim().toLowerCase() !== "not out").length;
}

/** Text for a number the API may have left out: "-" when missing. */
export function formatCount(value: number | null): string {
  return value === null ? MISSING_NUMBER_TEXT : String(value);
}

/** Text with 2 decimals; "-" when missing. */
export function formatDecimal(value: number | null): string {
  return value === null ? MISSING_NUMBER_TEXT : value.toFixed(2);
}

/** Overs bowled in an innings (sum of the bowling rows, counted in balls), as `o.b`; whole overs have no `.b`. */
export function getInningsOvers(innings: InternationalInningsScorecard): string {
  const totalBalls = innings.bowling.reduce((total, row) => {
    const overs = row.overs ?? 0;
    const wholeOvers = Math.floor(overs);
    return total + wholeOvers * 6 + Math.round((overs - wholeOvers) * 10);
  }, 0);
  const remainingBalls = totalBalls % 6;
  const wholeOvers = Math.floor(totalBalls / 6);
  return remainingBalls === 0 ? String(wholeOvers) : `${wholeOvers}.${remainingBalls}`;
}
