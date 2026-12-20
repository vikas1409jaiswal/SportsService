import { ODI_FORMAT, T20I_FORMAT } from "../cricketFormats";
import {
  fetchInternationalMatches,
  getMatchesQueryOptions,
  readMatchScorecard,
  type InternationalMatch,
} from "./internationalMatchesApi";

const firstApiMatch = {
  matchUuid: "090df16a-e4b0-4e1d-a6d4-7ff16db560e1",
  matchDate: "Jan 05 1971",
  matchTitle: "England vs Australia",
  venue: "Melbourne Cricket Ground",
  result: "Australia won by 5 wickets (with 42 balls remaining)",
  team1: { name: "England" },
};

function mockFetchResponse(body: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchInternationalMatches", () => {
  it("requests the ODI internationalMatches endpoint", async () => {
    const fetchMock = mockFetchResponse([firstApiMatch]);
    await fetchInternationalMatches(ODI_FORMAT);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5001/CricketMatch/internationalMatches?format=2",
    );
  });

  it("returns the matches in API order", async () => {
    const secondApiMatch = { ...firstApiMatch, matchUuid: "2", matchTitle: "A vs B" };
    mockFetchResponse([firstApiMatch, secondApiMatch]);
    const result = await fetchInternationalMatches(ODI_FORMAT);
    expect(result.map((match) => match.matchUuid)).toEqual([firstApiMatch.matchUuid, "2"]);
    expect(result[0]).toMatchObject({
      matchDate: "Jan 05 1971",
      matchTitle: "England vs Australia",
      venue: "Melbourne Cricket Ground",
    });
  });

  it("returns an empty array for an empty array", async () => {
    mockFetchResponse([]);
    await expect(fetchInternationalMatches(ODI_FORMAT)).resolves.toEqual([]);
  });

  it("returns an empty array for a non-array body", async () => {
    mockFetchResponse({ message: "hi" });
    await expect(fetchInternationalMatches(ODI_FORMAT)).resolves.toEqual([]);
  });

  it("rejects on a non-200 status", async () => {
    mockFetchResponse([firstApiMatch], 500);
    await expect(fetchInternationalMatches(ODI_FORMAT)).rejects.toThrow();
  });

  it("rejects when fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network")));
    await expect(fetchInternationalMatches(ODI_FORMAT)).rejects.toThrow();
  });

  it("rejects when an item is missing a field or has a non-string field", async () => {
    const { venue: _venue, ...noVenue } = firstApiMatch;
    mockFetchResponse([firstApiMatch, noVenue]);
    await expect(fetchInternationalMatches(ODI_FORMAT)).rejects.toThrow();

    mockFetchResponse([{ ...firstApiMatch, matchDate: 19710105 }]);
    await expect(fetchInternationalMatches(ODI_FORMAT)).rejects.toThrow();
  });

  it("keeps the whole API item as rawMatch", async () => {
    mockFetchResponse([firstApiMatch]);
    const result = await fetchInternationalMatches(ODI_FORMAT);
    expect(result[0]?.rawMatch).toEqual(firstApiMatch);
  });

  it("does not fail the list because of malformed scorecard fields", async () => {
    mockFetchResponse([{ ...firstApiMatch, team1: { battingScoreCard: [{ runsScored: "8" }] }, team2: 5 }]);
    await expect(fetchInternationalMatches(ODI_FORMAT)).resolves.toHaveLength(1);
  });
});

describe("T20I support", () => {
  it("requests the T20I endpoint with format=0", async () => {
    const fetchMock = mockFetchResponse([firstApiMatch]);
    await fetchInternationalMatches(T20I_FORMAT);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5001/CricketMatch/internationalMatches?format=0",
    );
  });

  it("uses a separate query key per format", () => {
    const odiKey = getMatchesQueryOptions(ODI_FORMAT).queryKey;
    const t20iKey = getMatchesQueryOptions(T20I_FORMAT).queryKey;
    expect(odiKey).toEqual(["internationalMatches", "http://localhost:5001", 2]);
    expect(t20iKey).toEqual(["internationalMatches", "http://localhost:5001", 0]);
    expect(odiKey).not.toEqual(t20iKey);
  });

  it("reads the T20I match number", async () => {
    mockFetchResponse([{ ...firstApiMatch, matchNumber: "T20I no. 1" }]);
    const result = await fetchInternationalMatches(T20I_FORMAT);
    expect(result[0]?.matchNumber).toBe("T20I no. 1");
  });
});

