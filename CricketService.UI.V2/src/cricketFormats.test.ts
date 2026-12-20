import { CRICKET_FORMATS, ODI_FORMAT, T20I_FORMAT } from "./cricketFormats";

describe("cricketFormats", () => {
  it("lists ODI first, then T20I", () => {
    expect(CRICKET_FORMATS).toEqual([ODI_FORMAT, T20I_FORMAT]);
  });

  it("uses the API ids 2 for ODI and 0 for T20I", () => {
    expect(ODI_FORMAT.apiId).toBe(2);
    expect(T20I_FORMAT.apiId).toBe(0);
  });

  it("keeps the ODI texts and addresses", () => {
    expect(ODI_FORMAT).toMatchObject({
      matchesAddress: "#/matches/odi",
      recordsAddress: "#/records",
      matchesLinkLabel: "One Day International",
      recordsLinkLabel: "One Day International Records",
      matchesTitle: "ODI International Matches",
      recordsTitle: "Cricket Records",
      numberColumnLabel: "ODI No.",
    });
  });

  it("has the T20I texts and addresses", () => {
    expect(T20I_FORMAT).toMatchObject({
      matchesAddress: "#/matches/t20i",
      recordsAddress: "#/records/t20i",
      matchesLinkLabel: "T20 International",
      recordsLinkLabel: "T20 International Records",
      matchesTitle: "T20 International Matches",
      recordsTitle: "T20 International Records",
      numberColumnLabel: "T20I No.",
    });
  });

  it("has no repeated API id or address", () => {
    const apiIds = CRICKET_FORMATS.map((format) => format.apiId);
    const addresses = CRICKET_FORMATS.flatMap((format) => [format.matchesAddress, format.recordsAddress]);
    expect(new Set(apiIds).size).toBe(apiIds.length);
    expect(new Set(addresses).size).toBe(addresses.length);
  });
});
