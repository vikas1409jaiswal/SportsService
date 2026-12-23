import type { InternationalMatch } from "./api/internationalMatchesApi";

export interface MatchFilters {
  team1: string;
  team2: string;
  year: string;
  /** Lowest match number, as typed. Empty means no lower limit. */
  numberFrom: string;
  /** Highest match number, as typed. Empty means no upper limit. */
  numberTo: string;
  venue: string;
}

export const EMPTY_MATCH_FILTERS: MatchFilters = {
  team1: "",
  team2: "",
  year: "",
  numberFrom: "",
  numberTo: "",
  venue: "",
};

const TEAM_SEPARATOR = " vs ";

/** Splits `England vs Australia` into its two team names; a missing team is an empty string. */
export function getMatchTeams(match: InternationalMatch): { team1: string; team2: string } {
  const separatorIndex = match.matchTitle.indexOf(TEAM_SEPARATOR);
  if (separatorIndex < 0) {
    return { team1: match.matchTitle.trim(), team2: "" };
  }
  return {
    team1: match.matchTitle.slice(0, separatorIndex).trim(),
    team2: match.matchTitle.slice(separatorIndex + TEAM_SEPARATOR.length).trim(),
  };
}

/** The year is the last four digits of a date like `Jan 05 1971`; empty when there are none. */
export function getMatchYear(match: InternationalMatch): string {
  return /(\d{4})\s*$/.exec(match.matchDate)?.[1] ?? "";
}

/** The first number in text like `ODI no. 12`; null when there is none. */
export function getMatchNumber(match: InternationalMatch): number | null {
  const digits = /\d+/.exec(match.matchNumber ?? "")?.[0];
  return digits === undefined ? null : Number(digits);
}

function parseLimit(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const limit = Number(trimmed);
  return Number.isFinite(limit) ? limit : null;
}

export function isMatchFilterActive(filters: MatchFilters): boolean {
  return Object.values(filters).some((value) => value.trim() !== "");
}

export function filterMatches(matches: readonly InternationalMatch[], filters: MatchFilters): InternationalMatch[] {
  const numberFrom = parseLimit(filters.numberFrom);
  const numberTo = parseLimit(filters.numberTo);
  const venueText = filters.venue.trim().toLowerCase();

  return matches.filter((match) => {
    const { team1, team2 } = getMatchTeams(match);
    if (filters.team1 && team1 !== filters.team1) return false;
    if (filters.team2 && team2 !== filters.team2) return false;
    if (filters.year && getMatchYear(match) !== filters.year) return false;
    if (venueText && !match.venue.toLowerCase().includes(venueText)) return false;
    if (numberFrom !== null || numberTo !== null) {
      const matchNumber = getMatchNumber(match);
      if (matchNumber === null) return false;
      if (numberFrom !== null && matchNumber < numberFrom) return false;
      if (numberTo !== null && matchNumber > numberTo) return false;
    }
    return true;
  });
}

/** Distinct team names (first and second team together) and years, sorted, for the filter lists. */
export function getFilterOptions(matches: readonly InternationalMatch[]): { teams: string[]; years: string[] } {
  const teams = new Set<string>();
  const years = new Set<string>();
  for (const match of matches) {
    const { team1, team2 } = getMatchTeams(match);
    if (team1) teams.add(team1);
    if (team2) teams.add(team2);
    const year = getMatchYear(match);
    if (year) years.add(year);
  }
  return {
    teams: [...teams].sort((a, b) => a.localeCompare(b)),
    years: [...years].sort((a, b) => Number(b) - Number(a)),
  };
}
