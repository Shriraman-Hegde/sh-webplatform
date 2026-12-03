import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-toast/index.js";
import type { WkToast } from "../../src/components/layout/wk-toast/index.js";

describe("wk-toast", () => {
  it("stacks open toasts and closes the gap when one leaves", async () => {
    document.documentElement.style.setProperty("--wk-space-4", "16px");
    const first = await fixture<WkToast>(html`<wk-toast duration="0" open>One</wk-toast>`);
    const second = await fixture<WkToast>(html`<wk-toast duration="0" open>Two</wk-toast>`);
    expect(first.style.getPropertyValue("--wk-toast-slot")).to.equal("0");
    expect(second.style.getPropertyValue("--wk-toast-slot")).to.equal("1");
    const bottom = (toast: WkToast) => Number.parseFloat(getComputedStyle(toast).bottom);
    expect(bottom(second)).to.be.greaterThan(bottom(first));
    first.open = false;
    await first.updateComplete;
    expect(second.style.getPropertyValue("--wk-toast-slot")).to.equal("0");
    second.open = false;
    await second.updateComplete;
  });
});
