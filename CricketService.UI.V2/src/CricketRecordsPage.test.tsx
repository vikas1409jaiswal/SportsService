import { screen } from "@testing-library/react";
import { CricketRecordsPage } from "./CricketRecordsPage";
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

describe("CricketRecordsPage", () => {
  it("shows Loading... first, then the Team Summary table with a row per team", async () => {
    stubFetchOk([
      makeApiMatch(1, "India", "Canada", "May 26 1995", "India won by 5 wickets"),
      makeApiMatch(2, "Canada", "India", "Jun 1 2003", "Match tied (Canada won the Super Over)"),
    ]);
    renderWithQueryClient(<CricketRecordsPage />);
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
    renderWithQueryClient(<CricketRecordsPage />);
    expect(await screen.findByText("Error loading team summary.")).toBeInTheDocument();
  });
});
