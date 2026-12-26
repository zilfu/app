import { sentryVitePlugin } from "@sentry/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import laravel from "laravel-vite-plugin";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Variables of the shell override the ones in .env.
  const env = { ...loadEnv(mode, process.cwd(), "SENTRY_"), ...process.env };

  // The source maps are deleted after the upload, so they are never public.
  const uploadToSentry = Boolean(env.SENTRY_AUTH_TOKEN);

  return {
    plugins: [
      laravel({
        input: [
          "resources/css/app.css",
          "resources/js/app.tsx",
          "resources/css/bio.css",
          "resources/css/report.css",
        ],
        refresh: true,
      }),
      tailwindcss(),
      react(),
      sentryVitePlugin({
        disable: !uploadToSentry,
        org: env.SENTRY_ORG,
        project: env.SENTRY_PROJECT,
        authToken: env.SENTRY_AUTH_TOKEN,
        telemetry: false,
        sourcemaps: {
          filesToDeleteAfterUpload: ["public/build/**/*.map"],
        },
      }),
    ],
    build: {
      sourcemap: uploadToSentry ? ("hidden" as const) : false,
    },
    server: {
      watch: {
        ignored: ["**/storage/framework/views/**"],
      },
    },
  };
});
