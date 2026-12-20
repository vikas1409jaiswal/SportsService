import { screen } from "@testing-library/react";
import { getMatchesQueryOptions } from "./api/internationalMatchesApi";
import { createAppQueryClient } from "./queryClient";
import { ODI_FORMAT, T20I_FORMAT } from "./cricketFormats";
import { InternationalRecordsPage } from "./InternationalRecordsPage";
import { renderWithQueryClient } from "./renderWithQueryClient";

function makeApiMatch(index: number, team1: string, team2: string, matchDate: string, result: string) {
  return {
    matchUuid: `uuid-${index}`,
    matchDate,
    matchTitle: `${team1} vs ${team2}`,
    venue: "Venue",
    result,
    team1: { team: { name: team1 } },
    team2: { team: { name: team2 } },
  };
}

function stubFetchOk(body: unknown) {
  const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("InternationalRecordsPage", () => {
  it("shows Loading... first, then the Team Summary table with a row per team", async () => {
    stubFetchOk([
      makeApiMatch(1, "India", "Canada", "May 26 1995", "India won by 5 wickets"),
      makeApiMatch(2, "Canada", "India", "Jun 1 2003", "Match tied (Canada won the Super Over)"),
    ]);
    renderWithQueryClient(<InternationalRecordsPage format={ODI_FORMAT} />);
    expect(screen.getByRole("heading", { level: 1, name: "Cricket Records" })).toBeInTheDocument();
    expect(screen.getByText("Loading...")).toBeInTheDocument();

    expect(await screen.findByRole("heading", { level: 2, name: "Team Summary" })).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3);
    const canadaCells = Array.from(rows[1]!.querySelectorAll("td")).map((cell) => cell.textContent);
    expect(canadaCells).toEqual(["Canada", "1995-2003", "2", "0", "1", "1", "1", "0", "0", "1.000", "50.00"]);
  });

  it("shows an error message when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("no", { status: 500 })));
    renderWithQueryClient(<InternationalRecordsPage format={ODI_FORMAT} />);
    expect(await screen.findByText("Error loading team summary.")).toBeInTheDocument();
  });
});

describe("InternationalRecordsPage for T20I", () => {
  it("shows the T20 International Records title and a Team Summary built from T20I data", async () => {
    const fetchMock = stubFetchOk([
      makeApiMatch(1, "India", "Canada", "May 26 2010", "India won by 5 wickets"),
      makeApiMatch(2, "Canada", "India", "Jun 1 2012", "Match tied (Canada won the one-over eliminator)"),
    ]);
    renderWithQueryClient(<InternationalRecordsPage format={T20I_FORMAT} />);
    expect(screen.getByRole("heading", { level: 1, name: "T20 International Records" })).toBeInTheDocument();
    expect(screen.getByText("Loading...")).toBeInTheDocument();

    expect(await screen.findByRole("heading", { level: 2, name: "Team Summary" })).toBeInTheDocument();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5001/CricketMatch/internationalMatches?format=0",
    );
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3);
    const readCells = (row: HTMLElement) => Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent);
    // Span, Mat, Won, Lost, Tied, Tie+W, Tie+L, NR, W/L, %W
    expect(readCells(rows[1]!)).toEqual(["Canada", "2010-2012", "2", "0", "1", "1", "1", "0", "0", "1.000", "50.00"]);
    expect(readCells(rows[2]!)).toEqual(["India", "2010-2012", "2", "1", "0", "1", "0", "1", "0", "1.000", "50.00"]);
  });

  it("shows an error message when the T20I request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("no", { status: 500 })));
    renderWithQueryClient(<InternationalRecordsPage format={T20I_FORMAT} />);
    expect(await screen.findByText("Error loading team summary.")).toBeInTheDocument();
  });

  it("makes no request when the T20I list is cached and fresh", async () => {
    const fetchMock = stubFetchOk([]);
    const queryClient = createAppQueryClient();
    queryClient.setQueryData(getMatchesQueryOptions(T20I_FORMAT).queryKey, []);
    renderWithQueryClient(<InternationalRecordsPage format={T20I_FORMAT} />, queryClient);
    expect(await screen.findByRole("heading", { level: 2, name: "Team Summary" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
