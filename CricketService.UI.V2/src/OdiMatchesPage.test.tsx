import { render, screen } from "@testing-library/react";
import { OdiMatchesPage } from "./OdiMatchesPage";

function makeApiOdiMatches(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    matchUuid: `uuid-${i}`,
    matchDate: i === 0 ? "Jan 05 1971" : `Date ${i}`,
    matchTitle: i === 0 ? "England vs Australia" : `Team ${i} vs Other ${i}`,
    venue: i === 0 ? "Melbourne Cricket Ground" : `Venue ${i}`,
    result: `Result ${i}`,
    team1: { name: "ignored" },
    scorecards: [{ runs: 1 }],
  }));
}

function stubFetchOk(body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("OdiMatchesPage", () => {
  it("shows Loading... before the data arrives", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<OdiMatchesPage />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("loads from the ODI endpoint on open", async () => {
    const fetchMock = stubFetchOk(makeApiOdiMatches(1));
    render(<OdiMatchesPage />);
    await screen.findByText("ODI International Matches");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5001/CricketMatch/internationalMatches?format=2",
    );
  });

  it("shows heading, columns, first row, 12 rows and Page 1 of 84 for 1000 matches", async () => {
    stubFetchOk(makeApiOdiMatches(1000));
    render(<OdiMatchesPage />);
    expect(
      await screen.findByRole("heading", { name: "ODI International Matches" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "Date",
      "Match",
      "Venue",
      "Result",
    ]);
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(13);
    expect(rows[1]).toHaveTextContent("Jan 05 1971");
    expect(rows[1]).toHaveTextContent("England vs Australia");
    expect(rows[1]).toHaveTextContent("Melbourne Cricket Ground");
    expect(screen.getByText("Page 1 of 84")).toBeInTheDocument();
  });

  it("shows Error loading matches. when fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    render(<OdiMatchesPage />);
    expect(await screen.findByText("Error loading matches.")).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
  });

  it("shows Error loading matches. on a non-200 status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("boom", { status: 500 })),
    );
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
});
