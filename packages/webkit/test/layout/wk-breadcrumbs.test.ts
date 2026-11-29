import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-breadcrumbs/index.js";
import type { WkBreadcrumbs } from "../../src/components/layout/wk-breadcrumbs/index.js";

describe("wk-breadcrumbs", () => {
  it("marks the last crumb as current page", async () => {
    const el = await fixture<WkBreadcrumbs>(html`
      <wk-breadcrumbs
        .items=${[
          { label: "Home", href: "#" },
          { label: "ITEM-A" },
        ]}
      ></wk-breadcrumbs>
    `);
    const current = el.shadowRoot?.querySelector('[aria-current="page"]');
    expect(current?.textContent?.trim()).to.equal("ITEM-A");
    await expect(el).to.be.accessible();
  });

  it("does not navigate a crumb whose address is not http, mail, tel, or a path", async () => {
    const el = await fixture<WkBreadcrumbs>(html`
      <wk-breadcrumbs
        .items=${[
          { label: "Home", href: "javascript:void(0)" },
          { label: "Notes", href: "/notes" },
          { label: "ITEM-A" },
        ]}
      ></wk-breadcrumbs>
    `);
    const links = [...(el.shadowRoot?.querySelectorAll("a") ?? [])];
    expect(links).to.have.length(1);
    expect(links[0]?.getAttribute("href")).to.equal("/notes");
    expect(el.shadowRoot?.textContent).to.include("Home");
  });
});
