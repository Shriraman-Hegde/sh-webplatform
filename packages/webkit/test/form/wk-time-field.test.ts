import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/form/wk-time-field/index.js";
import type { WkTimeField } from "../../src/components/form/wk-time-field/index.js";

describe("wk-time-field", () => {
  it("emits the chosen time", async () => {
    const el = await fixture<WkTimeField>(html`<wk-time-field label="Start"></wk-time-field>`);
    const input = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    input.value = "09:30";
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;
    expect(el.value).to.equal("09:30");
  });

  it("places the clock icon inside the field", async () => {
    const start = await fixture<WkTimeField>(html`<wk-time-field icon-position="start" min="08:00" max="18:00" step="60"></wk-time-field>`);
    const end = await fixture<WkTimeField>(html`<wk-time-field></wk-time-field>`);
    const picker = start.shadowRoot?.querySelector("[part=picker]") as HTMLElement;
    const input = start.shadowRoot?.querySelector("input") as HTMLInputElement;
    expect(start.iconPosition).to.equal("start");
    expect(start.shadowRoot?.querySelector(".field")?.contains(picker)).to.equal(true);
    expect(getComputedStyle(picker).position).to.equal("absolute");
    expect(getComputedStyle(picker).insetInlineStart).not.to.equal("auto");
    expect(input.min).to.equal("08:00");
    expect(input.max).to.equal("18:00");
    expect(input.step).to.equal("60");
    expect(end.iconPosition).to.equal("end");
  });
});
