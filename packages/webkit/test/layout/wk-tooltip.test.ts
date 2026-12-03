import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-tooltip/index.js";
import type { WkTooltip } from "../../src/components/layout/wk-tooltip/index.js";

describe("wk-tooltip", () => {
  it("renders tooltip content", async () => {
    const el = await fixture<WkTooltip>(html`
      <wk-tooltip content="Hint text">
        <button type="button">Target</button>
      </wk-tooltip>
    `);
    const tip = el.shadowRoot?.querySelector('[role="tooltip"]');
    expect(tip?.textContent?.trim()).to.equal("Hint text");
    expect(tip?.getAttribute("aria-hidden")).to.equal("true");
    const button = el.querySelector("button");
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await el.updateComplete;
    expect(tip?.getAttribute("aria-hidden")).to.equal("false");
    expect(button?.getAttribute("aria-describedby")).to.equal(tip?.id);
  });
});
