import { API_BASE_URL } from "../apiConfig";

export interface OdiMatch {
  matchUuid: string;
  matchDate: string;
  matchTitle: string;
  venue: string;
  result: string;
}

const ODI_FORMAT_ID = 2;

function isMatch(value: unknown): value is OdiMatch {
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
export async function fetchOdiMatches(signal?: AbortSignal): Promise<OdiMatch[]> {
  const response = await fetch(
    `${API_BASE_URL}/CricketMatch/internationalMatches?format=${ODI_FORMAT_ID}`,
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
