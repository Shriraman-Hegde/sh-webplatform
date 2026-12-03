import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-drawer/index.js";

describe("wk-drawer", () => {
  it("hides the actions footer until the slot has content", async () => {
    const el = await fixture(html`<wk-drawer heading="Record" open>Details</wk-drawer>`);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector("footer")?.hasAttribute("hidden")).to.equal(true);
    expect(el.shadowRoot?.querySelector("dialog")?.getAttribute("aria-labelledby")).to.equal("heading");
  });

  it("shows the actions footer and the named size", async () => {
    const el = await fixture(html`
      <wk-drawer heading="Record" size="lg" open>
        <button slot="actions" type="button">Save</button>
      </wk-drawer>
    `);
    await el.updateComplete;
    await el.updateComplete;
    expect(el.getAttribute("size")).to.equal("lg");
    expect(el.shadowRoot?.querySelector("footer")?.hasAttribute("hidden")).to.equal(false);
    expect(el.shadowRoot?.querySelector("footer slot")?.assignedNodes().length).to.equal(1);
  });
});
