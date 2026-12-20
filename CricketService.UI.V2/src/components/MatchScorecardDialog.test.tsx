import { fireEvent, render, screen, within } from "@testing-library/react";
import type { InternationalMatch } from "../api/internationalMatchesApi";
import { MatchScorecardDialog } from "./MatchScorecardDialog";

function makeApiBattingRow(playerName: string, outStatus: string, runsScored: number | string) {
  return {
    playerName: { name: playerName, href: `/players/${playerName}` },
    outStatus,
    runsScored,
    ballsFaced: 37,
    minutes: 34,
    fours: 0,
    sixes: 0,
    strikeRate: 21.62162162162162,
    extraField: "ignored",
  };
}

function makeApiBowlingRow(playerName: string) {
  return {
    playerName: { name: playerName, href: `/players/${playerName}` },
    oversBowled: 7.4,
    maidens: 0,
    runsConceded: 22,
    wickets: 2,
    wideBall: 0,
    noBall: 0,
    economy: 2.869565217391304,
  };
}

function makeApiMatchOne(overrides: Record<string, unknown> = {}) {
  return {
    matchUuid: "090df16a-e4b0-4e1d-a6d4-7ff16db560e1",
    matchDate: "Jan 05 1971",
    matchTitle: "England vs Australia",
    venue: "Melbourne Cricket Ground",
    result: "Australia won by 5 wickets (with 42 balls remaining)",
    series: "England [Marylebone Cricket Club] tour of Australia",
    matchNumber: "ODI no. 1",
    matchType: "day (40-over match)",
    season: "1970/71",
    tossDecision: "Australia, elected to field first",
    playerOfTheMatch: { playerName: "John Edrich", href: "/players/john-edrich" },
    umpires: ["Lou Rowan", "Tom Brooks"],
    playing11: [],
    team1: {
      team: { name: "England", href: "/teams/england" },
      extras: "10",
      battingScoreCard: [
        makeApiBattingRow("Geoff Boycott", "c Lawry b Thomson", 8),
        makeApiBattingRow("John Edrich", "not out", 140),
      ],
      bowlingScoreCard: [makeApiBowlingRow("Graham McKenzie")],
      fallOfWickets: ["1-21 (Geoff Boycott)", "2-40 (Keith Fletcher)"],
      didNotBat: [{ name: "Ashley Mallett", href: "/players/ashley-mallett" }],
    },
    team2: {
      team: { name: "Australia", href: "/teams/australia" },
      extras: "3",
      battingScoreCard: [
        makeApiBattingRow("Ian Chappell", "b Snow", 50),
        makeApiBattingRow("Doug Walters", "not out", 40),
      ],
      bowlingScoreCard: [makeApiBowlingRow("John Snow")],
      didNotBat: [],
    },
    ...overrides,
  };
}

function makeInternationalMatch(rawMatch: Record<string, unknown>): InternationalMatch {
  return {
    matchUuid: String(rawMatch.matchUuid),
    matchDate: String(rawMatch.matchDate),
    matchTitle: String(rawMatch.matchTitle),
    venue: String(rawMatch.venue),
    result: String(rawMatch.result),
    rawMatch,
  };
}

function renderDialog(rawMatch: Record<string, unknown> = makeApiMatchOne(), openerButton: HTMLButtonElement | null = null) {
  const onClose = vi.fn();
  render(<MatchScorecardDialog match={makeInternationalMatch(rawMatch)} openerButton={openerButton} onClose={onClose} />);
  return { onClose, dialog: screen.getByRole("dialog") };
}

afterEach(() => {
  document.body.style.overflow = "";
});

