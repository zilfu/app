import { defineConfig } from "vite-plus";

// Formatting and linting come from the repository root, so this only configures the library build.
export default defineConfig({
  pack: {
    entry: ["src/components/*.tsx", "src/lib/*.ts"],
    // One output file per source file, so `@zilfu/design/button` loads only the button.
    unbundle: true,
    platform: "browser",
    format: "esm",
    dts: true,
    sourcemap: true,
    // The stylesheet's `@source "./"` then points Tailwind at the built components.
    copy: ["src/styles.css"],
    // Each file stays its own module, so the "use client" lines are kept as they are.
    inputOptions: { checks: { moduleLevelDirective: false } },
  },
});
