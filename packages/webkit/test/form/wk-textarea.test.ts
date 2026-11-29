import { expect, fixture, html } from "@open-wc/testing";
import { iconRegistry } from "@sh-webplatform/icons";
import { bootstrapWebkit } from "../../src/bootstrap.js";
import "../../src/components/form/wk-textarea/index.js";
import type { WkTextarea } from "../../src/components/form/wk-textarea/index.js";

describe("wk-textarea", () => {
  it("renders a labeled textarea by default", async () => {
    const el = await fixture<WkTextarea>(
      html`<wk-textarea label="Notes" .value=${"Hello"}></wk-textarea>`,
    );
    const textarea = el.shadowRoot?.querySelector("textarea");
    expect(textarea).to.exist;
    expect(textarea?.value).to.equal("Hello");
    expect(el.shadowRoot?.querySelector('[role="toolbar"]')).to.not.exist;
    await expect(el).to.be.accessible();
  });

  it("opts into rich text mode with toolbar", async () => {
    bootstrapWebkit({ icons: iconRegistry });
    const el = await fixture<WkTextarea>(
      html`<wk-textarea
        label="Notes"
        rich
        .value=${"<p>Hi</p>"}
      ></wk-textarea>`,
    );
    expect(el.shadowRoot?.querySelector("textarea")).to.not.exist;
    expect(el.shadowRoot?.querySelector('[role="toolbar"]')).to.exist;
    expect(el.shadowRoot?.querySelector(".editor")).to.exist;
  });

  it("keeps formatting and drops markup the editor must not run", async () => {
    const el = await fixture<WkTextarea>(html`
      <wk-textarea
        rich
        .value=${'<img src="x" onerror="1"><a href="javascript:void(0)">open</a><p><b>Hi</b></p>'}
      ></wk-textarea>
    `);
    const editor = el.shadowRoot?.querySelector(".editor");
    expect(editor?.querySelector("img")).to.equal(null);
    expect(editor?.innerHTML ?? "").to.not.include("onerror");
    expect(editor?.innerHTML ?? "").to.not.include("javascript:");
    expect(editor?.querySelector("b")?.textContent).to.equal("Hi");
    expect(el.value).to.not.include("onerror");
  });

  it("leaves the editor nodes in place while typing", async () => {
    const el = await fixture<WkTextarea>(html`<wk-textarea rich></wk-textarea>`);
    const editor = el.shadowRoot?.querySelector(".editor") as HTMLDivElement;
    editor.innerHTML = "<p>Hi</p>";
    const node = editor.firstChild;
    editor.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    expect(editor.firstChild).to.equal(node);
    expect(el.value).to.include("Hi");
  });
});
