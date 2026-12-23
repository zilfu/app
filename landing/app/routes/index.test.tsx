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
});

describe("meta title", () => {
  it("leads with the headline and keeps the scheduler keyword", () => {
    const tags = JSON.stringify(meta());

    expect(tags).toContain("Social Media on Autopilot: Open-Source Scheduler | Zilfu");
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

  it("links the repository from the header", () => {
    expect(render(<SiteHeader />)).toContain(`href="${repositoryUrl}"`);
  });

  it("is in both llms files", () => {
    expect(llmsTxt()).toContain("open-source");
    expect(llmsFullTxt(null)).toContain(repositoryUrl);
  });
});
