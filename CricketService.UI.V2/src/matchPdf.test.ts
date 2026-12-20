import type { InternationalMatch } from "./api/internationalMatchesApi";
import { buildMatchPdf, downloadMatchPdf, getMatchPdfFileName } from "./matchPdf";

const { textMock, rectMock, setFillColorMock, saveMock, outputMock, setPageMock, autoTableMock, addImageMock, getImagePropertiesMock } = vi.hoisted(() => ({
  addImageMock: vi.fn(),
  getImagePropertiesMock: vi.fn(),
  textMock: vi.fn(),
  rectMock: vi.fn(),
  setFillColorMock: vi.fn(),
  saveMock: vi.fn(),
  outputMock: vi.fn(),
  setPageMock: vi.fn(),
  autoTableMock: vi.fn(),
}));

vi.mock("jspdf", () => {
  class FakeJsPdf {
    internal = { pageSize: { getWidth: () => 595.28, getHeight: () => 841.89 } };
    setFont = vi.fn();
    setFontSize = vi.fn();
    setTextColor = vi.fn();
    setDrawColor = vi.fn();
    setLineWidth = vi.fn();
    splitTextToSize = (text: string) => [text];
    getNumberOfPages = () => 1;
    text = textMock;
    rect = rectMock;
    setFillColor = setFillColorMock;
    setPage = setPageMock;
    output = outputMock;
    save = saveMock;
    addImage = addImageMock;
    getImageProperties = getImagePropertiesMock;
  }
  return { jsPDF: FakeJsPdf };
});

vi.mock("jspdf-autotable", () => ({ default: autoTableMock }));

function makeMatch(overrides: Partial<InternationalMatch> = {}, rawMatch?: unknown): InternationalMatch {
  return {
    matchUuid: "uuid-1",
    matchNumber: "ODI no. 1",
    matchDate: "Jan 05 1971",
    matchTitle: "England vs Australia",
    venue: "Melbourne Cricket Ground",
    result: "Australia won by 5 wickets",
    rawMatch: rawMatch === undefined ? { matchUuid: "uuid-1" } : rawMatch,
    ...overrides,
  };
}

const fallOfWicketsTwelve = Array.from({ length: 12 }, (_, index) => `${index + 1}-${(index + 1) * 5} (Player ${index + 1})`);

function makeScorecardRaw(overrides: Record<string, unknown> = {}) {
  return {
    matchUuid: "uuid-1",
    matchNumber: "ODI no. 1",
    series: "Ashes Series",
    season: "1970/71",
    tossDecision: "Australia won the toss",
    playerOfTheMatch: { playerName: "Bill Lawry" },
    umpires: ["Umpire A", "Umpire B"],
    team1: {
      team: { name: "England" },
      battingScoreCard: [
        { playerName: { name: "Geoff Boycott" }, outStatus: "b Walters", runsScored: 10, ballsFaced: 20, minutes: null, fours: 1, sixes: 0, strikeRate: 50 },
        { playerName: { name: "John Edrich" }, outStatus: "not out", runsScored: 5, ballsFaced: null, minutes: null, fours: 0, sixes: 0, strikeRate: null },
      ],
      bowlingScoreCard: [
        { playerName: { name: "Alan Connolly" }, oversBowled: 10, maidens: 1, runsConceded: 30, wickets: 2, wideBall: null, noBall: 0, economy: 3 },
        { playerName: { name: "Dennis Lillee" }, oversBowled: 7.4, maidens: 0, runsConceded: 25, wickets: 1, wideBall: 2, noBall: 1, economy: 3.26 },
      ],
      extras: "5",
      fallOfWickets: fallOfWicketsTwelve,
      didNotBat: [{ name: "Derek Underwood" }],
    },
    team2: {
      team: { name: "Australia" },
      battingScoreCard: [
        { playerName: { name: "Bill Lawry" }, outStatus: "c Knott b Snow", runsScored: 30, ballsFaced: 40, minutes: null, fours: 3, sixes: 1, strikeRate: 75 },
      ],
      bowlingScoreCard: [
        { playerName: { name: "John Snow" }, oversBowled: 10, maidens: 2, runsConceded: 20, wickets: 1, wideBall: 0, noBall: 0, economy: 2 },
      ],
      extras: "2",
      fallOfWickets: ["1-30 (Bill Lawry)"],
      didNotBat: [],
    },
    ...overrides,
  };
}

