import { pageCount, pageSlice } from "./paging";

describe("pageCount", () => {
  it("gives 1 page for 0 items", () => {
    expect(pageCount(0, 12)).toBe(1);
  });
  it("gives 84 pages for 1000 items at 12 per page", () => {
    expect(pageCount(1000, 12)).toBe(84);
  });
  it("does not add an extra page on exact multiples", () => {
    expect(pageCount(12, 12)).toBe(1);
    expect(pageCount(24, 12)).toBe(2);
  });
  it("adds a page for one item over a multiple", () => {
    expect(pageCount(13, 12)).toBe(2);
  });
});

describe("pageSlice", () => {
  const items = Array.from({ length: 30 }, (_, i) => i);

  it("returns the first page (zero-based)", () => {
    expect(pageSlice(items, 0, 12)).toEqual(items.slice(0, 12));
  });
  it("returns a middle page", () => {
    expect(pageSlice(items, 1, 12)).toEqual(items.slice(12, 24));
  });
  it("returns a shorter last page", () => {
    expect(pageSlice(items, 2, 12)).toEqual(items.slice(24, 30));
  });
  it("returns an empty array for empty input", () => {
    expect(pageSlice([], 0, 12)).toEqual([]);
  });
});
