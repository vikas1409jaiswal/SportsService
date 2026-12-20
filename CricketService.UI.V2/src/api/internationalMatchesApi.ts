import { API_BASE_URL } from "../apiConfig";
import type { CricketFormatSettings } from "../cricketFormats";

export interface InternationalMatch {
  matchUuid: string;
  /** Text like `ODI no. 1`; empty when the API sent none. */
  matchNumber?: string;
  matchDate: string;
  matchTitle: string;
  venue: string;
  result: string;
  /** The whole item as the API sent it. Checked only when a scorecard is opened. */
  rawMatch: unknown;
}

export interface BattingRow {
  batterName: string;
  dismissal: string;
  runs: number | null;
  balls: number | null;
  minutes: number | null;
  fours: number | null;
  sixes: number | null;
  strikeRate: number | null;
}

export interface BowlingRow {
  bowlerName: string;
  overs: number | null;
  maidens: number | null;
  runs: number | null;
  wickets: number | null;
  wides: number | null;
  noBalls: number | null;
  economy: number | null;
}

export interface InternationalInningsScorecard {
  teamName: string;
  batting: BattingRow[];
  bowling: BowlingRow[];
  extras: string;
  fallOfWickets: string[];
  didNotBat: string[];
}

export interface InternationalMatchScorecard {
  matchNumber: string;
  series: string;
  season: string;
  tossDecision: string;
  playerOfTheMatchName: string;
  umpires: string[];
  innings: InternationalInningsScorecard[];
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMatchListItem(value: unknown): value is UnknownRecord & Omit<InternationalMatch, "rawMatch" | "matchNumber"> {
  return (
    isRecord(value) &&
    typeof value.matchUuid === "string" &&
    typeof value.matchDate === "string" &&
    typeof value.matchTitle === "string" &&
    typeof value.venue === "string" &&
    typeof value.result === "string"
  );
}

/** Loads all matches of a format. A non-array body gives []; a malformed item throws. */
export async function fetchInternationalMatches(
  format: CricketFormatSettings,
  signal?: AbortSignal,
): Promise<InternationalMatch[]> {
  const response = await fetch(
    `${API_BASE_URL}/CricketMatch/internationalMatches?format=${format.apiId}`,
    { signal },
  );
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);

  const body: unknown = await response.json();
  if (!Array.isArray(body)) return [];
  if (!body.every(isMatchListItem)) throw new Error("Unexpected match data");

  return body.map((item) => ({
    matchUuid: item.matchUuid,
    matchNumber: readText(item, "matchNumber"),
    matchDate: item.matchDate,
    matchTitle: item.matchTitle,
    venue: item.venue,
    result: item.result,
    rawMatch: item,
  }));
}

// ---- Scorecard: checked only when a match is opened ----

function readText(record: UnknownRecord, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value : "";
}

/** A number, null when the API left it out (unknown), undefined when it holds something else. */
function readNumberOrMissing(record: UnknownRecord, key: string): number | null | undefined {
  const value = record[key];
  if (value === undefined || value === null) return null;
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function readPlayerName(record: UnknownRecord): string | null {
  const player = record.playerName;
  return isRecord(player) && typeof player.name === "string" ? player.name : null;
}

function readBattingRow(value: unknown): BattingRow | null {
  if (!isRecord(value)) return null;
  const batterName = readPlayerName(value);
  const runs = readNumberOrMissing(value, "runsScored");
  const balls = readNumberOrMissing(value, "ballsFaced");
  const minutes = readNumberOrMissing(value, "minutes");
  const fours = readNumberOrMissing(value, "fours");
  const sixes = readNumberOrMissing(value, "sixes");
  const strikeRate = readNumberOrMissing(value, "strikeRate");
  if (
    batterName === null ||
    typeof value.outStatus !== "string" ||
    runs === undefined ||
    balls === undefined ||
    minutes === undefined ||
    fours === undefined ||
    sixes === undefined ||
    strikeRate === undefined
  ) {
    return null;
  }
  return { batterName, dismissal: value.outStatus, runs, balls, minutes, fours, sixes, strikeRate };
}

function readBowlingRow(value: unknown): BowlingRow | null {
  if (!isRecord(value)) return null;
  const bowlerName = readPlayerName(value);
  const overs = readNumberOrMissing(value, "oversBowled");
  const maidens = readNumberOrMissing(value, "maidens");
  const runs = readNumberOrMissing(value, "runsConceded");
  const wickets = readNumberOrMissing(value, "wickets");
  const wides = readNumberOrMissing(value, "wideBall");
  const noBalls = readNumberOrMissing(value, "noBall");
  const economy = readNumberOrMissing(value, "economy");
  if (
    bowlerName === null ||
    overs === undefined ||
    maidens === undefined ||
    runs === undefined ||
    wickets === undefined ||
    wides === undefined ||
    noBalls === undefined ||
    economy === undefined
  ) {
    return null;
  }
  return { bowlerName, overs, maidens, runs, wickets, wides, noBalls, economy };
}

/** A missing or empty list is fine; a list with a bad row is not. */
function readRows<T>(value: unknown, readRow: (row: unknown) => T | null): T[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  const rows = value.map(readRow);
  return rows.every((row): row is T => row !== null) ? rows : null;
}

function readTextList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

function readPlayerNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) =>
    isRecord(entry) && typeof entry.name === "string" ? [entry.name] : [],
  );
}

function readInnings(value: unknown): InternationalInningsScorecard | null {
  if (!isRecord(value) || !isRecord(value.team)) return null;
  const teamName = readText(value.team, "name");
  const batting = readRows(value.battingScoreCard, readBattingRow);
  const bowling = readRows(value.bowlingScoreCard, readBowlingRow);
  if (batting === null || bowling === null) return null;
  return {
    teamName,
    batting,
    bowling,
    extras: typeof value.extras === "string" ? value.extras : "",
    fallOfWickets: readTextList(value.fallOfWickets),
    didNotBat: readPlayerNames(value.didNotBat),
  };
}

/** Reads the scorecard of one match. Returns null when the scorecard data is malformed. */
export function readMatchScorecard(match: InternationalMatch): InternationalMatchScorecard | null {
  const raw = match.rawMatch;
  if (!isRecord(raw)) return null;

  const firstInnings = readInnings(raw.team1);
  const secondInnings = readInnings(raw.team2);
  if (firstInnings === null || secondInnings === null) return null;

  const playerOfTheMatch = raw.playerOfTheMatch;
  return {
    matchNumber: readText(raw, "matchNumber"),
    series: readText(raw, "series"),
    season: readText(raw, "season"),
    tossDecision: readText(raw, "tossDecision"),
    playerOfTheMatchName: isRecord(playerOfTheMatch) ? readText(playerOfTheMatch, "playerName") : "",
    umpires: readTextList(raw.umpires),
    innings: [firstInnings, secondInnings],
  };
}

/** The cached list of one format; each format has its own key, so each is cached on its own. */
export function getMatchesQueryOptions(format: CricketFormatSettings) {
  return {
    queryKey: ["internationalMatches", API_BASE_URL, format.apiId] as const,
    queryFn: ({ signal }: { signal: AbortSignal }) => fetchInternationalMatches(format, signal),
  };
}