type TableOptions = {
  head?: unknown[][];
  body: unknown[][];
  didDrawCell?: (data: unknown) => void;
};

function getTableOptions(callIndex: number): TableOptions {
  return autoTableMock.mock.calls[callIndex]?.[1] as TableOptions;
}

function getCellContent(cell: unknown): string {
  if (typeof cell === "object" && cell !== null && "content" in cell) return String((cell as { content: unknown }).content);
  return String(cell);
}

function getRowTexts(row: unknown[]): string[] {
  return row.map(getCellContent);
}

function getDrawnTexts(): string[] {
  return textMock.mock.calls.map((call) => String(call[0]));
}

// autoTable call order: 0 details, 1 batting team 1, 2 batting team 2, 3 bowling left, 4 bowling right.
const DETAILS = 0;
const BATTING_LEFT = 1;
const BATTING_RIGHT = 2;
const BOWLING_LEFT = 3;
const BOWLING_RIGHT = 4;

beforeEach(() => {
  textMock.mockClear();
  rectMock.mockClear();
  setFillColorMock.mockClear();
  saveMock.mockClear();
  outputMock.mockClear();
  setPageMock.mockClear();
  autoTableMock.mockClear();
  addImageMock.mockReset();
  getImagePropertiesMock.mockReset();
  getImagePropertiesMock.mockReturnValue({ width: 200, height: 100 });
  // By default no logo can be loaded (404), so team names are drawn.
  vi.stubGlobal("fetch", vi.fn(async () => new Response("missing", { status: 404, headers: { "content-type": "text/plain" } })));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getMatchPdfFileName", () => {
  it("uses <matchNumber>_<matchTitle>.pdf with spaces replaced by underscores", () => {
    expect(getMatchPdfFileName(makeMatch())).toBe("ODI_no._1_England_vs_Australia.pdf");
  });

  it("replaces characters not allowed in file names with underscores", () => {
    const fileName = getMatchPdfFileName(makeMatch({ matchNumber: "1", matchTitle: 'A\\B/C:D*E?F"G<H>I|J' }));
    expect(fileName).toBe("1_A_B_C_D_E_F_G_H_I_J.pdf");
  });

  it("uses the match date when there is no match number", () => {
    const fileName = getMatchPdfFileName(makeMatch({ matchNumber: undefined }));
    expect(fileName).toBe("Jan_05_1971_England_vs_Australia.pdf");
  });

  it("uses the match date when the match number is empty", () => {
    const fileName = getMatchPdfFileName(makeMatch({ matchNumber: "" }));
    expect(fileName).toBe("Jan_05_1971_England_vs_Australia.pdf");
  });
});

describe("buildMatchPdf match details", () => {
  it("lists the match details rows in order, with the player of the match last", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const rows = getTableOptions(DETAILS).body.map(getRowTexts);
    expect(rows).toEqual([
      ["Match Number", "ODI no. 1"],
      ["Season", "1970/71"],
      ["Series", "Ashes Series"],
      ["Match Title", "England vs Australia"],
      ["Result", "Australia won by 5 wickets"],
      ["Toss", "Australia won the toss"],
      ["Venue", "Melbourne Cricket Ground"],
      ["Player Of The Match", "Bill Lawry"],
    ]);
  });

  it("leaves out Player Of The Match when there is none", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw({ playerOfTheMatch: undefined })));
    const keys = getTableOptions(DETAILS).body.map((row) => getCellContent(row[0]));
    expect(keys).toEqual(["Match Number", "Season", "Series", "Match Title", "Result", "Toss", "Venue"]);
  });

  it("shows both team names beside the details table", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const texts = getDrawnTexts();
    expect(texts).toContain("England");
    expect(texts).toContain("Australia");
  });
});

