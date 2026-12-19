import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { createAppQueryClient } from "./queryClient";

/** Renders with a fresh query client per call, so tests never share cached data. */
export function renderWithQueryClient(element: ReactElement, queryClient: QueryClient = createAppQueryClient()) {
  return {
    queryClient,
    ...render(<QueryClientProvider client={queryClient}>{element}</QueryClientProvider>),
  };
}
