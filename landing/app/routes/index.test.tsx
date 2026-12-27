import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { SiteHeader } from "~/components/site-header";
import { llmsFullTxt, llmsTxt } from "~/lib/llms.server";
import { repositoryUrl } from "~/lib/meta";
import Page, { meta } from "~/routes/index";

function render(node: React.ReactNode) {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
}

describe("hero", () => {
  it("says what zilfu does, with a chip for each feature", () => {
    const html = render(<Page />);

    expect(html).toContain("Your whole social media, on autopilot.");
    expect(html).toContain("Or just ask");
    for (const path of ["approvals", "scheduling", "inbox", "analytics"]) {
      expect(html).toContain(`href="/features/${path}"`);
    }
  });

  it("reserves the width of every tool name, so the rotation never moves the page", () => {
    const html = render(<Page />);

    for (const name of ["Claude", "ChatGPT", "Codex", "Cursor", "n8n", "Zapier", "Make"]) {
      expect(html).toContain(`data-name="${name}"`);
    }
  });
});

describe("meta title", () => {
  it("keeps the search phrase whole and echoes the headline", () => {
    const tags = JSON.stringify(meta());

    expect(tags).toContain("Open-Source Social Media Scheduler, on Autopilot | Zilfu");
  });
});

describe("open source", () => {
  it("is on the home page, with links to the repository and the license", () => {
    const html = render(<Page />);

    expect(html).toContain(`href="${repositoryUrl}"`);
    expect(html).toContain(`href="${repositoryUrl}/blob/main/LICENSE"`);
    expect(html).toContain("Is Zilfu open source?");
  });

  it("is in the home page description and structured data", () => {
    const tags = JSON.stringify(meta());

    expect(tags).toContain("Open-source scheduler");
    expect(tags).toContain("agpl-3.0");
    expect(tags).toContain("Is Zilfu open source?");
  });

  it("links the repository from the phone menu, but not from the top bar", () => {
    const [topBar, phoneMenu] = render(<SiteHeader />).split("<details");

    expect(topBar).not.toContain(repositoryUrl);
    expect(phoneMenu).toContain(`href="${repositoryUrl}"`);
  });

  it("is in both llms files", () => {
    expect(llmsTxt()).toContain("open-source");
    expect(llmsFullTxt(null)).toContain(repositoryUrl);
  });
});
