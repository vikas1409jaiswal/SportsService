import type { InternationalMatch } from "./api/internationalMatchesApi";
import {
  buildTeamSummaryRows,
  formatSpan,
  formatWinLossRatio,
  formatWinPercentage,
  readYear,
  type TeamSummaryRow,
} from "./teamSummary";

function makeInternationalMatch(team1: string, team2: string, matchDate: string, result: string): InternationalMatch {
  return {
    matchUuid: "uuid",
    matchDate,
    matchTitle: `${team1} vs ${team2}`,
    venue: "Venue",
    result,
    rawMatch: { team1: { team: { name: team1 } }, team2: { team: { name: team2 } } },
  };
}

function makeRow(overrides: Partial<TeamSummaryRow>): TeamSummaryRow {
  return {
    teamName: "Team",
    firstYear: 2000,
    lastYear: 2001,
    matches: 0,
    won: 0,
    lost: 0,
    tied: 0,
    tieWon: 0,
    tieLost: 0,
    noResult: 0,
    ...overrides,
  };
}

describe("readYear", () => {
  it("reads the last 4 digits of a date", () => {
    expect(readYear("May 26 1995")).toBe(1995);
    expect(readYear("Date 1")).toBeNull();
  });
});

describe("buildTeamSummaryRows", () => {
  const matches = [
    makeInternationalMatch("India", "West Indies", "Jan 1 1990", "India won by 5 wickets"),
    makeInternationalMatch("West Indies", "India", "Jan 1 1995", "West Indies won by 10 runs"),
    makeInternationalMatch("India", "Canada", "Jan 1 2000", "Match tied"),
    makeInternationalMatch("Canada", "India", "Jan 1 2003", "Match tied (Canada won the Super Over)"),
    makeInternationalMatch("Canada", "India", "Jan 1 2007", "Match tied (D/L method)"),
    makeInternationalMatch("India", "Canada", "Jan 1 2011", "No result"),
  ];
  const rows = buildTeamSummaryRows(matches);
  const getRow = (teamName: string) => rows.find((row) => row.teamName === teamName)!;

  it("makes one row per team sorted by name", () => {
    expect(rows.map((row) => row.teamName)).toEqual(["Canada", "India", "West Indies"]);
  });

  it("counts wins and losses without mixing India and West Indies", () => {
    expect(getRow("India")).toMatchObject({ matches: 6, won: 1, lost: 1, noResult: 1 });
    expect(getRow("West Indies")).toMatchObject({ matches: 2, won: 1, lost: 1 });
  });

  it("counts ties and tie-breaker results", () => {
    expect(getRow("Canada")).toMatchObject({ tied: 3, tieWon: 1, tieLost: 0, noResult: 1 });
    expect(getRow("India")).toMatchObject({ tied: 3, tieWon: 0, tieLost: 1 });
  });

  it("gives the span of years", () => {
    expect(formatSpan(getRow("India"))).toBe("1990-2011");
  });

  it("skips a match with unreadable teams", () => {
    const broken: InternationalMatch = { ...makeInternationalMatch("A", "B", "Jan 1 2000", "A won by 1 run"), rawMatch: {} };
    expect(buildTeamSummaryRows([broken])).toEqual([]);
  });
});

describe("formatWinLossRatio", () => {
  it("counts tie-breaker results (Canada 0.395, Bangladesh 0.582)", () => {
    expect(formatWinLossRatio(makeRow({ won: 33, lost: 86, tied: 1, tieWon: 1 }))).toBe("0.395");
    expect(formatWinLossRatio(makeRow({ won: 170, lost: 291, tied: 1, tieLost: 1 }))).toBe("0.582");
  });

  it("shows - when there are no losses", () => {
    expect(formatWinLossRatio(makeRow({ won: 3 }))).toBe("-");
  });
});

describe("formatWinPercentage", () => {
  it("cuts instead of rounding (Asia XI 66.66)", () => {
    expect(formatWinPercentage(makeRow({ matches: 7, won: 4, lost: 2, noResult: 1 }))).toBe("66.66");
  });

  it("counts an unresolved tie as half (India 56.06) and a tie-breaker win as a win (Canada 28.33)", () => {
    expect(formatWinPercentage(makeRow({ matches: 1092, won: 582, lost: 455, tied: 10, noResult: 45 }))).toBe("56.06");
    expect(formatWinPercentage(makeRow({ matches: 124, won: 33, lost: 86, tied: 1, tieWon: 1, noResult: 4 }))).toBe(
      "28.33",
    );
  });

  it("is 0.00 when no match was decided", () => {
    expect(formatWinPercentage(makeRow({ matches: 1, noResult: 1 }))).toBe("0.00");
  });
});

describe("buildTeamSummaryRows with other result wordings", () => {
  it("counts `won (lost fewer wickets)` and `awarded the match` as a win for that team", () => {
    const rows = buildTeamSummaryRows([
      makeInternationalMatch("India", "Zimbabwe", "Jan 1 2000", "India won (lost fewer wickets)"),
      makeInternationalMatch("Pakistan", "India", "Jan 1 2001", "Pakistan awarded the match (opposition conceded)"),
    ]);
    const india = rows.find((row) => row.teamName === "India")!;
    expect(india).toMatchObject({ matches: 2, won: 1, lost: 1 });
  });
});
