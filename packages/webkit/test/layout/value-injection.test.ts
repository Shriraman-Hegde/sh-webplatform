import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-accordion/index.js";
import "../../src/components/layout/wk-carousel/index.js";
import "../../src/components/layout/wk-command-palette/index.js";
import "../../src/components/layout/wk-data-grid/index.js";
import "../../src/components/layout/wk-pagination/index.js";
import "../../src/components/layout/wk-side-nav/index.js";
import "../../src/components/layout/wk-split/index.js";
import "../../src/components/layout/wk-steps/index.js";
import "../../src/components/layout/wk-tabs/index.js";
import "../../src/components/layout/wk-tree/index.js";
import type { WkAccordion } from "../../src/components/layout/wk-accordion/index.js";
import type { WkCarousel } from "../../src/components/layout/wk-carousel/index.js";
import type { WkCommandPalette } from "../../src/components/layout/wk-command-palette/index.js";
import type { WkDataGrid } from "../../src/components/layout/wk-data-grid/index.js";
import type { WkPagination } from "../../src/components/layout/wk-pagination/index.js";
import type { WkSideNav } from "../../src/components/layout/wk-side-nav/index.js";
import type { WkSplit } from "../../src/components/layout/wk-split/index.js";
import type { WkSteps } from "../../src/components/layout/wk-steps/index.js";
import type { WkTabs } from "../../src/components/layout/wk-tabs/index.js";
import type { WkTree } from "../../src/components/layout/wk-tree/index.js";

describe("layout value injection", () => {
  it("sets the current page, tab, step, and nav item", async () => {
    const pager = await fixture<WkPagination>(html`<wk-pagination value="3" pages="8"></wk-pagination>`);
    expect(pager.value).to.equal(3);
    expect(pager.page).to.equal(3);

    const tabs = await fixture<WkTabs>(html`
      <wk-tabs value="b" .tabs=${[{ id: "a", label: "A" }, { id: "b", label: "B" }]}></wk-tabs>
    `);
    expect(tabs.value).to.equal("b");
    expect(tabs.active).to.equal("b");

    const steps = await fixture<WkSteps>(html`
      <wk-steps value="review" .steps=${[{ id: "draft", label: "Draft" }, { id: "review", label: "Review" }]}></wk-steps>
    `);
    expect(steps.value).to.equal("review");
    expect(steps.active).to.equal("review");

    const nav = await fixture<WkSideNav>(html`
      <wk-side-nav value="files" .items=${[{ id: "inbox", label: "Inbox" }, { id: "files", label: "Files" }]}></wk-side-nav>
    `);
    expect(nav.value).to.equal("files");
    expect(nav.active).to.equal("files");
  });

  it("sets open ids, the slide index, the split, and the filter text", async () => {
    const accordion = await fixture<WkAccordion>(html`<wk-accordion value="a, b" multiple></wk-accordion>`);
    expect(accordion.value).to.deep.equal(["a", "b"]);
    expect(accordion.openIds).to.deep.equal(["a", "b"]);

    const tree = await fixture<WkTree>(html`<wk-tree value="files, notes"></wk-tree>`);
    expect(tree.value).to.deep.equal(["files", "notes"]);
    expect(tree.expanded).to.deep.equal(["files", "notes"]);

    const carousel = await fixture<WkCarousel>(html`<wk-carousel value="1"></wk-carousel>`);
    expect(carousel.value).to.equal(1);
    expect(carousel.index).to.equal(1);

    const split = await fixture<WkSplit>(html`<wk-split value="40"></wk-split>`);
    expect(split.value).to.equal(40);
    expect(split.position).to.equal(40);

    const palette = await fixture<WkCommandPalette>(html`<wk-command-palette value="find"></wk-command-palette>`);
    expect(palette.value).to.equal("find");
    expect(palette.query).to.equal("find");
  });

  it("sets the selected row ids on a data grid", async () => {
    const grid = await fixture<WkDataGrid>(html`
      <wk-data-grid
        selectable
        value="a, b"
        .columns=${[{ key: "name", label: "Name" }]}
        .rows=${[{ id: "a", name: "Ada" }, { id: "b", name: "Bea" }]}
      ></wk-data-grid>
    `);
    expect(grid.value).to.deep.equal(["a", "b"]);
    expect(grid.selected).to.deep.equal(["a", "b"]);
  });
});
