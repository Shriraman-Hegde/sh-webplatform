import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-menubar/index.js";
import type { WkMenubar } from "../../src/components/layout/wk-menubar/index.js";

describe("wk-menubar", () => {
  it("opens a menu and emits the chosen item", async () => {
    const el = await fixture<WkMenubar>(html`
      <wk-menubar
        .menus=${[{ id: "file", label: "File", items: [{ value: "new", label: "New" }] }]}
      ></wk-menubar>
    `);
    const [menu, item] = [...(el.shadowRoot?.querySelectorAll("button") ?? [])] as HTMLButtonElement[];
    menu.click();
    await el.updateComplete;
    expect(el.open).to.equal("file");
    let value = "";
    let menuId = "";
    el.addEventListener("wk-select", ((event: CustomEvent<{ menu: string; value: string }>) => {
      menuId = event.detail.menu;
      value = event.detail.value;
    }) as EventListener);
    item.click();
    expect(menuId).to.equal("file");
    expect(value).to.equal("new");
    expect(el.open).to.equal("");
  });

  it("skips a disabled item and a separator", async () => {
    const el = await fixture<WkMenubar>(html`
      <wk-menubar
        .menus=${[{
          id: "edit",
          label: "Edit",
          items: [
            { value: "undo", label: "Undo" },
            { separator: true },
            { value: "redo", label: "Redo", disabled: true },
          ],
        }]}
      ></wk-menubar>
    `);
    (el.shadowRoot?.querySelector(".trigger") as HTMLButtonElement).click();
    await el.updateComplete;
    const items = [...(el.shadowRoot?.querySelectorAll(".panel [role=menuitem]") ?? [])] as HTMLButtonElement[];
    expect(items).to.have.length(2);
    expect(el.shadowRoot?.querySelector("[role=separator]")).to.exist;
    let value = "";
    el.addEventListener("wk-select", ((event: CustomEvent<{ value: string }>) => {
      value = event.detail.value;
    }) as EventListener);
    items[1]?.click();
    expect(value).to.equal("");
    expect(el.open).to.equal("edit");
    expect(items[1]?.getAttribute("aria-disabled")).to.equal("true");
  });

  it("moves to the next menu with the arrow keys", async () => {
    const el = await fixture<WkMenubar>(html`
      <wk-menubar
        .menus=${[
          { id: "file", label: "File", items: [{ value: "new", label: "New" }] },
          { id: "edit", label: "Edit", items: [{ value: "copy", label: "Copy" }] },
        ]}
      ></wk-menubar>
    `);
    const file = el.shadowRoot?.querySelector(".trigger") as HTMLButtonElement;
    file.focus();
    file.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await el.updateComplete;
    expect(el.open).to.equal("file");
    expect(el.shadowRoot?.activeElement?.textContent).to.include("New");
    (el.shadowRoot?.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await el.updateComplete;
    expect(el.open).to.equal("edit");
  });

  it("keeps one tab stop and does not switch menus on pointer movement", async () => {
    const el = await fixture<WkMenubar>(html`
      <wk-menubar
        .menus=${[
          { id: "file", label: "File", items: [{ value: "new", label: "New" }] },
          { id: "edit", label: "Edit", items: [{ value: "copy", label: "Copy" }] },
        ]}
      ></wk-menubar>
    `);
    const triggers = [...(el.shadowRoot?.querySelectorAll(".trigger") ?? [])] as HTMLButtonElement[];
    expect(triggers[0]?.tabIndex).to.equal(0);
    expect(triggers[1]?.tabIndex).to.equal(-1);
    triggers[0].click();
    await el.updateComplete;
    triggers[1].dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    await el.updateComplete;
    expect(el.open).to.equal("file");
  });
});
