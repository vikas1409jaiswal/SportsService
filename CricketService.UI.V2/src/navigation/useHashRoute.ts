import { useEffect, useSyncExternalStore } from "react";
import { DEFAULT_ADDRESS, isKnownAddress } from "./navigationItems";

function subscribeToHashChange(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getCurrentHash() {
  return window.location.hash;
}

/** Returns the current known address. An empty or unknown hash is replaced by the default address. */
export function useHashRoute(): string {
  const hash = useSyncExternalStore(subscribeToHashChange, getCurrentHash);
  const isKnown = isKnownAddress(hash);

  useEffect(() => {
    if (!isKnown) window.location.replace(DEFAULT_ADDRESS);
  }, [isKnown]);

  return isKnown ? hash : DEFAULT_ADDRESS;
}
