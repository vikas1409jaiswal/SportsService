import { fireEvent, render, screen, within } from "@testing-library/react";
import { OdiMatchesPage } from "./OdiMatchesPage";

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

describe("OdiMatchesPage", () => {
  it("shows Loading... before the data arrives", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<OdiMatchesPage />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows the app name and an h1 title in the header", async () => {
    stubFetchOk(makeApiOdiMatches(3));
    render(<OdiMatchesPage />);
    await screen.findByRole("table");
    expect(screen.getByRole("heading", { level: 1, name: "ODI International Matches" })).toBeInTheDocument();
    expect(screen.getByText("Cricket Service")).toBeInTheDocument();
    const header = screen.getByRole("heading", { level: 1 }).parentElement as HTMLElement;
    expect(within(header).getByText("Cricket Service")).toBeInTheDocument();
  });

  it("loads from the ODI endpoint on open", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(1));
    render(<OdiMatchesPage />);
    await screen.findByRole("table");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5001/CricketMatch/internationalMatches?format=2",
    );
  });

  it("shows header, columns, first row, 12 rows, count and Page 1 of 84 for 1000 matches", async () => {
    stubFetchOk(makeApiOdiMatches(1000));
    render(<OdiMatchesPage />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "ODI International Matches" }),
    ).toBeInTheDocument();
    await screen.findByRole("table");
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "Date",
      "Match",
      "Venue",
      "Result",
      "Scorecard",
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
    render(<OdiMatchesPage />);
    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
  });

  it("shows Error loading matches. on a non-200 status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("boom", { status: 500 })));
    render(<OdiMatchesPage />);
    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
  });

  it("shows No data found. for an empty array", async () => {
    stubFetchOk([]);
    render(<OdiMatchesPage />);
    expect(await screen.findByText("No data found.")).toBeInTheDocument();
  });

  it("shows No data found. for a non-array response", async () => {
    stubFetchOk({ unexpected: true });
    render(<OdiMatchesPage />);
    expect(await screen.findByText("No data found.")).toBeInTheDocument();
  });

  it("shows Error loading matches. when an item is malformed", async () => {
    stubFetchOk([{ matchUuid: "1", matchDate: "Jan 05 1971" }]);
    render(<OdiMatchesPage />);
    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
  });

  describe("scorecard dialog", () => {
    async function renderLoadedPage(matchCount = 30) {
      stubFetchOk(makeApiOdiMatches(matchCount));
      render(<OdiMatchesPage />);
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
      render(<OdiMatchesPage />);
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
      render(<OdiMatchesPage />);
      await screen.findByRole("table");

      fireEvent.click(getScorecardButtons()[2] as HTMLElement);
      const dialog = screen.getByRole("dialog", { name: "Team 2 vs Other 2" });
      expect(within(dialog).getAllByText("Scorecard not available")).toHaveLength(1);
      expect(within(dialog).getByText("Other 2 innings")).toBeInTheDocument();
    });
  });
});
