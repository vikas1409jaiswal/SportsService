import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { CACHE_MAX_AGE_MS, createAppQueryClient, createIndexedDbPersister, type PersistStorage } from "./queryClient";

function makeFakeStorage() {
  const entries = new Map<string, string>();
  const storage: PersistStorage = {
    getItem: vi.fn(async (key: string) => entries.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => {
      entries.set(key, value);
    }),
    removeItem: vi.fn(async (key: string) => {
      entries.delete(key);
    }),
  };
  return { storage, entries };
}

function makeFailingStorage(): PersistStorage {
  return {
    getItem: vi.fn().mockRejectedValue(new Error("storage blocked")),
    setItem: vi.fn().mockRejectedValue(new Error("storage full")),
    removeItem: vi.fn().mockRejectedValue(new Error("storage blocked")),
  };
}

function makePersistedClient(): PersistedClient {
  return {
    timestamp: 1_700_000_000_000,
    buster: "",
    clientState: { mutations: [], queries: [] },
  };
}

describe("createAppQueryClient", () => {
  it("keeps data fresh and cached for 24 hours", () => {
    const queryOptions = createAppQueryClient().getDefaultOptions().queries;
    expect(CACHE_MAX_AGE_MS).toBe(24 * 60 * 60 * 1000);
    expect(queryOptions?.staleTime).toBe(CACHE_MAX_AGE_MS);
    expect(queryOptions?.gcTime).toBe(CACHE_MAX_AGE_MS);
  });

  it("does not retry and does not refetch on window focus or reconnect", () => {
    const queryOptions = createAppQueryClient().getDefaultOptions().queries;
    expect(queryOptions?.retry).toBe(false);
    expect(queryOptions?.refetchOnWindowFocus).toBe(false);
    expect(queryOptions?.refetchOnReconnect).toBe(false);
  });

  it("returns a separate client on every call", () => {
    expect(createAppQueryClient()).not.toBe(createAppQueryClient());
  });
});

describe("createIndexedDbPersister", () => {
  it("saves the client under one fixed key and restores it", async () => {
    const { storage, entries } = makeFakeStorage();
    const persister = createIndexedDbPersister(storage);
    const persistedClient = makePersistedClient();

    await persister.persistClient(persistedClient);

    expect(entries.size).toBe(1);
    expect([...entries.keys()][0]).toBe("cricket-service-v2-query-cache");
    expect(await persister.restoreClient()).toEqual(persistedClient);
  });

  it("restores nothing when nothing was saved", async () => {
    const { storage } = makeFakeStorage();
    expect(await createIndexedDbPersister(storage).restoreClient()).toBeUndefined();
  });

  it("removes the saved client", async () => {
    const { storage, entries } = makeFakeStorage();
    const persister = createIndexedDbPersister(storage);
    await persister.persistClient(makePersistedClient());
    await persister.removeClient();
    expect(entries.size).toBe(0);
  });

  it("swallows storage errors on save, restore and remove", async () => {
    const persister = createIndexedDbPersister(makeFailingStorage());
    await expect(persister.persistClient(makePersistedClient())).resolves.not.toThrow();
    await expect(persister.restoreClient()).resolves.toBeUndefined();
    await expect(persister.removeClient()).resolves.not.toThrow();
  });
});
