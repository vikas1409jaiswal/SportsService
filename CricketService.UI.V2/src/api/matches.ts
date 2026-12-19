import { API_BASE_URL } from "../config";

export interface Match {
  matchUuid: string;
  matchDate: string;
  matchTitle: string;
  venue: string;
  result: string;
}

const ODI_FORMAT = 2;

function isMatch(value: unknown): value is Match {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.matchUuid === "string" &&
    typeof item.matchDate === "string" &&
    typeof item.matchTitle === "string" &&
    typeof item.venue === "string" &&
    typeof item.result === "string"
  );
}

/** Loads all ODI matches. A non-array body gives []; a malformed item throws. */
export async function fetchOdiMatches(signal?: AbortSignal): Promise<Match[]> {
  const response = await fetch(
    `${API_BASE_URL}/CricketMatch/internationalMatches?format=${ODI_FORMAT}`,
    { signal },
  );
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);

  const body: unknown = await response.json();
  if (!Array.isArray(body)) return [];
  if (!body.every(isMatch)) throw new Error("Unexpected match data");

  return body.map(({ matchUuid, matchDate, matchTitle, venue, result }) => ({
    matchUuid,
    matchDate,
    matchTitle,
    venue,
    result,
  }));
}
