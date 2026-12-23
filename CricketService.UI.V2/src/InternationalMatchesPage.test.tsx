import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { ODI_FORMAT, T20I_FORMAT } from "./cricketFormats";
import { getMatchesQueryOptions } from "./api/internationalMatchesApi";
import { createAppQueryClient } from "./queryClient";
import { InternationalMatchesPage } from "./InternationalMatchesPage";
import { renderWithQueryClient } from "./renderWithQueryClient";

function makeApiBattingRow(playerName: string, outStatus: string, runsScored: number | string) {
  return {
    playerName: { name: playerName, href: "/players/x" },
    outStatus,
    runsScored,
    ballsFaced: 37,
    minutes: 34,
    fours: 0,
    sixes: 0,
    strikeRate: 21.62162162162162,
  };
}

function makeApiBowlingRow(playerName: string) {
  return {
    playerName: { name: playerName, href: "/players/x" },
    oversBowled: 7.4,
    maidens: 0,
    runsConceded: 22,
    wickets: 2,
    wideBall: 0,
    noBall: 0,
    economy: 2.869565217391304,
  };
}

function makeApiTeam(name: string, batting: unknown[], bowling: unknown[]) {
  return {
    team: { name, href: "/teams/x" },
    extras: "10",
    battingScoreCard: batting,
    bowlingScoreCard: bowling,
    fallOfWickets: batting.length > 0 ? ["1-21 (Geoff Boycott)"] : [],
    didNotBat: [],
  };
}

function makeApiOdiMatches(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    matchUuid: `uuid-${i}`,
    matchDate: i === 0 ? "Jan 05 1971" : `Date ${i}`,
    matchTitle: i === 0 ? "England vs Australia" : `Team ${i} vs Other ${i}`,
    venue: i === 0 ? "Melbourne Cricket Ground" : `Venue ${i}`,
    result: i === 0 ? "Australia won by 5 wickets (with 42 balls remaining)" : `Result ${i}`,
    series: "England [Marylebone Cricket Club] tour of Australia",
    matchNumber: `ODI no. ${i + 1}`,
    matchType: "day (40-over match)",
    season: "1970/71",
    tossDecision: "Australia, elected to field first",
    playerOfTheMatch: { playerName: "John Edrich", href: "/players/john-edrich" },
    umpires: ["Lou Rowan", "Tom Brooks"],
    team1: makeApiTeam(
      i === 0 ? "England" : `Team ${i}`,
      [makeApiBattingRow("Geoff Boycott", "c Lawry b Thomson", 8)],
      [makeApiBowlingRow("Graham McKenzie")],
    ),
    team2: makeApiTeam(
      i === 0 ? "Australia" : `Other ${i}`,
      [makeApiBattingRow("Ian Chappell", "not out", 50)],
      [makeApiBowlingRow("John Snow")],
    ),
  }));
}

function stubFetchOk(body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const getScorecardButtons = () => screen.getAllByRole("button", { name: "Scorecard" });

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.style.overflow = "";
});

