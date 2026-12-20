import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MatchesTable } from "./MatchesTable";
import type { InternationalMatch } from "../api/internationalMatchesApi";

function makeOdiMatches(n: number): InternationalMatch[] {
  return Array.from({ length: n }, (_, i) => ({
    matchUuid: `uuid-${i}`,
    matchDate: i === 0 ? "Jan 05 1971" : `Date ${i}`,
    matchTitle: i === 0 ? "England vs Australia" : `Team ${i} vs Other ${i}`,
    venue: i === 0 ? "Melbourne Cricket Ground" : `Venue ${i}`,
    result: i === 0 ? "Australia won by 5 wickets (with 42 balls remaining)" : `Result ${i}`,
    rawMatch: { matchUuid: `uuid-${i}` },
  }));
}

const getButton = (name: string) => screen.getByRole("button", { name });

function renderTable(matches: InternationalMatch[], onOpenScorecard = vi.fn()) {
  render(<MatchesTable numberColumnLabel="ODI No." matches={matches} onOpenScorecard={onOpenScorecard} />);
  return onOpenScorecard;
}

describe("MatchesTable", () => {
  it("shows the number column label it is given", () => {
    render(<MatchesTable numberColumnLabel="T20I No." matches={makeOdiMatches(2)} onOpenScorecard={vi.fn()} />);
    expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent("T20I No.");
    expect(screen.queryByRole("columnheader", { name: "ODI No." })).not.toBeInTheDocument();
  });

  it("shows seven column headers ending Scorecard, PDF", () => {
    renderTable(makeOdiMatches(3));
    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual(["ODI No.", "Date", "Match", "Venue", "Result", "Scorecard", "PDF"]);
  });

  it("has one PDF button per row named after the match title", () => {
    renderTable(makeOdiMatches(30));
    expect(screen.getAllByRole("button", { name: /^PDF / })).toHaveLength(12);
    expect(getButton("PDF England vs Australia")).toBeInTheDocument();
    expect(getButton("PDF Team 1 vs Other 1")).toBeInTheDocument();
  });

  it("calls onDownloadPdf with the match of the clicked row", () => {
    const matches = makeOdiMatches(5);
    const onDownloadPdf = vi.fn().mockResolvedValue(undefined);
    render(<MatchesTable numberColumnLabel="ODI No." matches={matches} onOpenScorecard={vi.fn()} onDownloadPdf={onDownloadPdf} />);
    fireEvent.click(getButton("PDF Team 2 vs Other 2"));
    expect(onDownloadPdf).toHaveBeenCalledTimes(1);
    expect(onDownloadPdf).toHaveBeenCalledWith(matches[2]);
  });

  it("shows Could not create the PDF. when the download fails and clears it after a later success", async () => {
    const onDownloadPdf = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(undefined);
    render(<MatchesTable numberColumnLabel="ODI No." matches={makeOdiMatches(3)} onOpenScorecard={vi.fn()} onDownloadPdf={onDownloadPdf} />);
    expect(screen.queryByText("Could not create the PDF.")).not.toBeInTheDocument();
    fireEvent.click(getButton("PDF England vs Australia"));
    expect(await screen.findByText("Could not create the PDF.")).toBeInTheDocument();
    fireEvent.click(getButton("PDF England vs Australia"));
    await waitFor(() => expect(screen.queryByText("Could not create the PDF.")).not.toBeInTheDocument());
  });

  it("does not render a heading inside the table component", () => {
    renderTable(makeOdiMatches(3));
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("shows a match count line above the table", () => {
    renderTable(makeOdiMatches(1000));
    const countLine = screen.getByText("1000 matches");
    const table = screen.getByRole("table");
    expect(countLine.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("says 1 match, not 1 matches, for a single match", () => {
    render(<MatchesTable numberColumnLabel="ODI No." matches={makeOdiMatches(1)} onOpenScorecard={vi.fn()} />);
    expect(screen.getByText("1 match")).toBeInTheDocument();
  });

  it("keeps the order of the matches given", () => {
    renderTable(makeOdiMatches(30));
    const dates = screen.getAllByRole("row").slice(1).map((r) => r.querySelectorAll("td")[1]?.textContent);
    expect(dates).toEqual(["Jan 05 1971", ...Array.from({ length: 11 }, (_, i) => `Date ${i + 1}`)]);
  });

  it("shows the first row content", () => {
    renderTable(makeOdiMatches(3));
    const row = screen.getAllByRole("row")[1];
    expect(row).toHaveTextContent("Jan 05 1971");
    expect(row).toHaveTextContent("England vs Australia");
    expect(row).toHaveTextContent("Melbourne Cricket Ground");
    expect(row).toHaveTextContent("Australia won by 5 wickets (with 42 balls remaining)");
  });

  it("has a Scorecard button in every row", () => {
    renderTable(makeOdiMatches(30));
    const dataRows = screen.getAllByRole("row").slice(1);
    expect(dataRows).toHaveLength(12);
    for (const row of dataRows) {
      const buttons = Array.from(row.querySelectorAll("button"));
      expect(buttons.map((b) => b.textContent)).toEqual(["Scorecard", "PDF"]);
    }
    expect(screen.getAllByRole("button", { name: "Scorecard" })).toHaveLength(12);
  });

  it("calls onOpenScorecard with the row's match and the clicked button", () => {
    const matches = makeOdiMatches(30);
    const onOpenScorecard = renderTable(matches);
    const secondRowButton = screen.getAllByRole("button", { name: "Scorecard" })[1] as HTMLElement;
    fireEvent.click(secondRowButton);
    expect(onOpenScorecard).toHaveBeenCalledTimes(1);
    expect(onOpenScorecard).toHaveBeenCalledWith(matches[1], secondRowButton);
  });

  it("opens the scorecard of a match on page 2", () => {
    const matches = makeOdiMatches(30);
    const onOpenScorecard = renderTable(matches);
    fireEvent.click(getButton("Next"));
    fireEvent.click(screen.getAllByRole("button", { name: "Scorecard" })[0] as HTMLElement);
    expect(onOpenScorecard.mock.calls[0]?.[0]).toBe(matches[12]);
  });

  it("shows 12 rows per page and Page 1 of 84 for 1000 matches", () => {
    renderTable(makeOdiMatches(1000));
    expect(screen.getAllByRole("row")).toHaveLength(13); // header + 12
    expect(screen.getByText("Page 1 of 84")).toBeInTheDocument();
  });

  it("orders the controls First, Prev, page text, Next, Last", () => {
    renderTable(makeOdiMatches(30));
    const pager = getButton("First").parentElement as HTMLElement;
    const parts = Array.from(pager.children).map((c) => c.textContent?.replace(/\s+/g, " ").trim());
    expect(parts).toEqual(["First", "Prev", "Page 1 of 3", "Next", "Last"]);
  });

  it("disables First/Prev on the first page only", () => {
    renderTable(makeOdiMatches(30));
    expect(getButton("First")).toBeDisabled();
    expect(getButton("Prev")).toBeDisabled();
    expect(getButton("Next")).toBeEnabled();
    expect(getButton("Last")).toBeEnabled();
  });

  it("Next moves to page 2 and shows the next 12 rows", () => {
    renderTable(makeOdiMatches(30));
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
    renderTable(makeOdiMatches(30));
    fireEvent.click(getButton("Last"));
    expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(7); // header + 6
    expect(getButton("Next")).toBeDisabled();
    expect(getButton("Last")).toBeDisabled();
    expect(getButton("First")).toBeEnabled();
    expect(getButton("Prev")).toBeEnabled();
  });

  it("Prev goes back one page and First returns to page 1", () => {
    renderTable(makeOdiMatches(30));
    fireEvent.click(getButton("Last"));
    fireEvent.click(getButton("Prev"));
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    fireEvent.click(getButton("Last"));
    fireEvent.click(getButton("First"));
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByText("Jan 05 1971")).toBeInTheDocument();
  });

  it("disables all four pager buttons when there is a single page", () => {
    renderTable(makeOdiMatches(5));
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    for (const name of ["First", "Prev", "Next", "Last"]) expect(getButton(name)).toBeDisabled();
  });

  it("shows No data found. and Page 1 of 1 for an empty list", () => {
    renderTable([]);
    expect(screen.getByText("No data found.")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    expect(screen.getByText("0 matches")).toBeInTheDocument();
  });

  it("does not add an extra page for exactly 24 items", () => {
    renderTable(makeOdiMatches(24));
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });
});
