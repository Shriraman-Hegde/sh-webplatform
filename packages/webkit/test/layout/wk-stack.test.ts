import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-stack/index.js";
import type { WkStack } from "../../src/components/layout/wk-stack/index.js";

describe("wk-stack", () => {
  it("projects children into the stack", async () => {
    const el = await fixture<WkStack>(html`<wk-stack orientation="horizontal"><span>One</span><span>Two</span></wk-stack>`);
    expect(el.getAttribute("orientation")).to.equal("horizontal");
    const slot = el.shadowRoot?.querySelector("slot") as HTMLSlotElement;
    expect(slot.assignedNodes({ flatten: true }).map((node) => node.textContent).join("")).to.equal("OneTwo");
  });

  it("reflects align and justify", async () => {
    const el = await fixture<WkStack>(html`<wk-stack align="end" justify="between"></wk-stack>`);
    expect(el.getAttribute("align")).to.equal("end");
    expect(el.getAttribute("justify")).to.equal("between");
    expect(getComputedStyle(el.shadowRoot?.querySelector("div") as HTMLElement).alignItems).to.equal("flow-end");
  });
});
