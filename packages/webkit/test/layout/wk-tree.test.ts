import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-tree/index.js";
import type { WkTree } from "../../src/components/layout/wk-tree/index.js";

describe("wk-tree", () => {
  it("expands a branch", async () => {
    const el = await fixture<WkTree>(html`
      <wk-tree
        .nodes=${[{ id: "files", label: "Files", children: [{ id: "brief", label: "Brief" }] }]}
      ></wk-tree>
    `);
    (el.shadowRoot?.querySelector("button") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.expanded).to.deep.equal(["files"]);
    expect(el.shadowRoot?.textContent).to.include("Brief");
    const leaf = [...(el.shadowRoot?.querySelectorAll("[role=treeitem]") ?? [])].find(
      (item) => !item.querySelector("[role=treeitem]"),
    );
    expect(leaf?.hasAttribute("aria-expanded")).to.equal(false);
  });

  it("selects a leaf and opens a branch from the keyboard", async () => {
    const el = await fixture<WkTree>(html`
      <wk-tree
        .nodes=${[{ id: "files", label: "Files", icon: "folder", children: [{ id: "brief", label: "Brief" }] }]}
      ></wk-tree>
    `);
    const branch = el.shadowRoot?.querySelector("button") as HTMLButtonElement;
    branch.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await el.updateComplete;
    expect(el.expanded).to.deep.equal(["files"]);
    const leaf = el.shadowRoot?.querySelector("button[data-id=brief]") as HTMLButtonElement;
    leaf.click();
    await el.updateComplete;
    expect(el.selected).to.equal("brief");
    expect(leaf.closest("[role=treeitem]")?.getAttribute("aria-selected")).to.equal("true");
  });
});
