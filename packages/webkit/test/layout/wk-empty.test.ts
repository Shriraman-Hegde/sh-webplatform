import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-empty/index.js";

describe("wk-empty", () => {
  it("hides the icon and unused slots until they are set", async () => {
    const el = await fixture(html`<wk-empty heading="No records"></wk-empty>`);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector("wk-icon")).to.equal(null);
    expect(el.shadowRoot?.querySelector(".body")?.hasAttribute("hidden")).to.equal(true);
    expect(el.shadowRoot?.querySelector(".actions")?.hasAttribute("hidden")).to.equal(true);
  });

  it("shows a named icon and slotted content", async () => {
    const el = await fixture(html`
      <wk-empty heading="No records" icon="search">
        <p>Try another filter.</p>
        <button slot="actions" type="button">Clear</button>
      </wk-empty>
    `);
    await el.updateComplete;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector("wk-icon")?.getAttribute("name")).to.equal("search");
    expect(el.shadowRoot?.querySelector(".body")?.hasAttribute("hidden")).to.equal(false);
    expect(el.shadowRoot?.querySelector(".actions")?.hasAttribute("hidden")).to.equal(false);
  });
});
