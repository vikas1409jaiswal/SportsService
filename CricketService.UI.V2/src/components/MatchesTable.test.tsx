import { fireEvent, render, screen } from "@testing-library/react";
import { MatchesTable } from "./MatchesTable";
import type { OdiMatch } from "../api/odiMatchesApi";

function makeOdiMatches(n: number): OdiMatch[] {
  return Array.from({ length: n }, (_, i) => ({
    matchUuid: `uuid-${i}`,
    matchDate: i === 0 ? "Jan 05 1971" : `Date ${i}`,
    matchTitle: i === 0 ? "England vs Australia" : `Team ${i} vs Other ${i}`,
    venue: i === 0 ? "Melbourne Cricket Ground" : `Venue ${i}`,
    result: i === 0 ? "Australia won by 5 wickets (with 42 balls remaining)" : `Result ${i}`,
  }));
}

const getButton = (name: string) => screen.getByRole("button", { name });

describe("MatchesTable", () => {
  it("shows the title and four column headers", () => {
    render(<MatchesTable title="ODI International Matches" matches={makeOdiMatches(3)} />);
    expect(screen.getByRole("heading", { name: "ODI International Matches" })).toBeInTheDocument();
    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual(["Date", "Match", "Venue", "Result"]);
  });

  it("keeps the order of the matches given", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(30)} />);
    const dates = screen.getAllByRole("row").slice(1).map((r) => r.querySelector("td")?.textContent);
    expect(dates).toEqual(["Jan 05 1971", ...Array.from({ length: 11 }, (_, i) => `Date ${i + 1}`)]);
  });

  it("shows the first row content", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(3)} />);
    const row = screen.getAllByRole("row")[1];
    expect(row).toHaveTextContent("Jan 05 1971");
    expect(row).toHaveTextContent("England vs Australia");
    expect(row).toHaveTextContent("Melbourne Cricket Ground");
    expect(row).toHaveTextContent("Australia won by 5 wickets (with 42 balls remaining)");
  });

  it("shows 12 rows per page and Page 1 of 84 for 1000 matches", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(1000)} />);
    expect(screen.getAllByRole("row")).toHaveLength(13); // header + 12
    expect(screen.getByText("Page 1 of 84")).toBeInTheDocument();
  });

  it("orders the controls First, Prev, page text, Next, Last", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(30)} />);
    const pager = getButton("First").parentElement as HTMLElement;
    const parts = Array.from(pager.children).map((c) => c.textContent?.replace(/\s+/g, " ").trim());
    expect(parts).toEqual(["First", "Prev", "Page 1 of 3", "Next", "Last"]);
  });

  it("disables First/Prev on the first page only", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(30)} />);
    expect(getButton("First")).toBeDisabled();
    expect(getButton("Prev")).toBeDisabled();
    expect(getButton("Next")).toBeEnabled();
    expect(getButton("Last")).toBeEnabled();
  });

  it("Next moves to page 2 and shows the next 12 rows", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(30)} />);
    fireEvent.click(getButton("Next"));
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(13);
    expect(screen.queryByText("Jan 05 1971")).not.toBeInTheDocument();
    expect(screen.getByText("Date 12")).toBeInTheDocument();
    expect(screen.getByText("Date 23")).toBeInTheDocument();
    expect(screen.queryByText("Date 24")).not.toBeInTheDocument();
    expect(getButton("First")).toBeEnabled();
    expect(getButton("Prev")).toBeEnabled();
    expect(getButton("Next")).toBeEnabled();
  });

  it("Last goes to the last page, with a shorter page and Next/Last disabled", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(30)} />);
    fireEvent.click(getButton("Last"));
    expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(7); // header + 6
    expect(getButton("Next")).toBeDisabled();
    expect(getButton("Last")).toBeDisabled();
    expect(getButton("First")).toBeEnabled();
    expect(getButton("Prev")).toBeEnabled();
  });

  it("Prev goes back one page and First returns to page 1", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(30)} />);
    fireEvent.click(getButton("Last"));
    fireEvent.click(getButton("Prev"));
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    fireEvent.click(getButton("Last"));
    fireEvent.click(getButton("First"));
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByText("Jan 05 1971")).toBeInTheDocument();
  });

  it("disables all four buttons when there is a single page", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(5)} />);
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    for (const name of ["First", "Prev", "Next", "Last"]) expect(getButton(name)).toBeDisabled();
  });

  it("shows No data found. and Page 1 of 1 for an empty list", () => {
    render(<MatchesTable title="T" matches={[]} />);
    expect(screen.getByText("No data found.")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  });

  it("does not add an extra page for exactly 24 items", () => {
    render(<MatchesTable title="T" matches={makeOdiMatches(24)} />);
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });
});
