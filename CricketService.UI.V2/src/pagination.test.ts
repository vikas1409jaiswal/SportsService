import { getPageCount, getPageItems } from "./pagination";

describe("getPageCount", () => {
  it("gives 1 page for 0 items", () => {
    expect(getPageCount(0, 12)).toBe(1);
  });
  it("gives 84 pages for 1000 items at 12 per page", () => {
    expect(getPageCount(1000, 12)).toBe(84);
  });
  it("does not add an extra page on exact multiples", () => {
    expect(getPageCount(12, 12)).toBe(1);
    expect(getPageCount(24, 12)).toBe(2);
  });
  it("adds a page for one item over a multiple", () => {
    expect(getPageCount(13, 12)).toBe(2);
  });
});

describe("getPageItems", () => {
  const items = Array.from({ length: 30 }, (_, i) => i);

  it("returns the first page (zero-based)", () => {
    expect(getPageItems(items, 0, 12)).toEqual(items.slice(0, 12));
  });
  it("returns a middle page", () => {
    expect(getPageItems(items, 1, 12)).toEqual(items.slice(12, 24));
  });
  it("returns a shorter last page", () => {
    expect(getPageItems(items, 2, 12)).toEqual(items.slice(24, 30));
  });
  it("returns an empty array for empty input", () => {
    expect(getPageItems([], 0, 12)).toEqual([]);
  });
});