describe("InternationalMatchesPage", () => {
  it("shows Loading... before the data arrives", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows the h1 title and no app header (the header lives in AppShell)", async () => {
    stubFetchOk(makeApiOdiMatches(3));
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    await screen.findByRole("table");
    expect(screen.getByRole("heading", { level: 1, name: "ODI International Matches" })).toBeInTheDocument();
    expect(screen.queryByText("Cricket Service")).not.toBeInTheDocument();
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
  });

  it("loads from the ODI endpoint on open", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(1));
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    await screen.findByRole("table");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5001/CricketMatch/internationalMatches?format=2",
    );
  });

  it("shows header, columns, first row, 12 rows, count and Page 1 of 84 for 1000 matches", async () => {
    stubFetchOk(makeApiOdiMatches(1000));
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "ODI International Matches" }),
    ).toBeInTheDocument();
    await screen.findByRole("table");
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "ODI No.",
      "Date",
      "Match",
      "Venue",
      "Result",
      "Scorecard",
      "PDF",
    ]);
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(13);
    expect(rows[1]).toHaveTextContent("Jan 05 1971");
    expect(rows[1]).toHaveTextContent("England vs Australia");
    expect(rows[1]).toHaveTextContent("Melbourne Cricket Ground");
    expect(screen.getByText("Page 1 of 84")).toBeInTheDocument();
    expect(screen.getByText("1000 matches")).toBeInTheDocument();
    expect(getScorecardButtons()).toHaveLength(12);
  });

  it("shows Error loading matches. when fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
  });

  it("shows Error loading matches. on a non-200 status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("boom", { status: 500 })));
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
  });

  it("shows No data found. for an empty array", async () => {
    stubFetchOk([]);
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    expect(await screen.findByText("No data found.")).toBeInTheDocument();
  });

  it("shows No data found. for a non-array response", async () => {
    stubFetchOk({ unexpected: true });
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    expect(await screen.findByText("No data found.")).toBeInTheDocument();
  });

  it("shows Error loading matches. when an item is malformed", async () => {
    stubFetchOk([{ matchUuid: "1", matchDate: "Jan 05 1971" }]);
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
  });

  describe("scorecard dialog", () => {
    async function renderLoadedPage(matchCount = 30) {
      stubFetchOk(makeApiOdiMatches(matchCount));
      renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
      await screen.findByRole("table");
    }

    it("opens a dialog labelled by the match title when Scorecard is clicked", async () => {
      await renderLoadedPage();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      fireEvent.click(getScorecardButtons()[0] as HTMLElement);
      const dialog = screen.getByRole("dialog", { name: "England vs Australia" });
      expect(dialog).toHaveTextContent("Melbourne Cricket Ground");
      expect(within(dialog).getByText("England innings")).toBeInTheDocument();
      expect(within(dialog).getByText("Australia innings")).toBeInTheDocument();
    });

    it("opens the scorecard of the clicked row, not another one", async () => {
      await renderLoadedPage();
      fireEvent.click(getScorecardButtons()[2] as HTMLElement);
      expect(screen.getByRole("dialog", { name: "Team 2 vs Other 2" })).toBeInTheDocument();
    });

    it("closes with the Close button and returns focus to the clicked button", async () => {
      await renderLoadedPage();
      const openerButton = getScorecardButtons()[1] as HTMLElement;
      fireEvent.click(openerButton);
      const dialog = screen.getByRole("dialog");
      expect(dialog.contains(document.activeElement)).toBe(true);
      fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(openerButton).toHaveFocus();
    });

    it("closes with Escape and returns focus to the clicked button", async () => {
      await renderLoadedPage();
      const openerButton = getScorecardButtons()[3] as HTMLElement;
      fireEvent.click(openerButton);
      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(openerButton).toHaveFocus();
    });

    it("closes when the backdrop is clicked", async () => {
      await renderLoadedPage();
      const openerButton = getScorecardButtons()[0] as HTMLElement;
      fireEvent.click(openerButton);
      fireEvent.click(screen.getByRole("dialog").parentElement as HTMLElement);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(openerButton).toHaveFocus();
    });

    it("keeps the list on its page after opening and closing", async () => {
      await renderLoadedPage();
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();

      fireEvent.click(getScorecardButtons()[0] as HTMLElement);
      expect(screen.getByRole("dialog", { name: "Team 12 vs Other 12" })).toBeInTheDocument();
      expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
      expect(screen.getByText("Date 12")).toBeInTheDocument();
    });

    it("locks body scroll while open and restores it after closing", async () => {
      await renderLoadedPage();
      fireEvent.click(getScorecardButtons()[0] as HTMLElement);
      expect(document.body.style.overflow).toBe("hidden");
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(document.body.style.overflow).not.toBe("hidden");
    });

    it("shows 'Scorecard not available for this match.' for malformed data and keeps the list working", async () => {
      const apiMatches = makeApiOdiMatches(30);
      const malformedMatch = apiMatches[1];
      if (!malformedMatch) throw new Error("fixture missing");
      malformedMatch.team1 = makeApiTeam(
        "Team 1",
        [makeApiBattingRow("Geoff Boycott", "c Lawry b Thomson", "8")],
        [makeApiBowlingRow("Graham McKenzie")],
      );
      stubFetchOk(apiMatches);
      renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
      await screen.findByRole("table");

      expect(screen.getAllByRole("row")).toHaveLength(13);
      expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();

      fireEvent.click(getScorecardButtons()[1] as HTMLElement);
      const dialog = screen.getByRole("dialog", { name: "Team 1 vs Other 1" });
      expect(within(dialog).getByText("Scorecard not available for this match.")).toBeInTheDocument();

      fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
      fireEvent.click(getScorecardButtons()[0] as HTMLElement);
      expect(screen.getByRole("dialog", { name: "England vs Australia" })).toHaveTextContent("England innings");
    });

    it("shows 'Scorecard not available' for an empty innings and does not crash", async () => {
      const apiMatches = makeApiOdiMatches(5);
      const emptyMatch = apiMatches[2];
      if (!emptyMatch) throw new Error("fixture missing");
      emptyMatch.team1 = makeApiTeam("Team 2", [], []);
      stubFetchOk(apiMatches);
      renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
      await screen.findByRole("table");

      fireEvent.click(getScorecardButtons()[2] as HTMLElement);
      const dialog = screen.getByRole("dialog", { name: "Team 2 vs Other 2" });
      expect(within(dialog).getAllByText("Scorecard not available")).toHaveLength(1);
      expect(within(dialog).getByText("Other 2 innings")).toBeInTheDocument();
    });
  });
});

