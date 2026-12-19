# 01: ODI matches list

Branch: `feature/matches-list`

## Overview

The first page of V2: a table of ODI international matches, the same content as `CricketMatchesTable` in V1
(`CricketService.UI.V1/src/feature-components/cricket-matches-analysis/`). This feature also creates the V2
app itself (project setup), since nothing exists yet.

## Depends on

- `CricketService.Api` running on `http://localhost:5001` with ODI matches seeded (database
  `limited_over_international_matches`).
- The API allows cross-origin calls only from `http://localhost:44440` (`CricketService.Api/StartUp.cs`,
  policy `AllowFrontend`). So the V2 dev server must run on port 44440. V1 uses the same port, so only one can
  run at a time.

## API used

`GET http://localhost:5001/CricketMatch/internationalMatches?format=2`

- `format` is required. `2` is `ODI` (enum: 0 T20I, 1 WT20I, 2 ODI, 3 WODI, 4 TestCricket, 5 Twenty20).
- Response: `200`, a JSON array, oldest match first. Checked against the live API: 1000 items today.
- Fields this feature uses, all strings:

  | Field | Example |
  | --- | --- |
  | `matchUuid` | `090df16a-e4b0-4e1d-a6d4-7ff16db560e1` |
  | `matchDate` | `Jan 05 1971` |
  | `matchTitle` | `England vs Australia` |
  | `venue` | `Melbourne Cricket Ground` |
  | `result` | `Australia won by 5 wickets (with 42 balls remaining)` |

- Each item also has scorecards, teams, series and more. This feature ignores them.
- The response is large (about 8.7 MB for 1000 matches) because it includes the scorecards. The API has no
  paging or lighter list endpoint; this feature does not change the API.

## Requirements

1. A TypeScript (strict) React app in `CricketService.UI.V2/` that starts with one command and serves on
   `http://localhost:44440`.
2. The page loads the matches from the API above when it opens.
3. While loading it shows `Loading...`. If the request fails or returns a non-200 status, it shows
   `Error loading matches.`
4. When loaded it shows the heading `ODI International Matches` and a table with the columns
   `Date`, `Match`, `Venue`, `Result`, filled from `matchDate`, `matchTitle`, `venue`, `result`. Rows keep
   the API order.
5. The table shows 12 rows per page. Controls, in this order: `First`, `Prev`, the text
   `Page X of Y`, `Next`, `Last`.
6. `First` and `Prev` are disabled on the first page; `Next` and `Last` are disabled on the last page.
7. If the response is an empty array, or not an array, the table body shows `No data found.`
8. The API address is one constant in one place, not repeated in components.
9. The page works on desktop and phone-sized screens (the table scrolls sideways if it does not fit).

## Files to change or create

All under `CricketService.UI.V2/`:
- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`: project setup
- `src/`: the app (entry, the matches page, the API call, the table) and its tests (`*.test.tsx`)
- `CLAUDE.md`: fill in the Commands and Layout sections

## New dependencies

Installed from npm, in `CricketService.UI.V2/` only:
- `react`, `react-dom`
- Development: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`,
  `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`

No data-fetching library, no table library, no CSS framework: plain `fetch` and plain CSS. Paging is done in
the app, because the API returns everything at once.

## Rules

- TypeScript strict, no `any`.
- Check the API response before using it (an array of objects with the five string fields); do not trust it.
- Do not copy code or styles from V1. Same content, own implementation.
- Do not change the API or the database.

## Out of scope

- Other formats (T20I, Test, women's), filters, sorting, search, a click-through to a match page.
- Routing, a menu, a home page.
- Server-side paging or a lighter API endpoint (would need an API change; worth a later spec because of the
  8.7 MB response).
- Production build and hosting.

## Definition of done

- [ ] `npm install` and the start command run the app on `http://localhost:44440` with no errors.
- [ ] With the API running, the page shows the heading and the table with 12 rows on page 1 and the first row
      is `Jan 05 1971`, `England vs Australia`, `Melbourne Cricket Ground`.
- [ ] `Page 1 of 84` is shown for the current 1000 matches; `Next`, `Prev`, `First`, `Last` work and the
      disabled states match requirement 6.
- [ ] With the API stopped, the page shows `Error loading matches.`
- [ ] A loading message shows before the data arrives.
- [ ] Empty and non-array responses show `No data found.` (checked by test).
- [ ] No browser console errors (including CORS) on load.
- [ ] Type-check, tests and build pass.