describe("buildMatchPdf batting scoreboards", () => {
  it("draws a batting bar for each team", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const texts = getDrawnTexts();
    expect(texts).toContain("England Batting Scoreboard");
    expect(texts).toContain("Australia Batting Scoreboard");
  });

  it("builds two batting tables with the Player Name, Runs, Balls, 4s, 6s head", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    expect(getTableOptions(BATTING_LEFT).head).toEqual([["Player Name", "Runs", "Balls", "4s", "6s"]]);
    expect(getTableOptions(BATTING_RIGHT).head).toEqual([["Player Name", "Runs", "Balls", "4s", "6s"]]);
  });

  it("has one row per batter with runs, balls, 4s and 6s, and - for a missing number", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const leftBody = getTableOptions(BATTING_LEFT).body.map(getRowTexts);
    expect(leftBody[0]).toEqual(["", "10", "20", "1", "0"]);
    expect(leftBody[1]).toEqual(["", "5", "-", "0", "0"]);
    const rightBody = getTableOptions(BATTING_RIGHT).body.map(getRowTexts);
    expect(rightBody[0]).toEqual(["", "30", "40", "3", "1"]);
  });

  it("adds a did-not-bat row with - in the number cells", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const leftBody = getTableOptions(BATTING_LEFT).body.map(getRowTexts);
    expect(leftBody[2]).toEqual(["", "-", "-", "-", "-"]);
  });

  it("writes the batter name and the dismissal text, and did not bat for a player who did not bat", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const { didDrawCell } = getTableOptions(BATTING_LEFT);
    textMock.mockClear();
    for (const rowIndex of [0, 2]) {
      didDrawCell?.({ section: "body", column: { index: 0 }, row: { index: rowIndex }, cell: { x: 0, y: 0, width: 100, height: 30 } });
    }
    expect(getDrawnTexts()).toEqual(expect.arrayContaining(["Geoff Boycott", "b Walters", "Derek Underwood", "did not bat"]));
  });

  it("ends each batting table with Extras, Total and fall of wickets rows", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const leftBody = getTableOptions(BATTING_LEFT).body.map(getRowTexts);
    const [extrasRow, totalRow, fallOfWicketsRow] = leftBody.slice(-3);
    expect(extrasRow).toEqual(["Extras", "5"]);
    expect(totalRow).toEqual(["Total", "20/12 (17.4 overs)"]);
    expect(fallOfWicketsRow?.[0]).toMatch(/^fall of wickets: /);

    const rightRows = getTableOptions(BATTING_RIGHT).body.map(getRowTexts).slice(-3);
    expect(rightRows[0]).toEqual(["Extras", "2"]);
    expect(rightRows[1]).toEqual(["Total", "32/1 (10 overs)"]);
    expect(rightRows[2]).toEqual(["fall of wickets: 1-30 (Bill Lawry)"]);
  });

  it("lists at most 10 fall of wickets entries", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const leftBody = getTableOptions(BATTING_LEFT).body.map(getRowTexts);
    const fallOfWicketsText = leftBody[leftBody.length - 1]?.[0] ?? "";
    expect(fallOfWicketsText).toBe(`fall of wickets: ${fallOfWicketsTwelve.slice(0, 10).join(", ")}`);
    expect(fallOfWicketsText).not.toContain("Player 11");
  });
});

