import { aTimeout, expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-hover-card/index.js";
import type { WkHoverCard } from "../../src/components/layout/wk-hover-card/index.js";

describe("wk-hover-card", () => {
  it("opens after the trigger receives focus", async () => {
    const el = await fixture<WkHoverCard>(html`<wk-hover-card label="Ada"><p>Platform</p></wk-hover-card>`);
    (el.shadowRoot?.querySelector("button") as HTMLButtonElement).dispatchEvent(new FocusEvent("focus"));
    await aTimeout(200);
    await el.updateComplete;
    expect(el.open).to.equal(true);
    const slot = el.shadowRoot?.querySelector("slot") as HTMLSlotElement;
    expect(slot.assignedNodes({ flatten: true }).map((node) => node.textContent?.trim()).join("")).to.equal("Platform");
  });

  it("stays open while focus is inside the card and closes on Escape", async () => {
    const el = await fixture<WkHoverCard>(html`<wk-hover-card label="Ada"><button type="button">Inside</button></wk-hover-card>`);
    el.open = true;
    await el.updateComplete;
    const inside = el.querySelector("button");
    el.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: inside }));
    await aTimeout(200);
    await el.updateComplete;
    expect(el.open).to.equal(true);
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await el.updateComplete;
    expect(el.open).to.equal(false);
    expect(el.shadowRoot?.activeElement).to.equal(el.shadowRoot?.querySelector("button"));
  });
});
