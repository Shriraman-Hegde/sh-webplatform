import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-link/index.js";
import type { WkLink } from "../../src/components/layout/wk-link/index.js";

describe("wk-link", () => {
  it("keeps an http address and drops a script address", async () => {
    const safe = await fixture<WkLink>(html`<wk-link href="https://example.com">Docs</wk-link>`);
    expect(safe.shadowRoot?.querySelector("a")?.getAttribute("href")).to.equal("https://example.com");

    const blocked = await fixture<WkLink>(html`<wk-link href="javascript:void(0)">Docs</wk-link>`);
    expect(blocked.shadowRoot?.querySelector("a")?.hasAttribute("href")).to.equal(false);
    expect(blocked.textContent).to.include("Docs");
  });
});
