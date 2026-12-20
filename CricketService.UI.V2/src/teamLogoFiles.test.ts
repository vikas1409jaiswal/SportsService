import { TEAM_LOGO_FILES } from "./teamLogoFiles";

const logoFilePaths = Object.keys(import.meta.glob("../public/team-logos/*"));

describe("TEAM_LOGO_FILES", () => {
  it("finds the logo folder", () => {
    expect(logoFilePaths.length).toBeGreaterThan(0);
  });

  it("has a file in public/team-logos for every team name", () => {
    const missingFiles = Object.values(TEAM_LOGO_FILES).filter(
      (fileName) => !logoFilePaths.includes(`../public/team-logos/${fileName}`),
    );
    expect(missingFiles).toEqual([]);
  });

  it("includes the teams added for T20I", () => {
    for (const teamName of ["Bahrain", "Kuwait", "Maldives", "Philippines", "Qatar", "Saudi Arabia"]) {
      expect(TEAM_LOGO_FILES).toHaveProperty(teamName);
    }
  });
});
