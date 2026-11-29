import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/form/wk-button/index.js";
import "../../src/components/form/wk-checkbox/index.js";
import "../../src/components/form/wk-file-drop/index.js";
import "../../src/components/form/wk-number-field/index.js";
import "../../src/components/form/wk-pin-field/index.js";
import "../../src/components/form/wk-radio-group/index.js";
import "../../src/components/form/wk-select/index.js";
import "../../src/components/form/wk-switch/index.js";
import "../../src/components/form/wk-tag-field/index.js";
import "../../src/components/form/wk-text-field/index.js";
import type { WkButton } from "../../src/components/form/wk-button/index.js";
import type { WkCheckbox } from "../../src/components/form/wk-checkbox/index.js";
import type { WkFileDrop } from "../../src/components/form/wk-file-drop/index.js";
import type { WkNumberField } from "../../src/components/form/wk-number-field/index.js";
import type { WkPinField } from "../../src/components/form/wk-pin-field/index.js";
import type { WkRadioGroup } from "../../src/components/form/wk-radio-group/index.js";
import type { WkSelect } from "../../src/components/form/wk-select/index.js";
import type { WkSwitch } from "../../src/components/form/wk-switch/index.js";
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

  it("includes a submit button value only for that submission", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-text-field name="title" value="Ada"></wk-text-field>
        <wk-button type="submit" name="action" value="save">Save</wk-button>
      </form>
    `);
    let action: FormDataEntryValue | null = null;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      action = new FormData(form).get("action");
    });
    (form.querySelector("wk-button")?.shadowRoot?.querySelector("button") as HTMLButtonElement).click();
    expect(action).to.equal("save");
    expect(new FormData(form).get("action")).to.equal(null);
    expect(new FormData(form).get("title")).to.equal("Ada");
  });

  it("posts a checkbox or switch value only while it is checked", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-checkbox name="role" value="admin"></wk-checkbox>
        <wk-switch name="mail" value="yes"></wk-switch>
      </form>
    `);
    const box = form.querySelector("wk-checkbox") as WkCheckbox;
    const toggle = form.querySelector("wk-switch") as WkSwitch;
    await box.updateComplete;
    await toggle.updateComplete;
    expect(new FormData(form).get("role")).to.equal(null);
    expect(new FormData(form).get("mail")).to.equal(null);
    box.checked = true;
    toggle.checked = true;
    await box.updateComplete;
    await toggle.updateComplete;
    expect(new FormData(form).get("role")).to.equal("admin");
    expect(new FormData(form).get("mail")).to.equal("yes");
  });

  it("omits an empty radio group and a group with no name", async () => {
    const options = [
      { value: "low", label: "Low" },
      { value: "high", label: "High" },
    ];
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-radio-group name="priority" .options=${options}></wk-radio-group>
        <wk-radio-group .options=${options}></wk-radio-group>
      </form>
    `);
    const [named, unnamed] = [...form.querySelectorAll("wk-radio-group")] as WkRadioGroup[];
    await named.updateComplete;
    await unnamed.updateComplete;
    expect(unnamed.name).to.equal("");
    expect(new FormData(form).get("priority")).to.equal(null);
    expect(new FormData(form).get("wk-radio")).to.equal(null);

    named.required = true;
    await named.updateComplete;
    expect(form.checkValidity()).to.equal(false);

    named.value = "high";
    unnamed.value = "low";
    await named.updateComplete;
    await unnamed.updateComplete;
    expect(new FormData(form).get("priority")).to.equal("high");
    expect(new FormData(form).get("wk-radio")).to.equal(null);
    expect(form.checkValidity()).to.equal(true);
  });

  it("omits list and file values when the control has no name", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-tag-field .tags=${["a", "b"]}></wk-tag-field>
        <wk-file-drop></wk-file-drop>
        <wk-file-drop name="doc"></wk-file-drop>
      </form>
    `);
    const tags = form.querySelector("wk-tag-field") as WkTagField;
    const [unnamedFile, namedFile] = [...form.querySelectorAll("wk-file-drop")] as WkFileDrop[];
    for (const field of [unnamedFile, namedFile]) {
      const input = field.shadowRoot?.querySelector('input[type="file"]') as HTMLInputElement;
      const transfer = new DataTransfer();
      transfer.items.add(new File(["hi"], "note.txt", { type: "text/plain" }));
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await field.updateComplete;
    }
    await tags.updateComplete;
    const posted = new FormData(form);
    expect(posted.get("value")).to.equal(null);
    expect(posted.get("file")).to.equal(null);
    expect(posted.get("tags")).to.equal(null);
    expect((posted.get("doc") as File).name).to.equal("note.txt");
  });

  it("posts the select value", async () => {
    const options = [
      { value: "alpha", label: "Alpha" },
      { value: "beta", label: "Beta" },
    ];
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-select name="team" required .options=${options}></wk-select>
      </form>
    `);
    const select = form.querySelector("wk-select") as WkSelect;
    await select.updateComplete;
    expect(select.value).to.equal("");
    expect(new FormData(form).get("team")).to.equal("");
    expect(form.checkValidity()).to.equal(false);
    select.value = "beta";
    await select.updateComplete;
    expect(new FormData(form).get("team")).to.equal("beta");
    expect(form.checkValidity()).to.equal(true);
  });

  it("validates number, pin, and tag fields without a bad anchor", async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-number-field name="count" required error message="Bad"></wk-number-field>
        <wk-pin-field name="pin" required></wk-pin-field>
        <wk-tag-field name="tags" error message="Bad" .tags=${["a"]}></wk-tag-field>
        <wk-button required>Save</wk-button>
      </form>
    `);
    const number = form.querySelector("wk-number-field") as WkNumberField;
    const pin = form.querySelector("wk-pin-field") as WkPinField;
    const tags = form.querySelector("wk-tag-field") as WkTagField;
    const button = form.querySelector("wk-button") as WkButton;
    await number.updateComplete;
    await pin.updateComplete;
    await tags.updateComplete;
    await button.updateComplete;
    expect(new FormData(form).get("count")).to.equal("0");
    expect(number.internals.validity.customError).to.equal(true);
    expect(pin.internals.validity.valueMissing).to.equal(true);
    expect(tags.internals.validity.customError).to.equal(true);
    expect(form.checkValidity()).to.equal(false);

    number.error = false;
    await number.updateComplete;
    expect(number.internals.validity.valid).to.equal(true);
    expect(button.internals.validity.valid).to.equal(true);
  });
});
