# Plan 03: Left sidebar navigation

1. **Tabs as data** (`src/navigation/navigationItems.ts`)
   - Types `NavigationLink { label, address }` and `NavigationGroup { label, links }`; one exported list:
     group `Cricket Matches` with link `One Day International` (`#/matches/odi`), then the link
     `Cricket Records` (`#/records`). Exports `DEFAULT_ADDRESS` (`#/matches/odi`) and `isKnownAddress`.
   - No React, no components in this file. Check: unit tests.
2. **Hash route hook** (`src/navigation/useHashRoute.ts`)
   - Returns the current known address. Reads `window.location.hash`; an empty or unknown hash is replaced with
     `DEFAULT_ADDRESS` (`location.replace`, so back does not return to the bad address). Listens to
     `hashchange`, removes the listener on unmount. Check: hook tests (default, unknown, change, back).
3. **Sidebar** (`src/components/SidebarNav.tsx`)
   - `<nav aria-label="Main">` built from the navigation data. The group is a button with `aria-expanded`
     and `aria-controls` pointing at its list; the list is not rendered when collapsed. Links are `<a href>`;
     the current one gets `aria-current="page"`; the group gets a "has current child" class.
   - Props: `currentAddress`, `onNavigate` (called after a link click, used by the small-screen menu to close).
     Group open state lives here and is kept because the sidebar stays mounted.
4. **Shell** (`src/components/AppShell.tsx`)
   - Header bar (`Cricket Service`, and the `Menu` button below 768 px), the sidebar, and the content area
     (`children`). Menu open state lives here; it closes on link choice, on `Escape` and on a second press.
     `Menu` has `aria-expanded` and `aria-controls`.
   - Layout: header `position: sticky`, sidebar `position: sticky` below it with its own scroll, content
     scrolls with the page. Below 768 px the sidebar is hidden and, when open, shown over the content.
5. **Pages stay mounted** (`src/App.tsx`, `src/OdiMatchesPage.tsx`, new `src/CricketRecordsPage.tsx`)
   - `App` gets the current address from the hook and has a map address to page component. A page is mounted the
     first time its address is current and then kept mounted; pages that are not current get the `hidden`
     attribute. So the ODI list keeps its data, its page and its loading request when you switch tabs, and the
     matches are not requested until the ODI tab is first opened (for example when the app opens on `#/records`).
   - `OdiMatchesPage` loses its header; its `<h1>ODI International Matches</h1>` moves to the top of the content
     area above the card. `CricketRecordsPage` has the `<h1>Cricket Records</h1>` and the card with
     `Records are coming soon.`
   - The scorecard dialog is rendered by the page but is `position: fixed` with a higher `z-index` than the
     header and the sidebar, so it covers them. A hidden page's dialog cannot be open (the dialog closes only
     from the page itself, and a page is only hidden after a click on a sidebar link, which cannot happen under
     the modal), so nothing special is needed.
6. **Styles** (`src/styles.css`)
   - Replace `.app-header` and `.page` with the shell classes; sidebar item, group, current, hover, focus
     styles; new colour variables for the sidebar at the top of the file; `.page-title`. Contrast checked
     with the same script as before, for normal, hover and current states, before writing the tests.
7. **Tests** (`test-writer` from the spec, then `test-runner`): navigation data, hook, sidebar (group
   toggle with click, `Enter`, `Space`; `aria-expanded`; `aria-current`; only one current), shell (Menu open,
   close on link, `Escape`, second press), app (default and unknown hash, tab switch shows the page, ODI
   requested once across a tab round trip and page 3 kept, no request when opened on `#/records`, Records text).
   Update `OdiMatchesPage` tests for the moved title and header text.
8. **Real run** in headless Chrome against the live API, with a script like the earlier one: default hash,
   links and hash changes, `aria-current`, reload and back/forward, page 3 kept with the request count read
   from the browser's resource timing (one matches request for a round trip), group toggle by keyboard, dialog
   covers the sidebar, 320 px (menu open and close, no page scroll), console errors. I look at screenshots of
   desktop and 320 px.
9. **Docs**: `CLAUDE.md` Layout (new `navigation/` folder and the two components).

**Main risk:** `hidden` pages stay in the DOM, so the 46 MB list stays in memory for the whole visit once opened.
That is the intended trade-off (switching must not reload it). If memory or a screen reader reads hidden
content wrongly, the fix is a shared data cache; the `hidden` attribute removes content from the accessibility
tree, so that should not happen.

**Second risk:** sticky header plus sticky sidebar plus a scrolling list can fight over scroll containers (the
table already has its own scroll area). The browser run checks that scrolling the list and the page does not
move the sidebar or break the sticky table header.
