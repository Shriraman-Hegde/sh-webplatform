import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/form/wk-tag-field/index.js";
import type { WkTagField } from "../../src/components/form/wk-tag-field/index.js";

describe("wk-tag-field", () => {
  it("adds a tag on Enter and removes it from the chip", async () => {
    const el = await fixture<WkTagField>(html`<wk-tag-field label="Labels"></wk-tag-field>`);
    const input = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    input.value = "Draft";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    await el.updateComplete;
    expect(el.tags).to.deep.equal(["Draft"]);
    expect(el.value).to.deep.equal(["Draft"]);
    (el.shadowRoot?.querySelector("button") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(el.tags).to.deep.equal([]);
    expect(el.value).to.deep.equal([]);
  });

  it("injects tags through value", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-tag-field name="labels" value="a, b"></wk-tag-field>
      </form>
    `);
    const el = form.querySelector("wk-tag-field") as WkTagField;
    await el.updateComplete;
    expect(el.value).to.deep.equal(["a", "b"]);
    expect(el.tags).to.deep.equal(["a", "b"]);
    expect([...new FormData(form).getAll("labels")]).to.deep.equal(["a", "b"]);
    el.value = ["c"];
    await el.updateComplete;
    expect(el.tags).to.deep.equal(["c"]);
    expect([...new FormData(form).getAll("labels")]).to.deep.equal(["c"]);
  });
});