describe("InternationalMatchesPage cache", () => {
  function makeCachedOdiMatches() {
    return [
      {
        matchUuid: "cached-1",
        matchDate: "Cached Date",
        matchTitle: "Cached Team vs Cached Rival",
        venue: "Cached Venue",
        result: "Cached Result",
        rawMatch: {},
      },
    ];
  }

  function makeSeededQueryClient() {
    const queryClient = createAppQueryClient();
    queryClient.setQueryData(getMatchesQueryOptions(ODI_FORMAT).queryKey, makeCachedOdiMatches());
    return queryClient;
  }

  it("shows cached matches without calling the API", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(3));
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />, makeSeededQueryClient());

    expect(await screen.findByText("Cached Team vs Cached Rival")).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the Updated text and a Refresh button when the matches are loaded", async () => {
    stubFetchOk(makeApiOdiMatches(3));
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    await screen.findByRole("table");
    expect(screen.getByText(/^Updated /)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
  });

  it("calls the API again on Refresh, shows Loading... meanwhile, then the new matches", async () => {
    let resolveRefresh: (response: Response) => void = () => {};
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify(makeApiOdiMatches(3)), { status: 200 })))
      .mockImplementationOnce(() => new Promise<Response>((resolve) => (resolveRefresh = resolve)));
    vi.stubGlobal("fetch", fetchMock);
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    await screen.findByRole("table");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByText("Loading...")).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    const refreshedMatches = makeApiOdiMatches(1);
    const refreshedMatch = refreshedMatches[0];
    if (!refreshedMatch) throw new Error("fixture missing");
    refreshedMatch.matchTitle = "Refreshed Team vs Refreshed Rival";
    await act(async () => {
      resolveRefresh(new Response(JSON.stringify(refreshedMatches), { status: 200 }));
    });

    expect(await screen.findByText("Refreshed Team vs Refreshed Rival")).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    expect(screen.getByText(/^Updated /)).toBeInTheDocument();
  });

  it("shows Error loading matches. and a Refresh button after a failed refresh, hiding the old list", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify(makeApiOdiMatches(3)), { status: 200 })))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);
    await screen.findByRole("table");

    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));

    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText(/^Updated /)).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry a failed first load", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />);

    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("InternationalMatchesPage for T20I", () => {
  function makeApiT20iMatches(matchCount: number) {
    return makeApiOdiMatches(matchCount).map((match, index) => ({ ...match, matchNumber: `T20I no. ${index + 1}` }));
  }

  it("shows the T20 International Matches title and the T20I No. column", async () => {
    stubFetchOk(makeApiT20iMatches(3));
    renderWithQueryClient(<InternationalMatchesPage format={T20I_FORMAT} />);
    await screen.findByRole("table");
    expect(screen.getByRole("heading", { level: 1, name: "T20 International Matches" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "T20I No.",
      "Date",
      "Match",
      "Venue",
      "Result",
      "Scorecard",
      "PDF",
    ]);
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("T20I no. 1");
  });

  it("loads from the T20I endpoint (format=0) only", async () => {
    const fetchMock = stubFetchOk(makeApiT20iMatches(1));
    renderWithQueryClient(<InternationalMatchesPage format={T20I_FORMAT} />);
    await screen.findByRole("table");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5001/CricketMatch/internationalMatches?format=0",
    );
  });

  it("opens the scorecard and has a PDF button for a T20I match", async () => {
    stubFetchOk(makeApiT20iMatches(3));
    renderWithQueryClient(<InternationalMatchesPage format={T20I_FORMAT} />);
    await screen.findByRole("table");
    expect(screen.getAllByRole("button", { name: /^PDF / })).toHaveLength(3);
    fireEvent.click(getScorecardButtons()[0]!);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("does not use cached ODI matches and requests T20I", async () => {
    const queryClient = createAppQueryClient();
    queryClient.setQueryData(getMatchesQueryOptions(ODI_FORMAT).queryKey, [
      { matchUuid: "odi-1", matchDate: "D", matchTitle: "Cached ODI A vs Cached ODI B", venue: "V", result: "R", rawMatch: {} },
    ]);
    const fetchMock = stubFetchOk(makeApiT20iMatches(2));
    renderWithQueryClient(<InternationalMatchesPage format={T20I_FORMAT} />, queryClient);
    await screen.findByRole("table");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("cell", { name: "Cached ODI A vs Cached ODI B" })).not.toBeInTheDocument();
  });

  it("does not request T20I when the ODI list is fresh in the cache, and vice versa", async () => {
    const queryClient = createAppQueryClient();
    queryClient.setQueryData(getMatchesQueryOptions(ODI_FORMAT).queryKey, [
      { matchUuid: "odi-1", matchDate: "D", matchTitle: "Cached ODI A vs Cached ODI B", venue: "V", result: "R", rawMatch: {} },
    ]);
    queryClient.setQueryData(getMatchesQueryOptions(T20I_FORMAT).queryKey, [
      { matchUuid: "t-1", matchDate: "D", matchTitle: "Cached T20I Match", venue: "V", result: "R", rawMatch: {} },
    ]);
    const fetchMock = stubFetchOk([]);
    renderWithQueryClient(<InternationalMatchesPage format={ODI_FORMAT} />, queryClient);
    expect(await screen.findByRole("cell", { name: "Cached ODI A vs Cached ODI B" })).toBeInTheDocument();
    expect(screen.queryByText("Cached T20I Match")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
