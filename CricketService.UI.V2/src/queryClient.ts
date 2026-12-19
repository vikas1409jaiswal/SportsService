import { QueryClient } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { del, get, set } from "idb-keyval";

export const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const PERSISTED_CACHE_KEY = "cricket-service-v2-query-cache";

export interface PersistStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const indexedDbStorage: PersistStorage = {
  getItem: async (key) => (await get<string>(key)) ?? null,
  setItem: (key, value) => set(key, value),
  removeItem: (key) => del(key),
};

/** Data stays fresh for 24 hours: no request on mount, tab switch, focus or reconnect. A failed load is not retried. */
export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: CACHE_MAX_AGE_MS,
        gcTime: CACHE_MAX_AGE_MS,
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  });
}

/** Saves the query cache in IndexedDB (too large for localStorage). Storage errors are swallowed by the wrapper. */
export function createIndexedDbPersister(storage: PersistStorage = indexedDbStorage) {
  const safeStorage: PersistStorage = {
    getItem: (key) => storage.getItem(key).catch(() => null),
    setItem: (key, value) => storage.setItem(key, value).catch(() => undefined),
    removeItem: (key) => storage.removeItem(key).catch(() => undefined),
  };
  return createAsyncStoragePersister({ storage: safeStorage, key: PERSISTED_CACHE_KEY });
}
