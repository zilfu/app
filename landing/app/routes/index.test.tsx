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

describe("offer", () => {
  it("puts the price and the trial at the top of the home page", () => {
    const html = render(<Page />);
    const hero = html.slice(0, html.indexOf("</section>"));

    expect(hero).toContain("Ten accounts. Your whole team.");
    expect(hero).toContain("$19 a month.");
    expect(hero).toContain("/signup");
    expect(hero).toContain("Start 7 days free");
  });

  it("links every feature page", () => {
    const html = render(<Page />);

    for (const path of ["scheduling", "approvals", "analytics", "inbox", "link-in-bio"]) {
      expect(html).toContain(`href="/features/${path}"`);
    }
  });
});

describe("meta title", () => {
  it("keeps the search phrase whole", () => {
    expect(JSON.stringify(meta())).toContain("Open-Source Social Media Scheduler");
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
