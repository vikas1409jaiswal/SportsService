# 03: Left sidebar navigation

Branch: `feature/sidebar-navigation`

## Overview

Add an app layout with a left sidebar. The sidebar has these tabs for now:

- `Cricket Matches` (a group) containing `One Day International`
- `Cricket Records`

`One Day International` shows the existing ODI matches page (specs 01 and 02). `Cricket Records` shows a
placeholder page: the tab exists now and its content comes in a later spec.

## Depends on

- 01 and 02, merged.
- Naming rules in `CLAUDE.md`.

## API used

None new. The ODI matches page keeps using `GET /CricketMatch/internationalMatches?format=2`. The Records page
makes no request.

The matches request is large (about 46 MB and 12 s for 4932 matches), so switching tabs must not repeat it
(requirement 11).

## Requirements

### Layout
1. The app has a top header bar with the text `Cricket Service`, a left sidebar below it, and the page content
   to the right of the sidebar. The header and the sidebar stay visible while the page content scrolls.
2. Each page shows its own title as an `<h1>` at the top of the content area: `ODI International Matches` on
   the ODI page, `Cricket Records` on the Records page. The `<h1>` is no longer inside the header bar.
3. The sidebar is a `<nav>` landmark with the accessible name `Main`.

### Tabs
4. The sidebar items are, in this order:
   - a group button `Cricket Matches` that expands and collapses a list; inside it a link
     `One Day International`;
   - a link `Cricket Records`.
5. The group starts expanded. Clicking the group button, or pressing `Enter` or `Space` on it, toggles it. The
   button has `aria-expanded` set to `true` or `false`. When collapsed, its link is not shown. Its state is kept
   while the app is open.
6. The links are real links (`<a href>`) so they work with the keyboard and can be opened in a new tab.
   Their addresses are `#/matches/odi` and `#/records`.
7. Clicking a link shows its page without reloading the browser page.
8. The link of the current page is highlighted and has `aria-current="page"`. The group button is also
   highlighted while one of its links is current. Only one link is current at a time.
9. Opening the app with no hash, or a hash that is not one of the two addresses, shows the ODI page and
   changes the address to `#/matches/odi`.
10. Reloading the browser page, and the browser back and forward buttons, keep the right tab.
11. Switching from the ODI tab to another tab and back does not request the matches again and keeps the
    list's page (go to page 3, switch tab, switch back: still page 3). While the matches are still loading
    when you leave, it keeps loading and shows the result when you come back.

### Pages
12. `Cricket Records` shows the title `Cricket Records` and the text `Records are coming soon.` inside the same
    card style as the ODI page. It makes no API request.
13. The ODI page is unchanged apart from the title moving out of the header bar (requirement 2): its table,
    paging and scorecard dialog work as in specs 01 and 02.
14. The scorecard dialog still covers the whole screen, including the header and the sidebar, and still
    locks the page behind it.

### Small screens and look
15. At 768 px wide or more, the sidebar is always visible and 240 px wide.
16. Below 768 px the sidebar is hidden and the header bar shows a `Menu` button (with `aria-expanded` and
    `aria-controls` pointing at the sidebar). Pressing it shows the sidebar over the content. The sidebar closes
    when a link is chosen, when `Escape` is pressed, and when the `Menu` button is pressed again. At 320 px wide
    the page itself has no horizontal scroll.
17. The sidebar uses the existing colour variables from `styles.css`, with text contrast of at least 4.5:1 for
    normal, current and hover states. Items have hover, focus-visible and current styles, and the keyboard can
    reach everything in a sensible order (the `Menu` button, the group button, the links, then the content).

## Files to change or create

All under `CricketService.UI.V2/`:
- `src/App.tsx`: shows the layout and the current page
- New: `src/components/AppShell.tsx` (header, sidebar slot, content), `src/components/SidebarNav.tsx`
- New: `src/navigation/navigationItems.ts` (the tabs as data: label, address, group) and
  `src/navigation/useHashRoute.ts` (current address, with the default and unknown-address rules)
- New: `src/CricketRecordsPage.tsx`
- `src/OdiMatchesPage.tsx`: the title moves into the content area; the matches must survive a tab switch
  (how is decided in the plan)
- `src/styles.css`: layout and sidebar styles
- Tests next to each file; update the existing `OdiMatchesPage` tests for the moved title
- `CLAUDE.md`: Layout

## New dependencies

None. Routing is done with the address hash and a small hook of our own, so no router library.

## Rules

- Follow the Naming section of `CLAUDE.md`.
- The tabs are data in one file; adding a tab later means adding one entry there plus its page.
- TypeScript strict, no `any`.
- Do not change the API or the database.

## Out of scope

- Content for `Cricket Records`.
- Other formats (T20I, Test, women's) and other groups.
- Icons, a collapsed icon-only sidebar, a user menu, search, dark theme.
- A router library, nested routes, page transitions, saving the group state across reloads.
- Fixing the size of the matches request (a lighter API endpoint is separate work).

## Definition of done

- [ ] The sidebar shows `Cricket Matches` (expanded) with `One Day International` inside, and `Cricket Records`,
      left of the content, under a header bar with `Cricket Service`.
- [ ] Clicking each link changes the page and the address hash; the current link is highlighted and has
      `aria-current="page"`.
- [ ] A fresh open with no hash lands on the ODI matches page with `#/matches/odi`; an unknown hash does too.
- [ ] Reload and back/forward keep the tab.
- [ ] Go to page 3 of the ODI list, open `Cricket Records`, go back to the ODI tab: still page 3, and the
      network shows no second request for the matches.
- [ ] The group button toggles with the mouse and with `Enter` and `Space`, and `aria-expanded` follows.
- [ ] The scorecard dialog still opens, covers the sidebar and header, and closes with `Escape`.
- [ ] At 320 px wide: the sidebar is hidden, `Menu` opens it, choosing a link closes it, no horizontal page
      scroll.
- [ ] Contrast is at least 4.5:1 in the sidebar states, checked with a script.
- [ ] No console errors. Type-check, tests and build pass.
