import { fireEvent, render, screen } from "@testing-library/react";
import type { TeamSummaryRow } from "../teamSummary";
import { TeamSummaryTable } from "./TeamSummaryTable";

const rows: TeamSummaryRow[] = [
  {
    teamName: "India",
    firstYear: 1974,
    lastYear: 2026,
    matches: 1092,
    won: 582,
    lost: 455,
    tied: 10,
    tieWon: 0,
    tieLost: 0,
    noResult: 45,
  },
];

describe("TeamSummaryTable", () => {
  it("shows the title, the 11 column headers and one row, open at first", () => {
    render(<TeamSummaryTable rows={rows} />);
    expect(screen.getByRole("button", { name: /Team Summary/ })).toHaveAttribute("aria-expanded", "true");
    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent);
    expect(headers).toEqual(["Team", "Span", "Mat", "Won", "Lost", "Tied", "Tie+W", "Tie+L", "NR", "W/L", "%W"]);
    const cells = screen.getAllByRole("cell").map((cell) => cell.textContent);
    expect(cells).toEqual(["India", "1974-2026", "1092", "582", "455", "10", "0", "0", "45", "1.279", "56.06"]);
  });

  it("collapses and opens again", () => {
    render(<TeamSummaryTable rows={rows} />);
    const toggle = screen.getByRole("button", { name: /Team Summary/ });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.getByRole("table")).toBeVisible();
  });
});
