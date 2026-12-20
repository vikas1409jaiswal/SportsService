import type { InternationalMatch } from "./api/internationalMatchesApi";

export interface TeamSummaryRow {
  teamName: string;
  firstYear: number;
  lastYear: number;
  matches: number;
  won: number;
  lost: number;
  tied: number;
  tieWon: number;
  tieLost: number;
  noResult: number;
}

interface MatchFacts {
  teamNames: [string, string];
  year: number | null;
  result: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readTeamName(side: unknown): string | null {
  if (!isRecord(side) || !isRecord(side.team)) return null;
  const name = side.team.name;
  return typeof name === "string" && name !== "" ? name : null;
}

/** The year is the last 4-digit part of a date like `May 26 1995`. */
export function readYear(matchDate: string): number | null {
  const found = matchDate.match(/(\d{4})\s*$/);
  return found ? Number(found[1]) : null;
}

function readMatchFacts(match: InternationalMatch): MatchFacts | null {
  if (typeof match.rawMatch !== "object" || match.rawMatch === null) return null;
  const raw = match.rawMatch as Record<string, unknown>;
  const firstTeam = readTeamName(raw.team1);
  const secondTeam = readTeamName(raw.team2);
  if (firstTeam === null || secondTeam === null) return null;
  return { teamNames: [firstTeam, secondTeam], year: readYear(match.matchDate), result: match.result };
}

/** The winner in `X won by ...`, `X won (lost fewer wickets)` or `X awarded the match ...`, or null. */
function readWinnerName(result: string): string | null {
  const found = result.match(/^(.+?) (?:won by |won \(|awarded the match)/);
  return found?.[1] ?? null;
}

/** The team that won the tie-breaker in `Match tied (X won the Super Over)`, or null. */
function readTieBreakWinnerName(result: string): string | null {
  const found = result.match(/^Match tied\s*\((.+?) won\b/);
  return found?.[1] ?? null;
}

function isNoResult(result: string): boolean {
  return result.startsWith("No result") || result.startsWith("Match abandoned");
}

function makeEmptyRow(teamName: string): TeamSummaryRow {
  return {
    teamName,
    firstYear: Number.POSITIVE_INFINITY,
    lastYear: Number.NEGATIVE_INFINITY,
    matches: 0,
    won: 0,
    lost: 0,
    tied: 0,
    tieWon: 0,
    tieLost: 0,
    noResult: 0,
  };
}

function addMatchToRow(row: TeamSummaryRow, facts: MatchFacts) {
  row.matches += 1;
  if (facts.year !== null) {
    row.firstYear = Math.min(row.firstYear, facts.year);
    row.lastYear = Math.max(row.lastYear, facts.year);
  }

  const { result, teamNames } = facts;
  if (result.startsWith("Match tied")) {
    row.tied += 1;
    const tieBreakWinnerName = readTieBreakWinnerName(result);
    if (tieBreakWinnerName === row.teamName) row.tieWon += 1;
    else if (tieBreakWinnerName !== null && teamNames.includes(tieBreakWinnerName)) row.tieLost += 1;
    return;
  }

  const winnerName = readWinnerName(result);
  if (winnerName !== null) {
    if (winnerName === row.teamName) row.won += 1;
    else if (teamNames.includes(winnerName)) row.lost += 1;
    return;
  }

  if (isNoResult(result)) row.noResult += 1;
}

/** One row per ODI team, sorted by team name. A match with unreadable teams is skipped. */
export function buildTeamSummaryRows(matches: InternationalMatch[]): TeamSummaryRow[] {
  const rowsByTeamName = new Map<string, TeamSummaryRow>();

  for (const match of matches) {
    const facts = readMatchFacts(match);
    if (facts === null) continue;
    for (const teamName of facts.teamNames) {
      let row = rowsByTeamName.get(teamName);
      if (row === undefined) {
        row = makeEmptyRow(teamName);
        rowsByTeamName.set(teamName, row);
      }
      addMatchToRow(row, facts);
    }
  }

  return [...rowsByTeamName.values()].sort((first, second) =>
    first.teamName.localeCompare(second.teamName, undefined, { sensitivity: "base" }),
  );
}

function cutDecimals(value: number, decimals: number): string {
  const factor = 10 ** decimals;
  // The small offset stops values like 0.29 * 100 = 28.999... from losing a digit.
  return (Math.floor(value * factor + 1e-9) / factor).toFixed(decimals);
}

export function formatSpan(row: TeamSummaryRow): string {
  if (!Number.isFinite(row.firstYear) || !Number.isFinite(row.lastYear)) return "-";
  return `${row.firstYear}-${row.lastYear}`;
}

export function formatWinLossRatio(row: TeamSummaryRow): string {
  const divisor = row.lost + row.tieLost;
  if (divisor === 0) return "-";
  return cutDecimals((row.won + row.tieWon) / divisor, 3);
}

export function formatWinPercentage(row: TeamSummaryRow): string {
  const decidedMatches = row.matches - row.noResult;
  if (decidedMatches <= 0) return "0.00";
  const unresolvedTies = row.tied - row.tieWon - row.tieLost;
  const points = row.won + row.tieWon + 0.5 * unresolvedTies;
  return cutDecimals((points / decidedMatches) * 100, 2);
}
