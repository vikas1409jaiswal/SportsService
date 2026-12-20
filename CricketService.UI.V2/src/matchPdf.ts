import type { jsPDF } from "jspdf";
import type { CellHookData, UserOptions } from "jspdf-autotable";
import { readMatchScorecard, type InternationalInningsScorecard, type InternationalMatch, type InternationalMatchScorecard } from "./api/internationalMatchesApi";
import { TEAM_LOGO_FILES } from "./teamLogoFiles";
import { formatCount, getInningsOvers, getInningsTotalRuns, getInningsWickets } from "./scorecardMath";

// The layout and colours are ported from the server PDF: CricketService.Data/Utils/PDFHandlerExtensions.cs,
// MatchPDFHandler.cs, Helpers/BaseColorHelper.cs and Helpers/PageEventHelper.cs. Units are points (A4 portrait).
type Rgb = [number, number, number];

const COLORS = {
  khaki: [234, 255, 128] as Rgb,
  peach: [255, 187, 153] as Rgb,
  lavender: [203, 204, 255] as Rgb,
  springBud: [204, 255, 153] as Rgb,
  blizzardBlue: [179, 229, 255] as Rgb,
  saffron: [255, 187, 51] as Rgb,
  ube: [204, 153, 255] as Rgb,
  cyan: [0, 255, 255] as Rgb,
  yellow: [255, 255, 0] as Rgb,
  lightGray: [192, 192, 192] as Rgb,
  blue: [0, 0, 255] as Rgb,
  red: [255, 0, 0] as Rgb,
  black: [0, 0, 0] as Rgb,
  white: [255, 255, 255] as Rgb,
};

const MARGIN_SIDE = 10;
const MARGIN_TOP = 10;
const MARGIN_BOTTOM = 25;
const COLUMN_GAP = 0;
const SECTION_GAP = 12;
const BATTER_ROW_HEIGHT = 30;
const SMALL_ROW_HEIGHT = 15;
const BAR_HEIGHT = 30;
const FALL_OF_WICKETS_COUNT = 10;
const LOGO_BOX_HEIGHT = 100;
const UNSAFE_FILE_NAME_CHARACTERS = /[\\/:*?"<>|\s]+/g;

type AutoTable = (doc: jsPDF, options: UserOptions) => void;

interface TeamLogo {
  dataUrl: string;
  format: "PNG" | "JPEG";
}

interface Column {
  left: number;
  width: number;
}

/** `<matchNumber>_<matchTitle>.pdf`; the date replaces a missing match number. */
export function getMatchPdfFileName(match: InternationalMatch): string {
  const prefix = match.matchNumber?.trim() ? match.matchNumber : match.matchDate;
  const baseName = `${prefix}_${match.matchTitle}`.replace(UNSAFE_FILE_NAME_CHARACTERS, "_");
  return `${baseName}.pdf`;
}

const BASE64_CHUNK_SIZE = 0x8000;

async function readBlobAsDataUrl(blob: Blob, mimeType: string): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + BASE64_CHUNK_SIZE));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

