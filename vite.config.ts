/// <reference types="vitest/config" />
import { defineConfig } from "vite";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // Only matters while tests/ is empty (Phase 0 and 1). Remove once tests exist.
    passWithNoTests: true,
  },
});
