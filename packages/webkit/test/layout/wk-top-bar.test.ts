import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-top-bar/index.js";
import type { WkTopBar } from "../../src/components/layout/wk-top-bar/index.js";

describe("wk-top-bar", () => {
  it("renders the title and named slots", async () => {
    const el = await fixture<WkTopBar>(html`
      <wk-top-bar title="Records">
        <span slot="start">Menu</span>
        <span slot="end">Account</span>
      </wk-top-bar>
    `);
    expect(el.shadowRoot?.querySelector("h1")?.textContent).to.equal("Records");
    const start = el.shadowRoot?.querySelector("slot[name=start]") as HTMLSlotElement;
    expect(start.assignedNodes({ flatten: true }).map((node) => node.textContent?.trim()).join("")).to.equal("Menu");
  });

  it("shows an icon only when one is named", async () => {
    const marked = await fixture<WkTopBar>(html`<wk-top-bar title="Records" icon="folder"></wk-top-bar>`);
    const plain = await fixture<WkTopBar>(html`<wk-top-bar title="Records"></wk-top-bar>`);
    expect(marked.shadowRoot?.querySelector("wk-icon")?.getAttribute("name")).to.equal("folder");
    expect(plain.shadowRoot?.querySelector("wk-icon")).to.equal(null);
  });

  it("shows a subtitle and hides a blank one", async () => {
    const named = await fixture<WkTopBar>(html`<wk-top-bar title="Records" subtitle="Open items"></wk-top-bar>`);
    const blank = await fixture<WkTopBar>(html`<wk-top-bar title="Records" subtitle=""></wk-top-bar>`);
    expect(named.shadowRoot?.querySelector("p")?.textContent).to.equal("Open items");
    expect(blank.shadowRoot?.querySelector("p")).to.equal(null);
  });

  it("hides an empty title and pins when sticky", async () => {
    const el = await fixture<WkTopBar>(html`<wk-top-bar sticky></wk-top-bar>`);
    expect(el.shadowRoot?.querySelector("h1")).to.equal(null);
    expect(el.hasAttribute("sticky")).to.equal(true);
    expect(getComputedStyle(el).position).to.equal("sticky");
  });

  it("stays at the top of the scrolling parent", async () => {
    const scroller = await fixture<HTMLDivElement>(html`
      <div style="height: 120px; overflow: auto;">
        <wk-top-bar title="Records" sticky></wk-top-bar>
        <div style="height: 400px;"></div>
      </div>
    `);
    const bar = scroller.querySelector("wk-top-bar") as HTMLElement;
    scroller.scrollTop = 80;
    const barTop = bar.getBoundingClientRect().top;
    const scrollerTop = scroller.getBoundingClientRect().top;
    expect(Math.abs(barTop - scrollerTop)).to.be.lessThan(2);
  });
});
