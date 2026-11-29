import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/form/wk-button/index.js";
import "../../src/components/form/wk-checkbox/index.js";
import "../../src/components/form/wk-tag-field/index.js";
import "../../src/components/form/wk-text-field/index.js";
import type { WkCheckbox } from "../../src/components/form/wk-checkbox/index.js";
import type { WkTagField } from "../../src/components/form/wk-tag-field/index.js";
import type { WkTextField } from "../../src/components/form/wk-text-field/index.js";

describe("form association", () => {
  it("submits, resets, and validates a text field", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-text-field name="title" value="Ada"></wk-text-field>
      </form>
    `);
    const field = form.querySelector("wk-text-field") as WkTextField;
    await field.updateComplete;
    expect(new FormData(form).get("title")).to.equal("Ada");

    field.value = "Bea";
    await field.updateComplete;
    expect(new FormData(form).get("title")).to.equal("Bea");
    form.reset();
    await field.updateComplete;
    expect(field.value).to.equal("Ada");

    field.required = true;
    field.value = "";
    await field.updateComplete;
    expect(form.checkValidity()).to.equal(false);
    field.value = "Ada";
    field.error = true;
    field.message = "Taken";
    await field.updateComplete;
    expect(form.checkValidity()).to.equal(false);
  });

  it("submits a checkbox only while it is checked", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-checkbox name="urgent"></wk-checkbox>
      </form>
    `);
    const box = form.querySelector("wk-checkbox") as WkCheckbox;
    await box.updateComplete;
    expect(new FormData(form).get("urgent")).to.equal(null);
    box.checked = true;
    await box.updateComplete;
    expect(new FormData(form).get("urgent")).to.equal("on");
  });

  it("posts one form entry per tag", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-tag-field name="tags" .tags=${["a", "b"]}></wk-tag-field>
      </form>
    `);
    const field = form.querySelector("wk-tag-field") as WkTagField;
    await field.updateComplete;
    expect([...new FormData(form).getAll("tags")]).to.deep.equal(["a", "b"]);
  });

  it("submits the surrounding form from a submit button", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-text-field name="title" value="Ada"></wk-text-field>
        <wk-button type="submit">Save</wk-button>
      </form>
    `);
    let submitted = 0;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitted += 1;
    });
    (form.querySelector("wk-button")?.shadowRoot?.querySelector("button") as HTMLButtonElement).click();
    expect(submitted).to.equal(1);
    expect(new FormData(form).get("title")).to.equal("Ada");
  });
});
