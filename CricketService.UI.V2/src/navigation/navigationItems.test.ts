import {
  CRICKET_RECORDS_ADDRESS,
  DEFAULT_ADDRESS,
  NAVIGATION_ENTRIES,
  ODI_MATCHES_ADDRESS,
  getAllNavigationLinks,
  isKnownAddress,
} from "./navigationItems";

describe("navigationItems", () => {
  it("lists the Cricket Matches group first, then the Cricket Records group, two links each", () => {
    expect(NAVIGATION_ENTRIES).toEqual([
      {
        kind: "group",
        group: {
          label: "Cricket Matches",
          links: [
            { label: "One Day International", address: "#/matches/odi" },
            { label: "T20 International", address: "#/matches/t20i" },
          ],
        },
      },
      {
        kind: "group",
        group: {
          label: "Cricket Records",
          links: [
            { label: "One Day International Records", address: "#/records" },
            { label: "T20 International Records", address: "#/records/t20i" },
          ],
        },
      },
    ]);
  });

  it("uses the ODI address as the default", () => {
    expect(DEFAULT_ADDRESS).toBe("#/matches/odi");
    expect(ODI_MATCHES_ADDRESS).toBe("#/matches/odi");
    expect(CRICKET_RECORDS_ADDRESS).toBe("#/records");
  });

  it("returns every link, including those inside groups, in order", () => {
    expect(getAllNavigationLinks().map((link) => link.address)).toEqual([
      "#/matches/odi",
      "#/matches/t20i",
      "#/records",
      "#/records/t20i",
    ]);
  });

  it("knows the four addresses and rejects others", () => {
    expect(isKnownAddress("#/matches/odi")).toBe(true);
    expect(isKnownAddress("#/matches/t20i")).toBe(true);
    expect(isKnownAddress("#/records")).toBe(true);
    expect(isKnownAddress("#/records/t20i")).toBe(true);
    expect(isKnownAddress("")).toBe(false);
    expect(isKnownAddress("#/unknown")).toBe(false);
    expect(isKnownAddress("#/records/")).toBe(false);
    expect(isKnownAddress("#/records/odi")).toBe(false);
    expect(isKnownAddress("/records")).toBe(false);
  });
});
