import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/form/wk-file-drop/index.js";
import type { WkFileDrop } from "../../src/components/form/wk-file-drop/index.js";

describe("wk-file-drop", () => {
  it("records the chosen file name", async () => {
    const el = await fixture<WkFileDrop>(html`<wk-file-drop label="Attach"></wk-file-drop>`);
    const input = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    const transfer = new DataTransfer();
    transfer.items.add(new File(["note"], "brief.txt", { type: "text/plain" }));
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;
    expect(el.files.map((file) => file.name)).to.deep.equal(["brief.txt"]);
    expect(el.shadowRoot?.textContent).to.include("brief.txt");
  });

  it("ignores a file outside accept", async () => {
    const el = await fixture<WkFileDrop>(html`<wk-file-drop label="Attach" accept="image/*"></wk-file-drop>`);
    const input = el.shadowRoot?.querySelector("input") as HTMLInputElement;
    const transfer = new DataTransfer();
    transfer.items.add(new File(["note"], "brief.txt", { type: "text/plain" }));
    transfer.items.add(new File(["img"], "photo.png", { type: "image/png" }));
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;
    expect(el.files.map((file) => file.name)).to.deep.equal(["photo.png"]);
  });

  it("injects files through value", async () => {
    const note = new File(["hi"], "note.txt", { type: "text/plain" });
    const photo = new File(["img"], "photo.png", { type: "image/png" });
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <wk-file-drop name="doc" accept="image/*" multiple></wk-file-drop>
      </form>
    `);
    const el = form.querySelector("wk-file-drop") as WkFileDrop;
    el.value = [note, photo];
    await el.updateComplete;
    expect(el.value.map((file) => file.name)).to.deep.equal(["photo.png"]);
    expect(el.files.map((file) => file.name)).to.deep.equal(["photo.png"]);
    expect((new FormData(form).get("doc") as File).name).to.equal("photo.png");
  });

  it("shows an icon only when one is named", async () => {
    const plain = await fixture<WkFileDrop>(html`<wk-file-drop label="Attach"></wk-file-drop>`);
    const marked = await fixture<WkFileDrop>(html`<wk-file-drop label="Attach" icon="upload"></wk-file-drop>`);
    expect(plain.shadowRoot?.querySelector("wk-icon")).to.equal(null);
    expect(marked.shadowRoot?.querySelector("wk-icon")?.getAttribute("name")).to.equal("upload");
  });

  it("ignores a drop until drop is set", async () => {
    const el = await fixture<WkFileDrop>(html`<wk-file-drop label="Attach"></wk-file-drop>`);
    const label = el.shadowRoot?.querySelector("label") as HTMLElement;
    const transfer = new DataTransfer();
    transfer.items.add(new File(["note"], "brief.txt", { type: "text/plain" }));
    const event = new DragEvent("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: transfer });
    label.dispatchEvent(event);
    await el.updateComplete;
    expect(el.files).to.deep.equal([]);
    expect(el.hasAttribute("drop")).to.equal(false);
  });

  it("records a dropped file when drop is set", async () => {
    const el = await fixture<WkFileDrop>(html`<wk-file-drop label="Attach" drop></wk-file-drop>`);
    const label = el.shadowRoot?.querySelector("label") as HTMLElement;
    const transfer = new DataTransfer();
    transfer.items.add(new File(["note"], "brief.txt", { type: "text/plain" }));
    const event = new DragEvent("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: transfer });
    label.dispatchEvent(event);
    await el.updateComplete;
    expect(el.files.map((file) => file.name)).to.deep.equal(["brief.txt"]);
  });
});
