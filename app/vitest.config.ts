import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./resources/js", import.meta.url)),
    },
  },
  test: {
    include: ["resources/js/**/*.test.{ts,tsx}"],
    // Component tests ask for jsdom in a comment at the top of the file.
    setupFiles: ["resources/js/test/setup.ts"],
  },
});
