import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { App } from "./App";
import { CACHE_MAX_AGE_MS, createAppQueryClient, createIndexedDbPersister } from "./queryClient";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

const queryClient = createAppQueryClient();
const persister = createIndexedDbPersister();

createRoot(root).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: CACHE_MAX_AGE_MS }}
    >
      <App />
    </PersistQueryClientProvider>
  </StrictMode>,
);
