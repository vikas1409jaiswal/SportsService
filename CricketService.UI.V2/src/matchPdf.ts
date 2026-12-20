import type { jsPDF } from "jspdf";
import type { CellHookData, UserOptions } from "jspdf-autotable";
import { readMatchScorecard, type InternationalInningsScorecard, type InternationalMatch, type InternationalMatchScorecard } from "./api/internationalMatchesApi";
import { TEAM_LOGO_FILES } from "./teamLogoFiles";
import { formatCount, getInningsOvers, getInningsTotalRuns, getInningsWickets } from "./scorecardMath";

// The layout and colours are ported from the server PDF: CricketService.Data/Utils/PDFHandlerExtensions.cs,
// MatchPDFHandler.cs, Helpers/BaseColorHelper.cs and Helpers/PageEventHelper.cs. Units are points (A4 portrait).
type Rgb = [number, number, number];

const COLORS = {
  navy: [16, 37, 66] as Rgb,
  steel: [38, 70, 120] as Rgb,
  gold: [201, 162, 39] as Rgb,
  goldTint: [252, 244, 214] as Rgb,
  burgundy: [140, 28, 48] as Rgb,
  ice: [243, 246, 251] as Rgb,
  mist: [224, 231, 242] as Rgb,
  notOutTint: [228, 243, 234] as Rgb,
  didNotBatTint: [238, 238, 238] as Rgb,
  border: [200, 208, 222] as Rgb,
  slate: [60, 70, 88] as Rgb,
  text: [24, 32, 48] as Rgb,
  white: [255, 255, 255] as Rgb,
};

const MARGIN_SIDE = 10;
const MARGIN_TOP = 10;
const HEADER_HEIGHT = 32;
const DETAILS_TOP = HEADER_HEIGHT + 14;
const ACCENT_HEIGHT = 3;
const MARGIN_BOTTOM = 25;
const COLUMN_GAP = 0;
const SECTION_GAP = 12;
const BATTER_ROW_HEIGHT = 28;
const SMALL_ROW_HEIGHT = 16;
const BAR_HEIGHT = 26;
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
  doc.setTextColor(...COLORS.navy);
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
  doc.setFillColor(...COLORS.gold);
  doc.rect(column.left, y + height - ACCENT_HEIGHT, column.width, ACCENT_HEIGHT, "F");
  doc.setTextColor(...COLORS.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(fontSize);
  doc.text(text, column.left + column.width / 2, y + (height - ACCENT_HEIGHT) / 2, { align: "center", baseline: "middle" });
  doc.setTextColor(...COLORS.text);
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
    startY: DETAILS_TOP,
    margin: { left: MARGIN_SIDE + logoWidth, right: MARGIN_SIDE + logoWidth },
    body: detailRows,
    theme: "grid",
    styles: { fontSize: 8, textColor: COLORS.text, lineColor: COLORS.border, lineWidth: 0.5, cellPadding: 4, valign: "middle" },
    columnStyles: {
      0: { fillColor: COLORS.navy, textColor: COLORS.white, fontStyle: "bold", cellWidth: (contentWidth - logoWidth * 2) / 4 },
      1: { fillColor: COLORS.ice },
    },
  });
  const endY = getLastTableEndY(doc);

  // Team logos (or the team names when a team has no logo) in the left and right cells, as on the server.
  if (scorecard) {
    const firstTeam = scorecard.innings[0]?.teamName ?? "";
    const secondTeam = scorecard.innings[1]?.teamName ?? "";
    const height = endY - (DETAILS_TOP);
    const boxHeight = Math.min(height, LOGO_BOX_HEIGHT);
    const boxY = DETAILS_TOP + (height - boxHeight) / 2;
    drawTeamLogo(doc, logos[0], firstTeam, { x: MARGIN_SIDE + 5, y: boxY, width: logoWidth - 10, height: boxHeight });
    drawTeamLogo(doc, logos[1], secondTeam, { x: pageWidth - MARGIN_SIDE - logoWidth + 5, y: boxY, width: logoWidth - 10, height: boxHeight });
  }
  return endY;
}

