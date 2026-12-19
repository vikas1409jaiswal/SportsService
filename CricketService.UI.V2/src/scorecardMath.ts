import type { OdiInningsScorecard } from "./api/odiMatchesApi";

const MISSING_NUMBER_TEXT = "-";

export function getInningsTotalRuns(innings: OdiInningsScorecard): number {
  const batterRuns = innings.batting.reduce((total, row) => total + (row.runs ?? 0), 0);
  const extras = Number(innings.extras);
  return batterRuns + (Number.isFinite(extras) ? extras : 0);
}

/** Uses fall of wickets; when the API has none, counts batters who are not "not out". */
export function getInningsWickets(innings: OdiInningsScorecard): number {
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