describe("MatchScorecardDialog", () => {
  it("is a modal dialog labelled by the match title", () => {
    renderDialog();
    const dialog = screen.getByRole("dialog", { name: "England vs Australia" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  it("shows the header fields of match 1", () => {
    const { dialog } = renderDialog();
    expect(dialog).toHaveTextContent("ODI no. 1");
    expect(dialog).toHaveTextContent("Jan 05 1971");
    expect(dialog).toHaveTextContent("Melbourne Cricket Ground");
    expect(dialog).toHaveTextContent("England [Marylebone Cricket Club] tour of Australia");
    expect(dialog).toHaveTextContent("1970/71");
    expect(screen.getByText("Australia won by 5 wickets (with 42 balls remaining)")).toBeInTheDocument();
  });

  it("leaves out empty header fields", () => {
    const { dialog } = renderDialog(makeApiMatchOne({ venue: "", series: "", season: "", matchNumber: "" }));
    expect(dialog).toHaveTextContent("Jan 05 1971");
    expect(dialog).not.toHaveTextContent("Melbourne Cricket Ground");
    expect(dialog).not.toHaveTextContent("tour of Australia");
    expect(dialog).not.toHaveTextContent("1970/71");
    expect(dialog).not.toHaveTextContent("undefined");
  });

  it("shows toss, player of the match and umpires", () => {
    renderDialog();
    expect(screen.getByText("Toss").nextElementSibling).toHaveTextContent("Australia, elected to field first");
    expect(screen.getByText("Player of the match").nextElementSibling).toHaveTextContent("John Edrich");
    expect(screen.getByText("Umpires").nextElementSibling).toHaveTextContent("Lou Rowan, Tom Brooks");
  });

  it("leaves out toss, player of the match and umpires when empty", () => {
    renderDialog(makeApiMatchOne({ tossDecision: "", playerOfTheMatch: { playerName: "", href: "" }, umpires: [] }));
    expect(screen.queryByText("Toss")).not.toBeInTheDocument();
    expect(screen.queryByText("Player of the match")).not.toBeInTheDocument();
    expect(screen.queryByText("Umpires")).not.toBeInTheDocument();
  });

  it("shows both innings in order with totals computed from the data", () => {
    renderDialog();
    const titles = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(["England innings", "Australia innings"]);
    expect(screen.getByText("158 / 2")).toBeInTheDocument(); // 8 + 140 + 10 extras, 2 fall of wickets
    expect(screen.getByText("93 / 1")).toBeInTheDocument(); // 50 + 40 + 3, no fall of wickets, 1 batter out
  });

  it("shows match 1 batting and bowling rows", () => {
    renderDialog();
    const tables = screen.getAllByRole("table");
    expect(tables).toHaveLength(4);
    const battingCells = within(within(tables[0] as HTMLElement).getAllByRole("row")[1] as HTMLElement)
      .getAllByRole("cell")
      .map((cell) => cell.textContent);
    expect(battingCells).toEqual(["Geoff Boycott", "c Lawry b Thomson", "8", "37", "34", "0", "0", "21.62"]);
    const bowlingCells = within(within(tables[1] as HTMLElement).getAllByRole("row")[1] as HTMLElement)
      .getAllByRole("cell")
      .map((cell) => cell.textContent);
    expect(bowlingCells).toEqual(["Graham McKenzie", "7.4", "0", "22", "2", "0", "0", "2.87"]);
  });

  it("shows extras, did not bat and fall of wickets, and omits the empty ones", () => {
    renderDialog();
    expect(screen.getAllByText("Extras")).toHaveLength(2);
    expect(screen.getAllByText("Did not bat")).toHaveLength(1);
    expect(screen.getByText("Did not bat").nextElementSibling).toHaveTextContent("Ashley Mallett");
    expect(screen.getAllByText("Fall of wickets")).toHaveLength(1);
    expect(screen.getByText("Fall of wickets").nextElementSibling).toHaveTextContent(
      "1-21 (Geoff Boycott), 2-40 (Keith Fletcher)",
    );
  });

  it("shows 'Scorecard not available' for an innings with empty batting and bowling", () => {
    const matchOne = makeApiMatchOne();
    renderDialog(
      makeApiMatchOne({
        team2: { ...(matchOne.team2 as object), battingScoreCard: [], bowlingScoreCard: [] },
      }),
    );
    expect(screen.getAllByText("Scorecard not available")).toHaveLength(1);
    expect(screen.getByText("158 / 2")).toBeInTheDocument();
    expect(screen.queryByText(/^93 \//)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Australia innings" })).toBeInTheDocument();
    expect(screen.getAllByRole("table")).toHaveLength(2);
  });

  it("still shows header and info when both innings are empty", () => {
    const matchOne = makeApiMatchOne();
    const { dialog } = renderDialog(
      makeApiMatchOne({
        team1: { ...(matchOne.team1 as object), battingScoreCard: [], bowlingScoreCard: [] },
        team2: { ...(matchOne.team2 as object), battingScoreCard: [], bowlingScoreCard: [] },
      }),
    );
    expect(dialog).toHaveTextContent("Melbourne Cricket Ground");
    expect(screen.getByText("Umpires")).toBeInTheDocument();
    expect(screen.getAllByText("Scorecard not available")).toHaveLength(2);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ \/ \d+/)).not.toBeInTheDocument();
  });

  it("copes with an innings that has no fallOfWickets or didNotBat field", () => {
    const matchOne = makeApiMatchOne();
    const { fallOfWickets: _fall, didNotBat: _didNotBat, ...team1WithoutLists } = matchOne.team1;
    renderDialog(makeApiMatchOne({ team1: team1WithoutLists }));
    expect(screen.getByText("158 / 1")).toBeInTheDocument();
    expect(screen.queryByText("Fall of wickets")).not.toBeInTheDocument();
    expect(screen.queryByText("Did not bat")).not.toBeInTheDocument();
  });

  it("shows 'Scorecard not available for this match.' for a malformed batting row", () => {
    const matchOne = makeApiMatchOne();
    const { dialog } = renderDialog(
      makeApiMatchOne({
        team1: {
          ...matchOne.team1,
          battingScoreCard: [makeApiBattingRow("Geoff Boycott", "c Lawry b Thomson", "8")],
        },
      }),
    );
    expect(screen.getByText("Scorecard not available for this match.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /innings/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(dialog).toHaveTextContent("England vs Australia");
  });

  it("shows 'Scorecard not available for this match.' for a malformed bowling row", () => {
    const matchOne = makeApiMatchOne();
    const bowlingRowWithTextEconomy = { ...makeApiBowlingRow("Graham McKenzie"), economy: "2.87" };
    renderDialog(makeApiMatchOne({ team1: { ...matchOne.team1, bowlingScoreCard: [bowlingRowWithTextEconomy] } }));
    expect(screen.getByText("Scorecard not available for this match.")).toBeInTheDocument();
  });

  it("shows - for numbers the API leaves out instead of failing", () => {
    const matchOne = makeApiMatchOne();
    const { minutes: _minutes, fours: _fours, sixes: _sixes, ...oldBattingRow } = makeApiBattingRow("Geoff Boycott", "c Lawry b Thomson", 8);
    renderDialog(makeApiMatchOne({ team1: { ...matchOne.team1, battingScoreCard: [oldBattingRow] } }));
    expect(screen.queryByText("Scorecard not available for this match.")).not.toBeInTheDocument();
    const boycottRow = screen.getByText("Geoff Boycott").closest("tr");
    const cells = Array.from(boycottRow?.querySelectorAll("td") ?? []).map((cell) => cell.textContent);
    expect(cells.slice(2, 7)).toEqual(["8", "37", "-", "-", "-"]);
  });

  it("keeps Tab inside the dialog, wrapping from the last to the first button and back", () => {
    renderDialog();
    const dialog = screen.getByRole("dialog");
    const focusableButtons = Array.from(dialog.querySelectorAll<HTMLElement>("button, [tabindex=\"0\"]"));
    const firstElement = focusableButtons[0];
    const lastElement = focusableButtons[focusableButtons.length - 1];
    expect(firstElement).toBeDefined();
    expect(lastElement).toBeDefined();

    lastElement?.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(firstElement).toHaveFocus();

    firstElement?.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(lastElement).toHaveFocus();
  });

  it("pulls focus back into the dialog when Tab is pressed with focus outside it", () => {
    renderDialog();
    (document.activeElement as HTMLElement | null)?.blur();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
  });

  it("does not close when a press starts inside the dialog and the click ends on the backdrop", () => {
    const { onClose, dialog } = renderDialog();
    const backdrop = dialog.parentElement as HTMLElement;
    fireEvent.mouseDown(dialog);
    fireEvent.click(backdrop);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes with the Close button", () => {
    const { onClose } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes with the Escape key", () => {
    const { onClose } = renderDialog();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes when the backdrop is clicked but not when the dialog itself is clicked", () => {
    const { onClose, dialog } = renderDialog();
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dialog.parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("moves focus into the dialog when it opens", () => {
    const { dialog } = renderDialog();
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("returns focus to the opener button when it closes", () => {
    const openerButton = document.createElement("button");
    document.body.appendChild(openerButton);
    const { unmount } = render(
      <MatchScorecardDialog match={makeInternationalMatch(makeApiMatchOne())} openerButton={openerButton} onClose={() => {}} />,
    );
    expect(openerButton).not.toHaveFocus();
    unmount();
    expect(openerButton).toHaveFocus();
    openerButton.remove();
  });

  it("locks body scroll while open and restores it on close", () => {
    document.body.style.overflow = "auto";
    const { unmount } = render(
      <MatchScorecardDialog match={makeInternationalMatch(makeApiMatchOne())} openerButton={null} onClose={() => {}} />,
    );
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("auto");
  });
});
