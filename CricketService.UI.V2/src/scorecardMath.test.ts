import type { BattingRow, BowlingRow, InternationalInningsScorecard } from "./api/internationalMatchesApi";
import { formatCount, formatDecimal, getInningsOvers, getInningsTotalRuns, getInningsWickets } from "./scorecardMath";

function makeBowlingRow(overs: number | null): BowlingRow {
  return { bowlerName: "Dennis Lillee", overs, maidens: 0, runs: 10, wickets: 1, wides: 0, noBalls: 0, economy: 3 };
}

function makeBattingRow(runs: number, dismissal: string): BattingRow {
  return {
    batterName: "Geoff Boycott",
    dismissal,
    runs,
    balls: 37,
    minutes: 34,
    fours: 0,
    sixes: 0,
    strikeRate: 21.62162162162162,
  };
}

function makeInnings(overrides: Partial<InternationalInningsScorecard>): InternationalInningsScorecard {
  return {
    teamName: "England",
    batting: [],
    bowling: [],
    extras: "0",
    fallOfWickets: [],
    didNotBat: [],
    ...overrides,
  };
}

describe("getInningsTotalRuns", () => {
  it("adds the batters' runs and the extras", () => {
    const innings = makeInnings({
      batting: [makeBattingRow(8, "c Lawry b Thomson"), makeBattingRow(40, "b Lillee"), makeBattingRow(100, "not out")],
      extras: "10",
    });
    expect(getInningsTotalRuns(innings)).toBe(158);
  });

  it("treats a non-numeric or empty extras string as 0", () => {
    const batting = [makeBattingRow(8, "not out")];
    expect(getInningsTotalRuns(makeInnings({ batting, extras: "" }))).toBe(8);
    expect(getInningsTotalRuns(makeInnings({ batting, extras: "n/a" }))).toBe(8);
  });

  it("is 0 for an innings with no batting rows and no extras", () => {
    expect(getInningsTotalRuns(makeInnings({ extras: "" }))).toBe(0);
  });
});

describe("getInningsWickets", () => {
  it("uses the number of fall of wickets entries", () => {
    const innings = makeInnings({
      batting: [makeBattingRow(8, "b X"), makeBattingRow(9, "not out"), makeBattingRow(1, "not out")],
      fallOfWickets: ["1-21 (Geoff Boycott)", "2-40 (Someone)", "3-50 (Other)"],
    });
    expect(getInningsWickets(innings)).toBe(3);
  });

  it("falls back to batters who are not 'not out' when there are no fall of wickets", () => {
    const innings = makeInnings({
      batting: [
        makeBattingRow(8, "c Lawry b Thomson"),
        makeBattingRow(9, "b Lillee"),
        makeBattingRow(20, "not out"),
        makeBattingRow(30, "not out"),
      ],
      fallOfWickets: [],
    });
    expect(getInningsWickets(innings)).toBe(2);
  });

  it("is 0 when everyone is not out and there are no fall of wickets", () => {
    const innings = makeInnings({ batting: [makeBattingRow(8, "not out")] });
    expect(getInningsWickets(innings)).toBe(0);
  });
});

describe("formatDecimal", () => {
  it("shows 2 decimals", () => {
    expect(formatDecimal(21.62162162162162)).toBe("21.62");
    expect(formatDecimal(2.869565217391304)).toBe("2.87");
    expect(formatDecimal(5)).toBe("5.00");
    expect(formatDecimal(0)).toBe("0.00");
  });
});

describe("missing numbers", () => {
  it("formatCount and formatDecimal show - for null", () => {
    expect(formatCount(null)).toBe("-");
    expect(formatCount(0)).toBe("0");
    expect(formatDecimal(null)).toBe("-");
    expect(formatDecimal(21.62162162162162)).toBe("21.62");
  });

  it("counts a missing batter's runs as 0 in the innings total", () => {
    const innings: InternationalInningsScorecard = {
      teamName: "England",
      batting: [
        { batterName: "A", dismissal: "not out", runs: null, balls: null, minutes: null, fours: null, sixes: null, strikeRate: null },
        { batterName: "B", dismissal: "b C", runs: 10, balls: 12, minutes: null, fours: null, sixes: null, strikeRate: 83.33 },
      ],
      bowling: [],
      extras: "5",
      fallOfWickets: [],
      didNotBat: [],
    };
    expect(getInningsTotalRuns(innings)).toBe(15);
    expect(getInningsWickets(innings)).toBe(1);
  });
});

describe("getInningsOvers", () => {
  it("adds the overs of the bowling rows, counted in balls", () => {
    const innings = makeInnings({ bowling: [makeBowlingRow(10), makeBowlingRow(7.4), makeBowlingRow(0)] });
    expect(getInningsOvers(innings)).toBe("17.4");
  });

  it("carries balls over into whole overs", () => {
    const innings = makeInnings({ bowling: [makeBowlingRow(0.3), makeBowlingRow(0.3)] });
    expect(getInningsOvers(innings)).toBe("1");
  });

  it("has no .0 for whole overs", () => {
    const innings = makeInnings({ bowling: [10, 10, 10, 10, 10].map(makeBowlingRow) });
    expect(getInningsOvers(innings)).toBe("50");
  });

  it("counts missing overs as 0", () => {
    const innings = makeInnings({ bowling: [makeBowlingRow(null), makeBowlingRow(8)] });
    expect(getInningsOvers(innings)).toBe("8");
  });

  it("is 0 when there are no bowling rows", () => {
    expect(getInningsOvers(makeInnings({}))).toBe("0");
  });
});
