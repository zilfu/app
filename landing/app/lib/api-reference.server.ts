import fontUrl from "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2?url";
import { getJsAsset, renderApiReference } from "@scalar/server-side-rendering";
import { appOrigin } from "~/data/docs";
import { openGraphImage, siteOrigin } from "~/lib/meta";
import spec from "../../../openapi.json";

export const scriptPath = "/scalar/scalar.js";

const description =
  "REST API reference for Zilfu — posts, media, spaces, accounts, slots and webhooks.";

// The colors and the font of the site, for a page that doesn't load its stylesheet.
const customCss = `
  @font-face {
    font-family: "Instrument Sans Variable";
    font-display: swap;
    font-weight: 400 700;
    src: url(${fontUrl}) format("woff2-variations");
  }

  :root {
    --scalar-font: "Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif;
    --scalar-radius: 0.625rem;
    --scalar-radius-lg: 1rem;
    --scalar-radius-xl: 1.25rem;
  }

  .light-mode {
    --scalar-color-1: #0b1016;
    --scalar-color-2: #5b6673;
    --scalar-color-3: #838e9b;
    --scalar-color-accent: #1663e8;
    --scalar-background-1: #ffffff;
    --scalar-background-2: #eef4fb;
    --scalar-background-3: #dfebf9;
    --scalar-background-accent: #dfebf9;
    --scalar-border-color: #dfe6ee;
    --scalar-button-1: #0b1016;
    --scalar-button-1-hover: #1e2936;
  }
`;

// The tags that Scalar has no option for.
const extraHead = [
  '<meta name="color-scheme" content="light">',
  `<meta property="og:image" content="${openGraphImage("/docs/api")}">`,
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta name="twitter:card" content="summary_large_image">',
  `<meta name="twitter:image" content="${openGraphImage("/docs/api")}">`,
  `<link rel="canonical" href="${siteOrigin}/docs/api">`,
].join("\n    ");

let page: Promise<string> | undefined;

// The contract is part of the build, so the page is only rendered once.
export function getApiReferencePage() {
  page ??= renderApiReference({
    pageTitle: "Zilfu API Reference",
    cdn: scriptPath,
    config: {
      content: spec,
      layout: "modern",
      showSidebar: true,
      showDeveloperTools: "never",
      hideModels: false,
      hideDownloadButton: false,
      hideTestRequestButton: false,
      hideSearch: false,
      darkMode: false,
      hideDarkModeToggle: false,
      searchHotKey: "k",
      metaData: { title: "Zilfu API Reference", description },
      favicon: "/favicon-32x32.png",
      defaultHttpClient: { targetKey: "shell", clientKey: "curl" },
      servers: [{ url: `${appOrigin}/api`, description: "Zilfu API" }],
      defaultOpenAllTags: false,
      withDefaultFonts: false,
      customCss,
    },
  }).then((html) => {
    return html.replace("</head>", `  ${extraHead}\n  </head>`);
  });

  return page;
}

export function getApiReferenceScript() {
  return getJsAsset();
}
