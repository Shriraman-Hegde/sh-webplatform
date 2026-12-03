import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/form/wk-multi-select/index.js";
import type { WkMultiSelect } from "../../src/components/form/wk-multi-select/index.js";

function keydown(target: HTMLElement, key: string) {
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

const people = [
  { value: "a", label: "Ada", icon: "user" },
  { value: "g", label: "Grace" },
  { value: "l", label: "Lin", icon: "home" },
];

function labels(el: WkMultiSelect) {
  return [...el.shadowRoot!.querySelectorAll(".tag .label")].map((node) => node.textContent);
}

function trigger(el: WkMultiSelect) {
  return el.shadowRoot!.querySelector("button.trigger") as HTMLButtonElement;
}

function optionAt(el: WkMultiSelect, index: number) {
  return el.shadowRoot!.querySelectorAll(".option")[index] as HTMLElement;
}

describe("wk-multi-select", () => {
  it("shows no chip and posts nothing when nothing is chosen", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" .options=${people}></wk-multi-select>
    `);
    expect(labels(el)).to.deep.equal([]);
    expect(el.value).to.deep.equal([]);
    expect(trigger(el).textContent?.trim()).to.equal("");
  });

  it("orders chips and the posted string by the option list", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="l,a" .options=${people}></wk-multi-select>
    `);
    expect(labels(el)).to.deep.equal(["Ada", "Lin"]);
    expect(el.value).to.deep.equal(["a", "l"]);
  });

  it("keeps a value assigned before options exist", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="a,g"></wk-multi-select>
    `);
    expect(el.value).to.deep.equal(["a", "g"]);
    expect(labels(el)).to.deep.equal([]);
    let notices = 0;
    el.addEventListener("wk-change", () => {
      notices += 1;
    });
    el.options = people;
    await el.updateComplete;
    expect(el.value).to.deep.equal(["a", "g"]);
    expect(labels(el)).to.deep.equal(["Ada", "Grace"]);
    expect(notices).to.equal(0);
  });

  it("drops an id that is not an option and collapses duplicates", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="a,missing,a" .options=${people}></wk-multi-select>
    `);
    expect(labels(el)).to.deep.equal(["Ada"]);
    expect(el.value).to.deep.equal(["a"]);
  });

  it("posts each id when name is set", async () => {
    const form = document.createElement("form");
    const named = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" name="team" value="a,l" .options=${people}></wk-multi-select>
    `);
    form.append(named);
    await named.updateComplete;
    expect([...new FormData(form).getAll("team")]).to.deep.equal(["a", "l"]);
  });

  it("shows an option icon in the list and not on the chip", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="a" .options=${people}></wk-multi-select>
    `);
    expect(el.shadowRoot!.querySelector(".tag wk-icon[name=user]")).to.equal(null);
    trigger(el).click();
    await el.updateComplete;
    const icons = [...el.shadowRoot!.querySelectorAll(".option wk-icon")].map((icon) =>
      icon.getAttribute("name"),
    );
    expect(icons).to.deep.equal(["user", "home"]);
  });

  it("adds and removes ids without closing the list", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" .options=${people}></wk-multi-select>
    `);
    trigger(el).click();
    await el.updateComplete;
    optionAt(el, 2).click();
    await el.updateComplete;
    optionAt(el, 0).click();
    await el.updateComplete;
    expect(labels(el)).to.deep.equal(["Ada", "Lin"]);
    expect(el.value).to.deep.equal(["a", "l"]);
    expect(el.open).to.equal(true);
    optionAt(el, 0).click();
    await el.updateComplete;
    expect(labels(el)).to.deep.equal(["Lin"]);
    expect(el.value).to.deep.equal(["l"]);
    expect(el.open).to.equal(true);
  });

  it("closes without changing the chosen ids", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="a,l" .options=${people}></wk-multi-select>
    `);
    trigger(el).click();
    await el.updateComplete;
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await el.updateComplete;
    expect(el.open).to.equal(false);
    expect(el.value).to.deep.equal(["a", "l"]);
    trigger(el).click();
    await el.updateComplete;
    el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(el.open).to.equal(true);
    expect(el.value).to.deep.equal(["a", "l"]);
    keydown(el, "Escape");
    await el.updateComplete;
    expect(el.open).to.equal(false);
    expect(el.value).to.deep.equal(["a", "l"]);
    trigger(el).click();
    await el.updateComplete;
    trigger(el).click();
    await el.updateComplete;
    expect(el.open).to.equal(false);
    expect(labels(el)).to.deep.equal(["Ada", "Lin"]);
  });

  it("emits wk-change only when the set changes", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="a" .options=${people}></wk-multi-select>
    `);
    const notices: Array<{ value: string[]; values: string[] }> = [];
    el.addEventListener("wk-change", ((event: CustomEvent<{ value: string[]; values: string[] }>) => {
      notices.push(event.detail);
    }) as EventListener);
    el.value = "a";
    await el.updateComplete;
    expect(notices).to.deep.equal([]);
    trigger(el).click();
    await el.updateComplete;
    optionAt(el, 1).click();
    await el.updateComplete;
    expect(notices).to.deep.equal([{ value: ["a", "g"], values: ["a", "g"] }]);
    optionAt(el, 0).click();
    await el.updateComplete;
    expect(notices[1]).to.deep.equal({ value: ["g"], values: ["g"] });
  });

  it("toggles with Enter and Space only while the list is open", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" .options=${people}></wk-multi-select>
    `);
    keydown(trigger(el), "Enter");
    await el.updateComplete;
    expect(el.value).to.deep.equal([]);
    trigger(el).click();
    await el.updateComplete;
    keydown(trigger(el), "ArrowDown");
    await el.updateComplete;
    keydown(trigger(el), " ");
    await el.updateComplete;
    expect(el.value).to.deep.equal(["g"]);
    expect(el.open).to.equal(true);
    expect(optionAt(el, 1).getAttribute("aria-selected")).to.equal("true");
    expect(optionAt(el, 0).hasAttribute("data-active")).to.equal(false);
  });

  it("clamps arrow keys and moves Home and End while open", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" .options=${people}></wk-multi-select>
    `);
    keydown(trigger(el), "ArrowDown");
    await el.updateComplete;
    expect(el.open).to.equal(true);
    expect(el.activeIndex).to.equal(0);
    keydown(trigger(el), "ArrowUp");
    await el.updateComplete;
    expect(el.activeIndex).to.equal(0);
    keydown(trigger(el), "End");
    await el.updateComplete;
    expect(el.activeIndex).to.equal(2);
    keydown(trigger(el), "Home");
    await el.updateComplete;
    expect(el.activeIndex).to.equal(0);
    const list = el.shadowRoot!.querySelector(".menu") as HTMLElement;
    expect(list.getAttribute("aria-multiselectable")).to.equal("true");
  });

  it("keeps focus on the trigger after an option click", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" .options=${people}></wk-multi-select>
    `);
    trigger(el).focus();
    trigger(el).click();
    await el.updateComplete;
    optionAt(el, 0).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    optionAt(el, 0).click();
    await el.updateComplete;
    expect(el.shadowRoot!.activeElement).to.equal(trigger(el));
  });

  it("puts the chevron on the end side when right to left", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" dir="rtl" .options=${people}></wk-multi-select>
    `);
    const chevron = el.shadowRoot!.querySelector(".chevron") as HTMLElement;
    const box = el.shadowRoot!.querySelector(".box") as HTMLElement;
    const chevronBox = chevron.getBoundingClientRect();
    const boxRect = box.getBoundingClientRect();
    expect(chevronBox.left + chevronBox.width / 2).to.be.lessThan(boxRect.left + boxRect.width / 2);
    expect(Number.parseFloat(getComputedStyle(box).paddingLeft)).to.be.greaterThan(
      Number.parseFloat(getComputedStyle(box).paddingRight),
    );
  });

  it("hoists the menu onto the top layer", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select hoist label="People" .options=${people}></wk-multi-select>
    `);
    trigger(el).click();
    await el.updateComplete;
    const menu = el.shadowRoot!.querySelector(".menu") as HTMLElement;
    expect(menu.hasAttribute("popover")).to.equal(true);
    expect(menu.matches(":popover-open")).to.equal(true);
    expect(getComputedStyle(menu).position).to.equal("fixed");
  });

  it("removes the last chip in option order with Backspace", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="g,l" .options=${people}></wk-multi-select>
    `);
    keydown(trigger(el), "Backspace");
    await el.updateComplete;
    expect(labels(el)).to.deep.equal(["Grace"]);
    expect(el.value).to.deep.equal(["g"]);
    keydown(trigger(el), "Backspace");
    await el.updateComplete;
    expect(el.value).to.deep.equal([]);
    let notices = 0;
    el.addEventListener("wk-change", () => {
      notices += 1;
    });
    keydown(trigger(el), "Backspace");
    await el.updateComplete;
    expect(notices).to.equal(0);
  });

  it("does not delete stored ids with Backspace while no chips show", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="a,g"></wk-multi-select>
    `);
    expect(el.value).to.deep.equal(["a", "g"]);
    expect(labels(el)).to.deep.equal([]);
    let notices = 0;
    el.addEventListener("wk-change", () => {
      notices += 1;
    });
    keydown(trigger(el), "Backspace");
    await el.updateComplete;
    expect(el.value).to.deep.equal(["a", "g"]);
    expect(notices).to.equal(0);
    el.options = people;
    await el.updateComplete;
    expect(labels(el)).to.deep.equal(["Ada", "Grace"]);
    keydown(trigger(el), "Backspace");
    await el.updateComplete;
    expect(labels(el)).to.deep.equal(["Ada"]);
    expect(el.value).to.deep.equal(["a"]);
  });

  it("removes a chip without changing whether the list is open", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="g,l" .options=${people}></wk-multi-select>
    `);
    trigger(el).click();
    await el.updateComplete;
    const notices: string[][] = [];
    el.addEventListener("wk-change", ((event: CustomEvent<{ value: string[] }>) => {
      notices.push(event.detail.value);
    }) as EventListener);
    const remove = el.shadowRoot!.querySelectorAll(".tag button")[1] as HTMLButtonElement;
    remove.click();
    await el.updateComplete;
    expect(el.value).to.deep.equal(["g"]);
    expect(el.open).to.equal(true);
    expect(notices).to.deep.equal([["g"]]);
    el.open = false;
    await el.updateComplete;
    (el.shadowRoot!.querySelector(".tag button") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.value).to.deep.equal([]);
    expect(el.open).to.equal(false);
  });

  it("does not remove the last id when Backspace is pressed on a chip button", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="g,l" .options=${people}></wk-multi-select>
    `);
    const remove = el.shadowRoot!.querySelector(".tag button") as HTMLButtonElement;
    remove.focus();
    keydown(remove, "Backspace");
    await el.updateComplete;
    expect(el.value).to.deep.equal(["g", "l"]);
  });

  it("refuses edits while disabled and closes an open list", async () => {
    const el = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="a" .options=${people}></wk-multi-select>
    `);
    trigger(el).click();
    await el.updateComplete;
    el.disabled = true;
    await el.updateComplete;
    expect(el.open).to.equal(false);
    trigger(el).click();
    (el.shadowRoot!.querySelector(".tag button") as HTMLButtonElement).click();
    keydown(trigger(el), "Backspace");
    keydown(trigger(el), "ArrowDown");
    await el.updateComplete;
    expect(el.value).to.deep.equal(["a"]);
    expect(labels(el)).to.deep.equal(["Ada"]);
    expect(trigger(el).disabled).to.equal(true);
    expect((el.shadowRoot!.querySelector(".tag button") as HTMLButtonElement).disabled).to.equal(true);
  });

  it("is accessible when open with a choice and when disabled", async () => {
    const open = await fixture<WkMultiSelect>(html`
      <wk-multi-select label="People" value="a" .options=${people}></wk-multi-select>
    `);
    trigger(open).click();
    await open.updateComplete;
    await expect(open).to.be.accessible();
    const disabled = await fixture<WkMultiSelect>(html`
      <wk-multi-select disabled label="People" value="a" .options=${people}></wk-multi-select>
    `);
    await expect(disabled).to.be.accessible();
  });
});
