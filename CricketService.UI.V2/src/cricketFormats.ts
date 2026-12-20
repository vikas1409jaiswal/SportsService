/** Everything that differs between the formats shown by the shared matches and records pages. */
export interface CricketFormatSettings {
  /** Value of the `format` query of the API (the API's CricketFormat enum). */
  apiId: number;
  matchesAddress: string;
  recordsAddress: string;
  matchesLinkLabel: string;
  recordsLinkLabel: string;
  matchesTitle: string;
  recordsTitle: string;
  numberColumnLabel: string;
}

export const ODI_FORMAT: CricketFormatSettings = {
  apiId: 2,
  matchesAddress: "#/matches/odi",
  recordsAddress: "#/records",
  matchesLinkLabel: "One Day International",
  recordsLinkLabel: "One Day International Records",
  matchesTitle: "ODI International Matches",
  recordsTitle: "Cricket Records",
  numberColumnLabel: "ODI No.",
};

export const T20I_FORMAT: CricketFormatSettings = {
  apiId: 0,
  matchesAddress: "#/matches/t20i",
  recordsAddress: "#/records/t20i",
  matchesLinkLabel: "T20 International",
  recordsLinkLabel: "T20 International Records",
  matchesTitle: "T20 International Matches",
  recordsTitle: "T20 International Records",
  numberColumnLabel: "T20I No.",
};

/** In sidebar order. A new format is one more entry here. */
export const CRICKET_FORMATS: readonly CricketFormatSettings[] = [ODI_FORMAT, T20I_FORMAT];
