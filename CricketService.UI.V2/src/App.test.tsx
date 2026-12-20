import { act, fireEvent, screen } from "@testing-library/react";
import { App } from "./App";
import { renderWithQueryClient } from "./renderWithQueryClient";

function makeApiOdiMatches(matchCount: number) {
  return Array.from({ length: matchCount }, (_, index) => {
    const makeTeam = (name: string) => ({
      team: { name, href: "/teams/x" },
      extras: "1",
      battingScoreCard: [
        {
          playerName: { name: "Batter", href: "/players/x" },
          outStatus: "not out",
          runsScored: 1,
          ballsFaced: 1,
          minutes: 1,
          fours: 0,
          sixes: 0,
          strikeRate: 100,
        },
      ],
      bowlingScoreCard: [],
      fallOfWickets: [],
      didNotBat: [],
    });
    return {
      matchUuid: `uuid-${index}`,
      matchDate: `Date ${index}`,
      matchTitle: `Team ${index} vs Other ${index}`,
      venue: `Venue ${index}`,
      result: `Result ${index}`,
      series: "Series",
      matchNumber: `ODI no. ${index + 1}`,
      matchType: "day",
      season: "1970/71",
      tossDecision: "Toss",
      playerOfTheMatch: { playerName: "Player", href: "/players/p" },
      umpires: ["Umpire"],
      team1: makeTeam(`Team ${index}`),
      team2: makeTeam(`Other ${index}`),
    };
  });
}

function stubFetchOk(body: unknown) {
  const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function goToAddress(address: string) {
  act(() => {
    window.location.hash = address;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

const getSidebarLink = (name: string) => screen.getByRole("link", { name });

beforeEach(() => {
  window.location.hash = "";
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("shows the ODI page with the header and sets #/matches/odi when there is no hash", async () => {
    stubFetchOk(makeApiOdiMatches(3));
    renderWithQueryClient(<App />);
    expect(screen.getByRole("banner")).toHaveTextContent("Cricket Service");
    expect(await screen.findByRole("heading", { level: 1, name: "ODI International Matches" })).toBeInTheDocument();
    await screen.findByRole("table");
    expect(window.location.hash).toBe("#/matches/odi");
    expect(getSidebarLink("One Day International")).toHaveAttribute("aria-current", "page");
  });

  it("replaces an unknown hash with #/matches/odi and shows the ODI page", async () => {
    stubFetchOk(makeApiOdiMatches(3));
    window.location.hash = "#/does-not-exist";
    renderWithQueryClient(<App />);
    await screen.findByRole("table");
    expect(window.location.hash).toBe("#/matches/odi");
    expect(screen.getByRole("heading", { level: 1, name: "ODI International Matches" })).toBeVisible();
  });

  it("shows the Records page when a link is clicked and the hash changes", async () => {
    stubFetchOk(makeApiOdiMatches(3));
    renderWithQueryClient(<App />);
    await screen.findByRole("table");
    goToAddress("#/records");
    expect(screen.getByRole("heading", { level: 1, name: "Cricket Records" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "Team Summary" })).toBeVisible();
    expect(getSidebarLink("One Day International Records")).toHaveAttribute("aria-current", "page");
    expect(getSidebarLink("One Day International")).not.toHaveAttribute("aria-current");
  });

  it("requests the ODI matches once across a tab round trip and keeps the list page", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(40));
    renderWithQueryClient(<App />);
    await screen.findByRole("table");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 3 of 4")).toBeInTheDocument();

    goToAddress("#/records");
    expect(screen.getByRole("heading", { level: 1, name: "ODI International Matches", hidden: true })).not.toBeVisible();
    goToAddress("#/matches/odi");

    expect(screen.getByRole("heading", { level: 1, name: "ODI International Matches" })).toBeVisible();
    expect(screen.getByText("Page 3 of 4")).toBeVisible();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps loading while away and shows the result on return", async () => {
    let resolveResponse: (response: Response) => void = () => {};
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => (resolveResponse = resolve)));
    vi.stubGlobal("fetch", fetchMock);
    renderWithQueryClient(<App />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();

    goToAddress("#/records");
    await act(async () => {
      resolveResponse(new Response(JSON.stringify(makeApiOdiMatches(3)), { status: 200 }));
    });
    goToAddress("#/matches/odi");

    expect(await screen.findByRole("table")).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("loads the ODI matches once when opened on #/records, without mounting the ODI page", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(3));
    window.location.hash = "#/records";
    renderWithQueryClient(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "Cricket Records" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "ODI International Matches" })).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", { level: 2, name: "Team Summary" })).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("requests the matches the first time the ODI tab is opened after starting on #/records", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(3));
    window.location.hash = "#/records";
    renderWithQueryClient(<App />);
    goToAddress("#/matches/odi");
    await screen.findByRole("table");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("follows the browser back and forward hash changes", async () => {
    stubFetchOk(makeApiOdiMatches(3));
    renderWithQueryClient(<App />);
    await screen.findByRole("table");
    goToAddress("#/records");
    expect(screen.getByRole("heading", { level: 1, name: "Cricket Records" })).toBeVisible();
    goToAddress("#/matches/odi");
    expect(screen.getByRole("heading", { level: 1, name: "ODI International Matches" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 1, name: "Cricket Records", hidden: true })).not.toBeVisible();
  });
});

describe("App with T20I", () => {
  it("shows all four sidebar links", async () => {
    stubFetchOk(makeApiOdiMatches(1));
    renderWithQueryClient(<App />);
    await screen.findByRole("table");
    for (const name of [
      "One Day International",
      "T20 International",
      "One Day International Records",
      "T20 International Records",
    ]) {
      expect(getSidebarLink(name)).toBeInTheDocument();
    }
  });

  it("mounts the T20I matches page on #/matches/t20i and requests format=0 only", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(3));
    window.location.hash = "#/matches/t20i";
    renderWithQueryClient(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "T20 International Matches" })).toBeVisible();
    await screen.findByRole("table");
    expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent("T20I No.");
    expect(getSidebarLink("T20 International")).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("heading", { name: "ODI International Matches" })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("format=0");
  });

  it("mounts the T20I records page on #/records/t20i", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(3));
    window.location.hash = "#/records/t20i";
    renderWithQueryClient(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "T20 International Records" })).toBeVisible();
    expect(await screen.findByRole("heading", { level: 2, name: "Team Summary" })).toBeVisible();
    expect(getSidebarLink("T20 International Records")).toHaveAttribute("aria-current", "page");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("format=0");
  });

  it("caches ODI and T20I separately: each format is requested once with its own id", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(3));
    renderWithQueryClient(<App />);
    await screen.findByRole("table");
    goToAddress("#/matches/t20i");
    await screen.findByRole("heading", { level: 1, name: "T20 International Matches" });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    goToAddress("#/matches/odi");
    goToAddress("#/records/t20i");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    const urls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(urls).toHaveLength(2);
    expect(urls.some((url) => url.endsWith("format=2"))).toBe(true);
    expect(urls.some((url) => url.endsWith("format=0"))).toBe(true);
  });
});
