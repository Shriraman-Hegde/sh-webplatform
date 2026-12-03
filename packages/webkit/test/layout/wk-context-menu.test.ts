import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-context-menu/index.js";
import type { WkContextMenu } from "../../src/components/layout/wk-context-menu/index.js";

describe("wk-context-menu", () => {
  it("opens from a context menu event and emits the item", async () => {
    const el = await fixture<WkContextMenu>(html`
      <wk-context-menu .items=${[{ value: "copy", label: "Copy" }]}><span>Row</span></wk-context-menu>
    `);
    const panel = el.shadowRoot?.querySelector(".panel") as HTMLElement;
    expect(getComputedStyle(panel).display).to.equal("none");
    const target = el.shadowRoot?.querySelector(".target") as HTMLElement;
    target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 12, clientY: 20 }));
    await el.updateComplete;
    expect(el.open).to.equal(true);
    expect(getComputedStyle(panel).display).to.equal("grid");
    let value = "";
    el.addEventListener("wk-select", ((event: CustomEvent<{ value: string }>) => {
      value = event.detail.value;
    }) as EventListener);
    (el.shadowRoot?.querySelector("[role=menuitem]") as HTMLButtonElement).click();
    expect(value).to.equal("copy");
  });

  it("renders an optional icon and disables an item", async () => {
    const el = await fixture<WkContextMenu>(html`
      <wk-context-menu
        .items=${[
          { value: "copy", label: "Copy", icon: "copy" },
          { value: "remove", label: "Remove", disabled: true },
        ]}
      ><span>Row</span></wk-context-menu>
    `);
    const target = el.shadowRoot?.querySelector(".target") as HTMLElement;
    target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 12, clientY: 20 }));
    await el.updateComplete;
    const items = [...(el.shadowRoot?.querySelectorAll("[role=menuitem]") ?? [])] as HTMLButtonElement[];
    expect(items[0]?.querySelector("wk-icon")?.getAttribute("name")).to.equal("copy");
    expect(items[1]?.disabled).to.equal(true);
    items[1]?.click();
    expect(el.open).to.equal(true);
  });
});
