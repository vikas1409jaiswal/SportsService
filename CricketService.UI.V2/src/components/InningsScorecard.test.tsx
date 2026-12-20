import { render, screen, within } from "@testing-library/react";
import type { InternationalInningsScorecard } from "../api/internationalMatchesApi";
import { InningsScorecard } from "./InningsScorecard";

function makeInnings(overrides: Partial<InternationalInningsScorecard> = {}): InternationalInningsScorecard {
  return {
    teamName: "England",
    batting: [
      {
        batterName: "Geoff Boycott",
        dismissal: "c Lawry b Thomson",
        runs: 8,
        balls: 37,
        minutes: 34,
        fours: 0,
        sixes: 0,
        strikeRate: 21.62162162162162,
      },
      {
        batterName: "John Edrich",
        dismissal: "not out",
        runs: 140,
        balls: 200,
        minutes: 250,
        fours: 12,
        sixes: 1,
        strikeRate: 70,
      },
    ],
    bowling: [
      {
        bowlerName: "Graham McKenzie",
        overs: 7.4,
        maidens: 0,
        runs: 22,
        wickets: 2,
        wides: 0,
        noBalls: 0,
        economy: 2.869565217391304,
      },
    ],
    extras: "10",
    fallOfWickets: ["1-21 (Geoff Boycott)", "2-40 (Keith Fletcher)"],
    didNotBat: ["Ashley Mallett", "Dennis Lillee"],
    ...overrides,
  };
}

function getCellTexts(row: HTMLElement) {
  return within(row).getAllByRole("cell").map((cell) => cell.textContent);
}

describe("InningsScorecard", () => {
  it("shows the title '<team> innings' and the computed total", () => {
    render(<InningsScorecard innings={makeInnings()} />);
    expect(screen.getByRole("heading", { name: "England innings" })).toBeInTheDocument();
    expect(screen.getByText("158 / 2")).toBeInTheDocument();
  });

  it("shows batting and bowling column headers", () => {
    render(<InningsScorecard innings={makeInnings()} />);
    const [battingTable, bowlingTable] = screen.getAllByRole("table");
    expect(within(battingTable as HTMLElement).getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "Batter",
      "Dismissal",
      "R",
      "B",
      "M",
      "4s",
      "6s",
      "SR",
    ]);
    expect(within(bowlingTable as HTMLElement).getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "Bowler",
      "O",
      "M",
      "R",
      "W",
      "Wd",
      "Nb",
      "Econ",
    ]);
    expect(screen.getByRole("heading", { name: "Bowling" })).toBeInTheDocument();
  });

  it("shows batting rows in API order with a 2-decimal strike rate", () => {
    render(<InningsScorecard innings={makeInnings()} />);
    const battingTable = screen.getAllByRole("table")[0] as HTMLElement;
    const rows = within(battingTable).getAllByRole("row").slice(1);
    expect(getCellTexts(rows[0] as HTMLElement)).toEqual([
      "Geoff Boycott",
      "c Lawry b Thomson",
      "8",
      "37",
      "34",
      "0",
      "0",
      "21.62",
    ]);
    expect(getCellTexts(rows[1] as HTMLElement)[0]).toBe("John Edrich");
    expect(getCellTexts(rows[1] as HTMLElement)[7]).toBe("70.00");
  });

  it("shows bowling rows with a 2-decimal economy", () => {
    render(<InningsScorecard innings={makeInnings()} />);
    const bowlingTable = screen.getAllByRole("table")[1] as HTMLElement;
    const rows = within(bowlingTable).getAllByRole("row").slice(1);
    expect(getCellTexts(rows[0] as HTMLElement)).toEqual([
      "Graham McKenzie",
      "7.4",
      "0",
      "22",
      "2",
      "0",
      "0",
      "2.87",
    ]);
  });

  it("shows extras, did not bat and fall of wickets lines", () => {
    render(<InningsScorecard innings={makeInnings()} />);
    expect(screen.getByText("Extras").nextElementSibling).toHaveTextContent("10");
    expect(screen.getByText("Did not bat").nextElementSibling).toHaveTextContent("Ashley Mallett, Dennis Lillee");
    expect(screen.getByText("Fall of wickets").nextElementSibling).toHaveTextContent(
      "1-21 (Geoff Boycott), 2-40 (Keith Fletcher)",
    );
  });

  it("leaves out Did not bat and Fall of wickets when empty but keeps Extras", () => {
    render(<InningsScorecard innings={makeInnings({ didNotBat: [], fallOfWickets: [] })} />);
    expect(screen.queryByText("Did not bat")).not.toBeInTheDocument();
    expect(screen.queryByText("Fall of wickets")).not.toBeInTheDocument();
    expect(screen.getByText("Extras")).toBeInTheDocument();
  });

  it("uses not-out-based wickets in the total when fall of wickets is empty", () => {
    render(<InningsScorecard innings={makeInnings({ fallOfWickets: [] })} />);
    expect(screen.getByText("158 / 1")).toBeInTheDocument();
  });

  it("shows 'Scorecard not available' and no total or tables for an empty innings", () => {
    render(<InningsScorecard innings={makeInnings({ batting: [], bowling: [], didNotBat: [], fallOfWickets: [] })} />);
    expect(screen.getByRole("heading", { name: "England innings" })).toBeInTheDocument();
    expect(screen.getByText("Scorecard not available")).toBeInTheDocument();
    expect(screen.queryByText(/\d+ \/ \d+/)).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
