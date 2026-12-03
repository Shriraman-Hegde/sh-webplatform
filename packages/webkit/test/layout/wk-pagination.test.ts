import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-pagination/index.js";
import type { WkPagination } from "../../src/components/layout/wk-pagination/index.js";

describe("wk-pagination", () => {
  it("marks the current page and moves with the chevron controls", async () => {
    const el = await fixture<WkPagination>(html`<wk-pagination page="2" pages="8"></wk-pagination>`);
    const current = el.shadowRoot?.querySelector("[aria-current=page]");
    expect(current?.textContent?.trim()).to.equal("2");
    expect(el.shadowRoot?.querySelector("[aria-current=false]")).to.equal(null);
    expect(el.shadowRoot?.querySelector("wk-icon")?.getAttribute("name")).to.equal("chevron-left");
    const next = [...(el.shadowRoot?.querySelectorAll("button") ?? [])].find((button) =>
      button.textContent?.includes("Next"),
    ) as HTMLButtonElement;
    next.click();
    await el.updateComplete;
    expect(el.page).to.equal(3);
  });
});