function makeApiBattingRow(overrides: Record<string, unknown> = {}) {
  return {
    playerName: { name: "Geoff Boycott", href: "/players/geoff-boycott" },
    outStatus: "c Lawry b Thomson",
    runsScored: 8,
    ballsFaced: 37,
    minutes: 34,
    fours: 0,
    sixes: 0,
    strikeRate: 21.62162162162162,
    ...overrides,
  };
}

function makeApiBowlingRow(overrides: Record<string, unknown> = {}) {
  return {
    playerName: { name: "Graham McKenzie", href: "/players/graham-mckenzie" },
    oversBowled: 7.4,
    maidens: 0,
    runsConceded: 22,
    wickets: 2,
    wideBall: 0,
    noBall: 0,
    economy: 2.869565217391304,
    ...overrides,
  };
}

function makeApiTeam(name: string, overrides: Record<string, unknown> = {}) {
  return {
    team: { name, href: `/teams/${name}` },
    extras: "10",
    battingScoreCard: [makeApiBattingRow()],
    bowlingScoreCard: [makeApiBowlingRow()],
    fallOfWickets: ["1-21 (Geoff Boycott)"],
    didNotBat: [{ name: "Ashley Mallett", href: "/players/ashley-mallett" }],
    ...overrides,
  };
}

function makeInternationalMatch(rawOverrides: Record<string, unknown> = {}): InternationalMatch {
  const rawMatch = {
    ...firstApiMatch,
    series: "England [Marylebone Cricket Club] tour of Australia",
    matchNumber: "ODI no. 1",
    matchType: "day (40-over match)",
    season: "1970/71",
    tossDecision: "Australia, elected to field first",
    playerOfTheMatch: { playerName: "John Edrich", href: "/players/john-edrich" },
    umpires: ["Lou Rowan", "Tom Brooks"],
    team1: makeApiTeam("England"),
    team2: makeApiTeam("Australia"),
    ...rawOverrides,
  };
  return {
    matchUuid: firstApiMatch.matchUuid,
    matchDate: firstApiMatch.matchDate,
    matchTitle: firstApiMatch.matchTitle,
    venue: firstApiMatch.venue,
    result: firstApiMatch.result,
    rawMatch,
  };
}

