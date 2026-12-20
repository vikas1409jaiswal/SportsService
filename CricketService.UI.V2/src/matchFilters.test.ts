import type { InternationalMatch } from "./api/internationalMatchesApi";
import { EMPTY_MATCH_FILTERS, filterMatches, getFilterOptions } from "./matchFilters";

function makeMatch(number: number, title: string, date: string, venue: string): InternationalMatch {
  return { matchUuid: `u${number}`, matchNumber: `ODI no. ${number}`, matchDate: date, matchTitle: title, venue, result: "", rawMatch: {} };
}

const matches = [
  makeMatch(1, "England vs Australia", "Jan 05 1971", "Melbourne Cricket Ground"),
  makeMatch(2, "India vs England", "Jul 13 1974", "Headingley"),
  makeMatch(3, "Australia vs India", "Jan 05 1975", "Lord's"),
];

describe("filterMatches", () => {
  it("returns everything with empty filters", () => {
    expect(filterMatches(matches, EMPTY_MATCH_FILTERS)).toHaveLength(3);
  });
  it("filters by team 1 and team 2 by position", () => {
    expect(filterMatches(matches, { ...EMPTY_MATCH_FILTERS, team1: "England" })).toEqual([matches[0]]);
    expect(filterMatches(matches, { ...EMPTY_MATCH_FILTERS, team2: "England" })).toEqual([matches[1]]);
  });
  it("filters by year", () => {
    expect(filterMatches(matches, { ...EMPTY_MATCH_FILTERS, year: "1975" })).toEqual([matches[2]]);
  });
  it("filters by match number range, either end optional", () => {
    expect(filterMatches(matches, { ...EMPTY_MATCH_FILTERS, numberFrom: "2", numberTo: "3" })).toEqual([matches[1], matches[2]]);
    expect(filterMatches(matches, { ...EMPTY_MATCH_FILTERS, numberTo: "1" })).toEqual([matches[0]]);
  });
  it("filters by venue text ignoring case", () => {
    expect(filterMatches(matches, { ...EMPTY_MATCH_FILTERS, venue: "lord" })).toEqual([matches[2]]);
  });
  it("lists sorted teams and newest year first", () => {
    expect(getFilterOptions(matches)).toEqual({
      teams: ["Australia", "England", "India"],
      years: ["1975", "1974", "1971"],
    });
  });
});
