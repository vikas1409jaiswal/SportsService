import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// The API only allows requests from http://localhost:44440 (CORS), so the port is fixed.
export default defineConfig({
  plugins: [react()],
  server: { port: 44440, strictPort: true },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
  },
});