describe("buildMatchPdf bowling scoreboards", () => {
  it("draws the bowling bars with the opposite team names, team 2 on the left", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const texts = getDrawnTexts();
    expect(texts).toContain("Australia Bowling Scoreboard");
    expect(texts).toContain("England Bowling Scoreboard");
    expect(texts.indexOf("Australia Bowling Scoreboard")).toBeLessThan(texts.indexOf("England Bowling Scoreboard"));
  });

  it("builds two bowling tables with the Player Name, Wickets, Overs, Runs, WB, NB head", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const expectedHead = [["Player Name", "Wickets", "Overs", "Runs", "WB", "NB"]];
    expect(getTableOptions(BOWLING_LEFT).head).toEqual(expectedHead);
    expect(getTableOptions(BOWLING_RIGHT).head).toEqual(expectedHead);
  });

  it("lists the bowlers who bowled to team 1 on the left, with - for a missing number", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    expect(getTableOptions(BOWLING_LEFT).body.map(getRowTexts)).toEqual([
      ["Alan Connolly", "2", "10", "30", "-", "0"],
      ["Dennis Lillee", "1", "7.4", "25", "2", "1"],
    ]);
    expect(getTableOptions(BOWLING_RIGHT).body.map(getRowTexts)).toEqual([["John Snow", "1", "10", "20", "0", "0"]]);
  });

  it("makes five tables in all", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    expect(autoTableMock).toHaveBeenCalledTimes(5);
  });
});

describe("buildMatchPdf result and page marks", () => {
  it("draws the result text on a burgundy bar", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    expect(getDrawnTexts()).toContain("Australia won by 5 wickets");
    expect(setFillColorMock).toHaveBeenCalledWith(140, 28, 48);
  });

  it("draws navy bars for the scoreboard headings", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    expect(setFillColorMock).toHaveBeenCalledWith(16, 37, 66);
    expect(rectMock.mock.calls.length).toBeGreaterThanOrEqual(5);
  });

  it("writes the page marks", async () => {
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const texts = getDrawnTexts();
    expect(texts).toContain("Owned By: Vikas Jaiswal");
    expect(texts).toContain("Cricket Data");
    expect(texts).toContain("Page 1 of 1");
  });
});

describe("buildMatchPdf when the scorecard cannot be read", () => {
  it("makes only the details table and the result, without scoreboards", async () => {
    await expect(buildMatchPdf(makeMatch({}, null))).resolves.toBeDefined();
    expect(autoTableMock).toHaveBeenCalledTimes(1);
    const keys = getTableOptions(DETAILS).body.map((row) => getCellContent(row[0]));
    expect(keys).toContain("Match Title");
    expect(keys).toContain("Result");
    expect(keys).toContain("Venue");
    expect(keys).not.toContain("Player Of The Match");
    const texts = getDrawnTexts();
    expect(texts).toContain("Australia won by 5 wickets");
    expect(texts.some((text) => text.includes("Scoreboard"))).toBe(false);
  });
});

describe("downloadMatchPdf", () => {
  it("saves the PDF under the match file name", async () => {
    await downloadMatchPdf(makeMatch({}, makeScorecardRaw()));
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(saveMock).toHaveBeenCalledWith("ODI_no._1_England_vs_Australia.pdf");
  });

  it("makes no request to the API, only to the team logo files", async () => {
    const fetchMock = vi.fn(async (_url: unknown) => new Response("missing", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);
    await downloadMatchPdf(makeMatch({}, makeScorecardRaw()));
    expect(fetchMock).toHaveBeenCalled();
    for (const call of fetchMock.mock.calls) {
      const url = String(call[0]);
      expect(url).toContain("/team-logos/");
      expect(url).not.toContain("localhost:5001");
      expect(url).not.toContain("CricketMatch");
    }
  });
});

function stubLogoFetch(makeResponse: (url: string) => Response | Promise<Response>) {
  const fetchMock = vi.fn(async (url: unknown) => makeResponse(String(url)));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function makeImageResponse(contentType = "image/png"): Response {
  return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "content-type": contentType } });
}