function styleBodyCell(data: CellHookData, fill: Rgb): void {
  data.cell.styles.fillColor = fill;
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
        { content: "Extras", styles: { fillColor: COLORS.mist, fontStyle: "bold" } },
        { content: String(getTotalExtras(innings.extras)), colSpan: lastColumnIndex, styles: { halign: "center", fillColor: COLORS.mist } },
      ],
      [
        { content: "Total", styles: { fillColor: COLORS.navy, textColor: COLORS.white, fontStyle: "bold" } },
        {
          content: `${getInningsTotalRuns(innings)}/${getInningsWickets(innings)} (${overs} overs)`,
          colSpan: lastColumnIndex,
          styles: { halign: "center", fillColor: COLORS.goldTint, fontStyle: "bold" },
        },
      ],
      [
        {
          content: `fall of wickets: ${innings.fallOfWickets.slice(0, FALL_OF_WICKETS_COUNT).join(", ")}`,
          colSpan: lastColumnIndex + 1,
          styles: { halign: "left", fontStyle: "italic", fontSize: 6.5, textColor: COLORS.slate, fillColor: COLORS.ice, cellPadding: 3 },
        },
      ],
    ],
    theme: "grid",
    styles: { fontSize: 7.5, textColor: COLORS.text, halign: "center", valign: "middle", lineColor: COLORS.border, lineWidth: 0.5, cellPadding: 2 },
    headStyles: { fillColor: COLORS.steel, textColor: COLORS.white, fontStyle: "bold", minCellHeight: SMALL_ROW_HEIGHT },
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
      if (rowStatus.isDidNotBat) styleBodyCell(data, COLORS.didNotBatTint);
      else if (rowStatus.isNotOut) styleBodyCell(data, COLORS.notOutTint);
      else styleBodyCell(data, data.row.index % 2 === 0 ? COLORS.white : COLORS.ice);
    },
    didDrawCell: (data) => {
      const rowStatus = rowStatuses[data.row.index];
      if (data.section !== "body" || data.column.index !== 0 || !rowStatus) return;
      const centerX = data.cell.x + data.cell.width / 2;
      doc.setTextColor(...COLORS.navy);
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.text(rowStatus.name, centerX, data.cell.y + data.cell.height / 2 - 2, { align: "center", baseline: "middle", maxWidth: data.cell.width - 4 });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...COLORS.slate);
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
    styles: { fontSize: 7.5, textColor: COLORS.text, halign: "center", valign: "middle", lineColor: COLORS.border, lineWidth: 0.5, cellPadding: 2, minCellHeight: SMALL_ROW_HEIGHT + 4 },
    headStyles: { fillColor: COLORS.steel, textColor: COLORS.white, fontStyle: "bold", minCellHeight: SMALL_ROW_HEIGHT },
    columnStyles: {
      0: { cellWidth: (column.width * 3) / 8, fontStyle: "bold", halign: "left", textColor: COLORS.navy },
    },
    didParseCell: (data) => {
      if (data.section !== "body") return;
      data.cell.styles.fillColor = data.row.index % 2 === 0 ? COLORS.white : COLORS.ice;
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
    doc.setFillColor(...COLORS.navy);
    doc.rect(0, 0, pageWidth, HEADER_HEIGHT, "F");
    doc.setFillColor(...COLORS.gold);
    doc.rect(0, HEADER_HEIGHT, pageWidth, ACCENT_HEIGHT, "F");
    doc.setTextColor(...COLORS.white);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Cricket Data", pageWidth - MARGIN_SIDE - 20, HEADER_HEIGHT / 2, { align: "right", baseline: "middle" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Owned By: Vikas Jaiswal", MARGIN_SIDE + 20, HEADER_HEIGHT / 2, { baseline: "middle" });

    doc.setFillColor(...COLORS.border);
    doc.rect(MARGIN_SIDE, pageHeight - MARGIN_BOTTOM - 4, pageWidth - MARGIN_SIDE * 2, 0.75, "F");
    doc.setTextColor(...COLORS.slate);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Page ${pageNumber} of ${pageCount}`, pageWidth / 2, pageHeight - MARGIN_BOTTOM + 8, { align: "center" });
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
      drawBar(doc, leftColumn, y, `${firstInnings.teamName} Batting Scoreboard`, COLORS.navy, 10, BAR_HEIGHT);
      drawBar(doc, rightColumn, y, `${secondInnings.teamName} Batting Scoreboard`, COLORS.navy, 10, BAR_HEIGHT);
      y += BAR_HEIGHT;
      const battingEndY = Math.max(
        drawBattingTable(doc, autoTable, firstInnings, getInningsOvers(firstInnings), leftColumn, y, pageWidth),
        drawBattingTable(doc, autoTable, secondInnings, getInningsOvers(secondInnings), rightColumn, y, pageWidth),
      );

      y = battingEndY + SECTION_GAP;
      drawBar(doc, leftColumn, y, `${secondInnings.teamName} Bowling Scoreboard`, COLORS.navy, 10, BAR_HEIGHT);
      drawBar(doc, rightColumn, y, `${firstInnings.teamName} Bowling Scoreboard`, COLORS.navy, 10, BAR_HEIGHT);
      y += BAR_HEIGHT;
      y = Math.max(
        drawBowlingTable(doc, autoTable, firstInnings, leftColumn, y, pageWidth),
        drawBowlingTable(doc, autoTable, secondInnings, rightColumn, y, pageWidth),
      );
      y += SECTION_GAP;
    }
  }

  drawBar(doc, { left: MARGIN_SIDE, width: contentWidth }, y, match.result, COLORS.burgundy, 13, 40);
  drawPageMarks(doc);
  return doc;
}

export async function downloadMatchPdf(match: InternationalMatch): Promise<void> {
  const doc = await buildMatchPdf(match);
  doc.save(getMatchPdfFileName(match));
}
