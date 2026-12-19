import { fetchOdiMatches } from "./odiMatchesApi";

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

describe("fetchOdiMatches", () => {
  it("requests the ODI internationalMatches endpoint", async () => {
    const fetchMock = mockFetchResponse([firstApiMatch]);
    await fetchOdiMatches();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5001/CricketMatch/internationalMatches?format=2",
    );
  });

  it("returns the matches in API order", async () => {
    const secondApiMatch = { ...firstApiMatch, matchUuid: "2", matchTitle: "A vs B" };
    mockFetchResponse([firstApiMatch, secondApiMatch]);
    const result = await fetchOdiMatches();
    expect(result.map((m) => m.matchUuid)).toEqual([firstApiMatch.matchUuid, "2"]);
    expect(result[0]).toMatchObject({
      matchDate: "Jan 05 1971",
      matchTitle: "England vs Australia",
      venue: "Melbourne Cricket Ground",
    });
  });

  it("returns an empty array for an empty array", async () => {
    mockFetchResponse([]);
    await expect(fetchOdiMatches()).resolves.toEqual([]);
  });

  it("returns an empty array for a non-array body", async () => {
    mockFetchResponse({ message: "hi" });
    await expect(fetchOdiMatches()).resolves.toEqual([]);
  });

  it("rejects on a non-200 status", async () => {
    mockFetchResponse([firstApiMatch], 500);
    await expect(fetchOdiMatches()).rejects.toThrow();
  });

  it("rejects when fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network")));
    await expect(fetchOdiMatches()).rejects.toThrow();
  });

  it("rejects when an item is missing a field or has a non-string field", async () => {
    const { venue: _venue, ...noVenue } = firstApiMatch;
    mockFetchResponse([firstApiMatch, noVenue]);
    await expect(fetchOdiMatches()).rejects.toThrow();

    mockFetchResponse([{ ...firstApiMatch, matchDate: 19710105 }]);
    await expect(fetchOdiMatches()).rejects.toThrow();
  });
});