/** The logo image of a team from the app's own public/team-logos folder; null when there is none (the name is drawn instead). */
async function loadTeamLogo(teamName: string): Promise<TeamLogo | null> {
  const fileName = TEAM_LOGO_FILES[teamName];
  if (!fileName) return null;
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}team-logos/${encodeURIComponent(fileName)}`);
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) return null;
    const isPng = fileName.endsWith(".png");
    const dataUrl = await readBlobAsDataUrl(await response.blob(), isPng ? "image/png" : "image/jpeg");
    return { dataUrl, format: isPng ? "PNG" : "JPEG" };
  } catch {
    return null;
  }
}

function drawTeamLogo(doc: jsPDF, logo: TeamLogo | null, teamName: string, box: { x: number; y: number; width: number; height: number }): void {
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  if (logo) {
    try {
      const properties = doc.getImageProperties(logo.dataUrl);
      const scale = Math.min(box.width / properties.width, box.height / properties.height);
      const width = properties.width * scale;
      const height = properties.height * scale;
      doc.addImage(logo.dataUrl, logo.format, centerX - width / 2, centerY - height / 2, width, height);
      return;
    } catch {
      // An image jsPDF cannot read: draw the team name instead.
    }
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(teamName, centerX, centerY, { align: "center", baseline: "middle", maxWidth: box.width - 6 });
}

function getLastTableEndY(doc: jsPDF): number {
  const lastTable = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable;
  return lastTable?.finalY ?? MARGIN_TOP;
}

function getTotalExtras(extras: string): number {
  if (extras.includes("(")) {
    return (extras.match(/\d+/g) ?? []).reduce((total, digits) => total + Number(digits), 0);
  }
  const total = Number(extras);
  return Number.isFinite(total) ? total : 0;
}

function drawBar(doc: jsPDF, column: Column, y: number, text: string, fill: Rgb, fontSize: number, height: number): void {
  doc.setFillColor(...fill);
  doc.rect(column.left, y, column.width, height, "F");
  doc.setTextColor(...COLORS.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(fontSize);
  doc.text(text, column.left + column.width / 2, y + height / 2, { align: "center", baseline: "middle" });
  doc.setTextColor(...COLORS.black);
}

function drawMatchDetails(
  doc: jsPDF,
  autoTable: AutoTable,
  match: InternationalMatch,
  scorecard: InternationalMatchScorecard | null,
  logos: readonly [TeamLogo | null, TeamLogo | null],
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - MARGIN_SIDE * 2;
  const logoWidth = contentWidth / 6;
  const detailRows: [string, string][] = [
    ["Match Number", scorecard?.matchNumber || match.matchNumber || ""],
    ["Season", scorecard?.season ?? ""],
    ["Series", scorecard?.series ?? ""],
    ["Match Title", match.matchTitle],
    ["Result", match.result],
    ["Toss", scorecard?.tossDecision ?? ""],
    ["Venue", match.venue],
  ];
  if (scorecard?.playerOfTheMatchName) detailRows.push(["Player Of The Match", scorecard.playerOfTheMatchName]);

  autoTable(doc, {
    startY: MARGIN_TOP + 20,
    margin: { left: MARGIN_SIDE + logoWidth, right: MARGIN_SIDE + logoWidth },
    body: detailRows,
    theme: "grid",
    styles: { fontSize: 8, textColor: COLORS.black, lineColor: COLORS.black, lineWidth: 0.5 },
    columnStyles: {
      0: { fillColor: COLORS.ube, fontStyle: "bold", cellWidth: (contentWidth - logoWidth * 2) / 4 },
      1: { fillColor: COLORS.saffron },
    },
  });
  const endY = getLastTableEndY(doc);

  // Team logos (or the team names when a team has no logo) in the left and right cells, as on the server.
  if (scorecard) {
    const firstTeam = scorecard.innings[0]?.teamName ?? "";
    const secondTeam = scorecard.innings[1]?.teamName ?? "";
    const height = endY - (MARGIN_TOP + 20);
    const boxHeight = Math.min(height, LOGO_BOX_HEIGHT);
    const boxY = MARGIN_TOP + 20 + (height - boxHeight) / 2;
    drawTeamLogo(doc, logos[0], firstTeam, { x: MARGIN_SIDE + 5, y: boxY, width: logoWidth - 10, height: boxHeight });
    drawTeamLogo(doc, logos[1], secondTeam, { x: pageWidth - MARGIN_SIDE - logoWidth + 5, y: boxY, width: logoWidth - 10, height: boxHeight });
  }
  return endY;
}

function styleBodyCell(data: CellHookData, fill: Rgb, frame: Rgb): void {
  data.cell.styles.fillColor = fill;
  data.cell.styles.lineColor = frame;
  data.cell.styles.lineWidth = 2;
}

function drawBattingTable(doc: jsPDF, autoTable: AutoTable, innings: InternationalInningsScorecard, overs: string, column: Column, startY: number, pageWidth: number): number {
  const rowStatuses: { name: string; status: string; isNotOut: boolean; isDidNotBat: boolean }[] = [
    ...innings.batting.map((row) => ({
      name: row.batterName,
      status: row.dismissal,
      isNotOut: row.dismissal.includes("not out"),
      isDidNotBat: false,
    })),
    ...innings.didNotBat.map((name) => ({ name, status: "did not bat", isNotOut: false, isDidNotBat: true })),
  ];
  const batterBody = [
    ...innings.batting.map((row) => ["", formatCount(row.runs), formatCount(row.balls), formatCount(row.fours), formatCount(row.sixes)]),
    ...innings.didNotBat.map(() => ["", "-", "-", "-", "-"]),
  ];
  const lastColumnIndex = 4;

  autoTable(doc, {
    startY,
    margin: { left: column.left, right: pageWidth - column.left - column.width },
    tableWidth: column.width,
    head: [["Player Name", "Runs", "Balls", "4s", "6s"]],
    body: [
      ...batterBody,
      [
        { content: "Extras", styles: { fillColor: COLORS.lavender } },
        { content: String(getTotalExtras(innings.extras)), colSpan: lastColumnIndex, styles: { halign: "center" } },
      ],
      [
        { content: "Total", styles: { fillColor: COLORS.blue, textColor: COLORS.white } },
        {
          content: `${getInningsTotalRuns(innings)}/${getInningsWickets(innings)} (${overs} overs)`,
          colSpan: lastColumnIndex,
          styles: { halign: "center", fillColor: COLORS.peach },
        },
      ],
      [
        {
          content: `fall of wickets: ${innings.fallOfWickets.slice(0, FALL_OF_WICKETS_COUNT).join(", ")}`,
          colSpan: lastColumnIndex + 1,
          styles: { halign: "left" },
        },
      ],
    ],
    theme: "grid",
    styles: { fontSize: 6, textColor: COLORS.black, halign: "center", valign: "middle", lineColor: COLORS.white, lineWidth: 2, cellPadding: 1 },
    headStyles: { fillColor: COLORS.khaki, textColor: COLORS.black, minCellHeight: SMALL_ROW_HEIGHT, lineWidth: 2 },
    columnStyles: {
      0: { cellWidth: (column.width * 5) / 8.5 },
      1: { cellWidth: (column.width * 1) / 8.5, fontStyle: "bold" },
      2: { cellWidth: (column.width * 1) / 8.5 },
      3: { cellWidth: (column.width * 0.75) / 8.5 },
      4: { cellWidth: (column.width * 0.75) / 8.5 },
    },
    didParseCell: (data) => {
      if (data.section !== "body") return;
      const rowStatus = rowStatuses[data.row.index];
      if (!rowStatus) return;
      data.cell.styles.minCellHeight = BATTER_ROW_HEIGHT;
      const frame = rowStatus.isNotOut ? COLORS.lightGray : COLORS.white;
      if (data.column.index === 0) styleBodyCell(data, rowStatus.isDidNotBat ? COLORS.yellow : COLORS.cyan, frame);
      else styleBodyCell(data, COLORS.springBud, frame);
    },
    didDrawCell: (data) => {
      const rowStatus = rowStatuses[data.row.index];
      if (data.section !== "body" || data.column.index !== 0 || !rowStatus) return;
      const centerX = data.cell.x + data.cell.width / 2;
      doc.setTextColor(...COLORS.black);
      doc.setFontSize(6);
      doc.setFont("helvetica", "bold");
      doc.text(rowStatus.name, centerX, data.cell.y + data.cell.height / 2 - 2, { align: "center", baseline: "middle", maxWidth: data.cell.width - 4 });
      doc.setFont("helvetica", "normal");
      doc.text(rowStatus.status, centerX, data.cell.y + data.cell.height / 2 + 5, { align: "center", baseline: "middle", maxWidth: data.cell.width - 4 });
    },
  });
  return getLastTableEndY(doc);
}

function drawBowlingTable(doc: jsPDF, autoTable: AutoTable, innings: InternationalInningsScorecard, column: Column, startY: number, pageWidth: number): number {
  autoTable(doc, {
    startY,
    margin: { left: column.left, right: pageWidth - column.left - column.width },
    tableWidth: column.width,
    head: [["Player Name", "Wickets", "Overs", "Runs", "WB", "NB"]],
    body: innings.bowling.map((row) => [
      row.bowlerName,
      formatCount(row.wickets),
      formatCount(row.overs),
      formatCount(row.runs),
      formatCount(row.wides),
      formatCount(row.noBalls),
    ]),
    theme: "grid",
    styles: { fontSize: 6, textColor: COLORS.black, halign: "center", valign: "middle", lineColor: COLORS.white, lineWidth: 2, cellPadding: 1, minCellHeight: SMALL_ROW_HEIGHT },
    headStyles: { fillColor: COLORS.peach, textColor: COLORS.black },
    columnStyles: {
      0: { cellWidth: (column.width * 3) / 8, fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.section !== "body") return;
      data.cell.styles.fillColor = data.column.index === 0 ? COLORS.white : COLORS.blizzardBlue;
      if (data.column.index === 1) data.cell.styles.fontStyle = "bold";
    },
  });
  return getLastTableEndY(doc);
}

function drawPageMarks(doc: jsPDF): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageCount = doc.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
    doc.setPage(pageNumber);
    doc.setTextColor(...COLORS.black);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.text("Owned By: Vikas Jaiswal", MARGIN_SIDE + 20, MARGIN_TOP + 8);
    doc.text("Cricket Data", pageWidth - MARGIN_SIDE - 20, MARGIN_TOP + 8, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(`Page ${pageNumber} of ${pageCount}`, pageWidth / 2, pageHeight - MARGIN_BOTTOM + 5, { align: "center" });
  }
}

/** Builds the PDF of one match. jsPDF is loaded here, on first use, so it stays out of the main bundle. */
export async function buildMatchPdf(match: InternationalMatch): Promise<jsPDF> {
  const [{ jsPDF: JsPdf }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new JsPdf({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - MARGIN_SIDE * 2;
  const scorecard = readMatchScorecard(match);

  const logos = await Promise.all([
    loadTeamLogo(scorecard?.innings[0]?.teamName ?? ""),
    loadTeamLogo(scorecard?.innings[1]?.teamName ?? ""),
  ]);
  let y = drawMatchDetails(doc, autoTable, match, scorecard, [logos[0], logos[1]]) + SECTION_GAP;

  if (scorecard) {
    const columnWidth = (contentWidth - COLUMN_GAP) / 2;
    const leftColumn: Column = { left: MARGIN_SIDE, width: columnWidth };
    const rightColumn: Column = { left: MARGIN_SIDE + columnWidth + COLUMN_GAP, width: columnWidth };
    const [firstInnings, secondInnings] = scorecard.innings;
    if (firstInnings && secondInnings) {
      drawBar(doc, leftColumn, y, `${firstInnings.teamName} Batting Scoreboard`, COLORS.black, 9, BAR_HEIGHT);
      drawBar(doc, rightColumn, y, `${secondInnings.teamName} Batting Scoreboard`, COLORS.black, 9, BAR_HEIGHT);
      y += BAR_HEIGHT;
      const battingEndY = Math.max(
        drawBattingTable(doc, autoTable, firstInnings, getInningsOvers(firstInnings), leftColumn, y, pageWidth),
        drawBattingTable(doc, autoTable, secondInnings, getInningsOvers(secondInnings), rightColumn, y, pageWidth),
      );

      y = battingEndY + SECTION_GAP;
      drawBar(doc, leftColumn, y, `${secondInnings.teamName} Bowling Scoreboard`, COLORS.black, 9, BAR_HEIGHT);
      drawBar(doc, rightColumn, y, `${firstInnings.teamName} Bowling Scoreboard`, COLORS.black, 9, BAR_HEIGHT);
      y += BAR_HEIGHT;
      y = Math.max(
        drawBowlingTable(doc, autoTable, firstInnings, leftColumn, y, pageWidth),
        drawBowlingTable(doc, autoTable, secondInnings, rightColumn, y, pageWidth),
      );
      y += SECTION_GAP;
    }
  }

  drawBar(doc, { left: MARGIN_SIDE, width: contentWidth }, y, match.result, COLORS.red, 12, 36);
  drawPageMarks(doc);
  return doc;
}

export async function downloadMatchPdf(match: InternationalMatch): Promise<void> {
  const doc = await buildMatchPdf(match);
  doc.save(getMatchPdfFileName(match));
}
