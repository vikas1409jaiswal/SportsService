import { useRef, type ReactNode } from "react";
import { AppShell } from "./components/AppShell";
import { CRICKET_FORMATS } from "./cricketFormats";
import { InternationalMatchesPage } from "./InternationalMatchesPage";
import { InternationalRecordsPage } from "./InternationalRecordsPage";
import { useHashRoute } from "./navigation/useHashRoute";

const PAGES_BY_ADDRESS: Record<string, () => ReactNode> = Object.fromEntries(
  CRICKET_FORMATS.flatMap((format) => [
    [format.matchesAddress, () => <InternationalMatchesPage format={format} />],
    [format.recordsAddress, () => <InternationalRecordsPage format={format} />],
  ]),
);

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
