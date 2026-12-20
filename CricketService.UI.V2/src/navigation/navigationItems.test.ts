import {
  CRICKET_RECORDS_ADDRESS,
  DEFAULT_ADDRESS,
  NAVIGATION_ENTRIES,
  ODI_MATCHES_ADDRESS,
  getAllNavigationLinks,
  isKnownAddress,
} from "./navigationItems";

describe("navigationItems", () => {
  it("lists the Cricket Matches group first, then the Cricket Records group", () => {
    expect(NAVIGATION_ENTRIES).toHaveLength(2);
    const [groupEntry, linkEntry] = NAVIGATION_ENTRIES;
    expect(groupEntry).toEqual({
      kind: "group",
      group: {
        label: "Cricket Matches",
        links: [{ label: "One Day International", address: "#/matches/odi" }],
      },
    });
    expect(linkEntry).toEqual({ kind: "link", link: { label: "Cricket Records", address: "#/records" } });
  });

  it("uses the ODI address as the default", () => {
    expect(DEFAULT_ADDRESS).toBe("#/matches/odi");
    expect(ODI_MATCHES_ADDRESS).toBe("#/matches/odi");
    expect(CRICKET_RECORDS_ADDRESS).toBe("#/records");
  });

  it("returns every link, including those inside groups, in order", () => {
    expect(getAllNavigationLinks().map((link) => link.address)).toEqual(["#/matches/odi", "#/records"]);
  });

  it("knows the two addresses and rejects others", () => {
    expect(isKnownAddress("#/matches/odi")).toBe(true);
    expect(isKnownAddress("#/records")).toBe(true);
    expect(isKnownAddress("")).toBe(false);
    expect(isKnownAddress("#/unknown")).toBe(false);
    expect(isKnownAddress("#/records/")).toBe(false);
    expect(isKnownAddress("/records")).toBe(false);
  });
});