describe("buildMatchPdf team logos", () => {
  it("fetches the logo of a known team from /team-logos/", async () => {
    const fetchMock = stubLogoFetch(() => makeImageResponse());
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    const urls = fetchMock.mock.calls.map((call) => decodeURIComponent(String(call[0])));
    expect(urls.some((url) => url.includes("/team-logos/England.png"))).toBe(true);
    expect(urls.some((url) => url.includes("/team-logos/Australia.png"))).toBe(true);
  });

  it("embeds the logos as PNG for .png files and does not draw the team names in the header cells", async () => {
    stubLogoFetch(() => makeImageResponse());
    await buildMatchPdf(makeMatch({}, makeScorecardRaw()));
    expect(addImageMock).toHaveBeenCalledTimes(2);
    for (const call of addImageMock.mock.calls) {
      expect(String(call[0])).toMatch(/^data:image\/png;base64,/);
      expect(call[1]).toBe("PNG");
    }
    const texts = getDrawnTexts();
    expect(texts).not.toContain("England");
    expect(texts).not.toContain("Australia");
  });

  it("embeds the logo as JPEG for .jpg files", async () => {
    const raw = makeScorecardRaw({
      team1: { ...makeScorecardRaw().team1, team: { name: "Bangladesh" } },
      team2: { ...makeScorecardRaw().team2, team: { name: "Sri Lanka" } },
    });
    stubLogoFetch(() => makeImageResponse("image/jpeg"));
    await buildMatchPdf(makeMatch({}, raw));
    expect(addImageMock).toHaveBeenCalledTimes(2);
    for (const call of addImageMock.mock.calls) {
      expect(call[1]).toBe("JPEG");
      expect(String(call[0])).toMatch(/^data:image\/jpeg;base64,/);
    }
  });

  it("makes no fetch and draws the name for a team with no logo file", async () => {
    const raw = makeScorecardRaw({
      team1: { ...makeScorecardRaw().team1, team: { name: "Made Up XI" } },
      team2: { ...makeScorecardRaw().team2, team: { name: "Another Made Up XI" } },
    });
    const fetchMock = stubLogoFetch(() => makeImageResponse());
    await buildMatchPdf(makeMatch({}, raw));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(addImageMock).not.toHaveBeenCalled();
    expect(getDrawnTexts()).toEqual(expect.arrayContaining(["Made Up XI", "Another Made Up XI"]));
  });

  it("draws the team name when the logo fetch returns 404", async () => {
    stubLogoFetch(() => new Response("missing", { status: 404, headers: { "content-type": "image/png" } }));
    await expect(buildMatchPdf(makeMatch({}, makeScorecardRaw()))).resolves.toBeDefined();
    expect(addImageMock).not.toHaveBeenCalled();
    expect(getDrawnTexts()).toEqual(expect.arrayContaining(["England", "Australia"]));
  });

  it("draws the team name when the logo fetch rejects", async () => {
    stubLogoFetch(() => Promise.reject(new Error("network down")));
    await expect(buildMatchPdf(makeMatch({}, makeScorecardRaw()))).resolves.toBeDefined();
    expect(addImageMock).not.toHaveBeenCalled();
    expect(getDrawnTexts()).toEqual(expect.arrayContaining(["England", "Australia"]));
  });

  it("draws the team name when the response is text/html", async () => {
    stubLogoFetch(() => new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }));
    await expect(buildMatchPdf(makeMatch({}, makeScorecardRaw()))).resolves.toBeDefined();
    expect(addImageMock).not.toHaveBeenCalled();
    expect(getDrawnTexts()).toEqual(expect.arrayContaining(["England", "Australia"]));
  });

  it("draws the team name when addImage throws", async () => {
    stubLogoFetch(() => makeImageResponse());
    addImageMock.mockImplementation(() => {
      throw new Error("bad image");
    });
    await expect(buildMatchPdf(makeMatch({}, makeScorecardRaw()))).resolves.toBeDefined();
    expect(getDrawnTexts()).toEqual(expect.arrayContaining(["England", "Australia"]));
  });
});