describe("readMatchScorecard", () => {
  it("reads the match-level fields", () => {
    const scorecard = readMatchScorecard(makeInternationalMatch());
    expect(scorecard).toMatchObject({
      matchNumber: "ODI no. 1",
      series: "England [Marylebone Cricket Club] tour of Australia",
      season: "1970/71",
      tossDecision: "Australia, elected to field first",
      playerOfTheMatchName: "John Edrich",
      umpires: ["Lou Rowan", "Tom Brooks"],
    });
  });

  it("returns two innings, team1 first, with team names", () => {
    const scorecard = readMatchScorecard(makeInternationalMatch());
    expect(scorecard?.innings.map((innings) => innings.teamName)).toEqual(["England", "Australia"]);
  });

  it("reads the batting row of match 1", () => {
    const innings = readMatchScorecard(makeInternationalMatch())?.innings[0];
    expect(innings?.batting[0]).toEqual({
      batterName: "Geoff Boycott",
      dismissal: "c Lawry b Thomson",
      runs: 8,
      balls: 37,
      minutes: 34,
      fours: 0,
      sixes: 0,
      strikeRate: 21.62162162162162,
    });
  });

  it("reads the bowling row of match 1", () => {
    const innings = readMatchScorecard(makeInternationalMatch())?.innings[0];
    expect(innings?.bowling[0]).toEqual({
      bowlerName: "Graham McKenzie",
      overs: 7.4,
      maidens: 0,
      runs: 22,
      wickets: 2,
      wides: 0,
      noBalls: 0,
      economy: 2.869565217391304,
    });
  });

  it("reads extras, fall of wickets and did-not-bat names", () => {
    const innings = readMatchScorecard(makeInternationalMatch())?.innings[0];
    expect(innings?.extras).toBe("10");
    expect(innings?.fallOfWickets).toEqual(["1-21 (Geoff Boycott)"]);
    expect(innings?.didNotBat).toEqual(["Ashley Mallett"]);
  });

  it("keeps the API order of rows", () => {
    const batting = [
      makeApiBattingRow({ playerName: { name: "B" } }),
      makeApiBattingRow({ playerName: { name: "A" } }),
    ];
    const innings = readMatchScorecard(makeInternationalMatch({ team1: makeApiTeam("England", { battingScoreCard: batting }) }))
      ?.innings[0];
    expect(innings?.batting.map((row) => row.batterName)).toEqual(["B", "A"]);
  });

  it("returns an innings with empty rows for empty batting and bowling arrays", () => {
    const team1 = makeApiTeam("England", { battingScoreCard: [], bowlingScoreCard: [] });
    const innings = readMatchScorecard(makeInternationalMatch({ team1 }))?.innings[0];
    expect(innings?.batting).toEqual([]);
    expect(innings?.bowling).toEqual([]);
  });

  it("accepts an innings with no fallOfWickets or didNotBat", () => {
    const { fallOfWickets: _fall, didNotBat: _didNotBat, ...team1 } = makeApiTeam("England");
    const innings = readMatchScorecard(makeInternationalMatch({ team1 }))?.innings[0];
    expect(innings).toBeDefined();
    expect(innings?.fallOfWickets).toEqual([]);
    expect(innings?.didNotBat).toEqual([]);
  });

  it("returns empty text for missing optional match fields instead of failing", () => {
    const scorecard = readMatchScorecard(
      makeInternationalMatch({ tossDecision: undefined, playerOfTheMatch: undefined, umpires: undefined }),
    );
    expect(scorecard).not.toBeNull();
    expect(scorecard?.tossDecision).toBe("");
    expect(scorecard?.playerOfTheMatchName).toBe("");
    expect(scorecard?.umpires).toEqual([]);
  });

  it("returns null when a batting field has the wrong type", () => {
    const team1 = makeApiTeam("England", { battingScoreCard: [makeApiBattingRow({ runsScored: "8" })] });
    expect(readMatchScorecard(makeInternationalMatch({ team1 }))).toBeNull();
  });

  it("keeps a number the API leaves out as null instead of failing (older matches have no minutes, fours or sixes)", () => {
    const { minutes: _minutes, fours: _fours, sixes: _sixes, ...oldBattingRow } = makeApiBattingRow();
    const { oversBowled: _overs, ...oldBowlingRow } = makeApiBowlingRow();
    const team1 = makeApiTeam("England", { battingScoreCard: [oldBattingRow], bowlingScoreCard: [oldBowlingRow] });
    const scorecard = readMatchScorecard(makeInternationalMatch({ team1 }));
    expect(scorecard).not.toBeNull();
    expect(scorecard?.innings[0]?.batting[0]).toMatchObject({ minutes: null, fours: null, sixes: null });
    expect(scorecard?.innings[0]?.bowling[0]).toMatchObject({ overs: null });
  });

  it("returns null when a batting number holds something other than a number", () => {
    const team2 = makeApiTeam("Australia", { battingScoreCard: [makeApiBattingRow({ strikeRate: "21.62" })] });
    expect(readMatchScorecard(makeInternationalMatch({ team2 }))).toBeNull();
  });

  it("returns null when a bowling number holds something other than a number", () => {
    const team1 = makeApiTeam("England", { bowlingScoreCard: [makeApiBowlingRow({ economy: "2.87" })] });
    expect(readMatchScorecard(makeInternationalMatch({ team1 }))).toBeNull();
  });

  it("returns null when a row has no player name", () => {
    const team1 = makeApiTeam("England", { battingScoreCard: [makeApiBattingRow({ playerName: undefined })] });
    expect(readMatchScorecard(makeInternationalMatch({ team1 }))).toBeNull();
  });

  it("returns null when a team block is missing or not an object", () => {
    expect(readMatchScorecard(makeInternationalMatch({ team1: undefined }))).toBeNull();
    expect(readMatchScorecard(makeInternationalMatch({ team2: "England" }))).toBeNull();
  });

  it("returns null when rawMatch is not an object", () => {
    const match: InternationalMatch = { ...makeInternationalMatch(), rawMatch: "nope" };
    expect(readMatchScorecard(match)).toBeNull();
    expect(readMatchScorecard({ ...match, rawMatch: null })).toBeNull();
  });
});
