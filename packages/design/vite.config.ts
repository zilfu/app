import { defineConfig } from "vite-plus";

// Linting and formatting are configured in the repository's root.
export default defineConfig({
  pack: {
    entry: ["src/components/*.tsx", "src/lib/*.ts"],
    // A file per component, so that an import only loads that component.
    unbundle: true,
    platform: "browser",
    format: "esm",
    dts: true,
    sourcemap: true,
    // The stylesheet's `@source "./"` then finds the built components.
    copy: ["src/styles.css"],
    // Keep the "use client" lines.
    inputOptions: { checks: { moduleLevelDirective: false } },
  },
});
