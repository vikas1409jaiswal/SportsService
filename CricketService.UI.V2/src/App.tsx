import { useRef, type ReactNode } from "react";
import { AppShell } from "./components/AppShell";
import { CricketRecordsPage } from "./CricketRecordsPage";
import { CRICKET_RECORDS_ADDRESS, ODI_MATCHES_ADDRESS } from "./navigation/navigationItems";
import { useHashRoute } from "./navigation/useHashRoute";
import { OdiMatchesPage } from "./OdiMatchesPage";

const PAGES_BY_ADDRESS: Record<string, () => ReactNode> = {
  [ODI_MATCHES_ADDRESS]: () => <OdiMatchesPage />,
  [CRICKET_RECORDS_ADDRESS]: () => <CricketRecordsPage />,
};

export function App() {
  const currentAddress = useHashRoute();
  // A page is mounted the first time it is opened and then kept, so its data and paging survive tab switches.
  const visitedAddresses = useRef(new Set<string>());
  visitedAddresses.current.add(currentAddress);

  return (
    <AppShell currentAddress={currentAddress}>
      {Object.entries(PAGES_BY_ADDRESS).map(([address, renderPage]) =>
        visitedAddresses.current.has(address) ? (
          <div key={address} hidden={address !== currentAddress}>
            {renderPage()}
          </div>
        ) : null,
      )}
    </AppShell>
  );
}
