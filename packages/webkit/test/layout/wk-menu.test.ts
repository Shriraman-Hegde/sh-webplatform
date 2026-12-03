import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-menu/index.js";
import type { WkMenu } from "../../src/components/layout/wk-menu/index.js";

const items = [
  { value: "edit", label: "Edit", icon: "file", shortcut: "⌘E" },
  { value: "remove", label: "Remove", disabled: true },
];

describe("wk-menu", () => {
  it("opens and emits the chosen item", async () => {
    const el = await fixture<WkMenu>(html`<wk-menu .items=${items}></wk-menu>`);
    (el.shadowRoot?.querySelector(".trigger") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.open).to.equal(true);
    let value = "";
    el.addEventListener("wk-select", ((event: CustomEvent<{ value: string }>) => {
      value = event.detail.value;
    }) as EventListener);
    (el.shadowRoot?.querySelector("[role=menuitem]") as HTMLButtonElement).click();
    expect(value).to.equal("edit");
    expect(el.open).to.equal(false);
  });

  it("renders an icon and ignores a disabled item", async () => {
    const el = await fixture<WkMenu>(html`<wk-menu .items=${items} open></wk-menu>`);
    await el.updateComplete;
    const buttons = [...(el.shadowRoot?.querySelectorAll("[role=menuitem]") ?? [])] as HTMLButtonElement[];
    expect(buttons[0]?.querySelector("wk-icon")?.getAttribute("name")).to.equal("file");
    expect(buttons[1]?.getAttribute("aria-disabled")).to.equal("true");
    buttons[1]?.click();
    expect(el.open).to.equal(true);
  });

  it("keeps a slotted button working", async () => {
    const el = await fixture<WkMenu>(html`<wk-menu><button type="button" value="copy">Copy</button></wk-menu>`);
    let value = "";
    el.addEventListener("wk-select", ((event: CustomEvent<{ value: string }>) => {
      value = event.detail.value;
    }) as EventListener);
    (el.shadowRoot?.querySelector(".trigger") as HTMLButtonElement).click();
    await el.updateComplete;
    (el.querySelector("button") as HTMLButtonElement).click();
    expect(value).to.equal("copy");
  });

  it("moves focus into the menu from the keyboard", async () => {
    const el = await fixture<WkMenu>(html`<wk-menu .items=${items}></wk-menu>`);
    const trigger = el.shadowRoot?.querySelector(".trigger") as HTMLButtonElement;
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await el.updateComplete;
    expect(el.open).to.equal(true);
    expect(el.shadowRoot?.activeElement).to.equal(el.shadowRoot?.querySelector("[role=menuitem]"));
  });

  it("closes on Tab and leaves that key to move focus onward", async () => {
    const el = await fixture<WkMenu>(html`<wk-menu .items=${items} open></wk-menu>`);
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector("[role=menuitem]") as HTMLButtonElement;
    expect(item.tabIndex).to.equal(-1);
    item.focus();
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    item.dispatchEvent(tab);
    await el.updateComplete;
    expect(tab.defaultPrevented).to.equal(false);
    expect(el.open).to.equal(false);
  });

  it("returns focus to the trigger when Escape closes the menu", async () => {
    const el = await fixture<WkMenu>(html`<wk-menu .items=${items} open></wk-menu>`);
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector("[role=menuitem]") as HTMLButtonElement;
    item.focus();
    item.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await el.updateComplete;
    expect(el.open).to.equal(false);
    expect(el.shadowRoot?.activeElement).to.equal(el.shadowRoot?.querySelector(".trigger"));
  });

  it("moves to the next label that starts with a typed letter", async () => {
    const el = await fixture<WkMenu>(html`<wk-menu .items=${items} open></wk-menu>`);
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector("[role=menuitem]") as HTMLButtonElement;
    item.focus();
    item.dispatchEvent(new KeyboardEvent("keydown", { key: "r", bubbles: true }));
    expect(el.shadowRoot?.activeElement?.textContent).to.include("Remove");
    expect(el.open).to.equal(true);
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    item.dispatchEvent(space);
    expect(space.defaultPrevented).to.equal(false);
  });
});
