import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-code/index.js";
import type { WkCode } from "../../src/components/layout/wk-code/index.js";

describe("wk-code", () => {
  it("renders a block when requested", async () => {
    const el = await fixture(html`<wk-code block>const ready = true;</wk-code>`);
    expect(el.shadowRoot?.querySelector("pre")).to.exist;
    expect(el.shadowRoot?.querySelector("header")).to.equal(null);
  });

  it("shows a label and copies the slotted text", async () => {
    const el = await fixture<WkCode>(html`<wk-code block label="ready.ts" copy>const ready = true;</wk-code>`);
    expect(el.shadowRoot?.querySelector(".label")?.textContent).to.equal("ready.ts");
    let written = "";
    const clipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (value: string) => { written = value; } },
    });
    const heard = new Promise<string>((resolve) => {
      el.addEventListener("wk-copy", ((event: CustomEvent<{ text: string }>) => {
        resolve(event.detail.text);
      }) as EventListener, { once: true });
    });
    (el.shadowRoot?.querySelector("button") as HTMLButtonElement).click();
    expect(await heard).to.equal("const ready = true;");
    await el.updateComplete;
    expect(written).to.equal("const ready = true;");
    expect(el.shadowRoot?.textContent).to.include("Copied");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: clipboard });
  });
});
