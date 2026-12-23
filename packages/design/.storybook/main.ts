import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";

const config: StorybookConfig = {
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-themes"],
  framework: "@storybook/react-vite",
  // Sidebar order: foundations first, then components grouped by job.
  storySorts: [
    {
      order: [
        "Introduction",
        "Foundations",
        ["Colors", "Typography", "Radius", "Elevation"],
        "Actions",
        "Forms",
        "Dates",
        "Overlays",
        "Feedback",
        "Data display",
        "Layout",
      ],
    },
  ],
  viteFinal(viteConfig) {
    viteConfig.plugins = [...(viteConfig.plugins ?? []), tailwindcss()];

    return viteConfig;
  },
};

export default config;
