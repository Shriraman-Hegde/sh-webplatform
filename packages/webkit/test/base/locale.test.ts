import { expect, fixture, html } from "@open-wc/testing";
import { registerMessages } from "../../src/base/index.js";
import "../../src/components/layout/wk-pagination/index.js";
import type { WkPagination } from "../../src/components/layout/wk-pagination/index.js";

describe("locale", () => {
  it("keeps an authored language and direction", async () => {
    const el = await fixture<WkPagination>(html`<wk-pagination lang="fr" dir="rtl"></wk-pagination>`);
    expect(el.getAttribute("lang")).to.equal("fr");
    expect(el.getAttribute("dir")).to.equal("rtl");
    expect(el.shadowRoot?.querySelector("nav")?.getAttribute("aria-label")).to.equal("Pagination");
  });

  it("uses registered words and inherits the document language", async () => {
    registerMessages("fr", { previous: "Précédent", next: "Suivant", pagination: "Pages" });
    document.documentElement.lang = "fr";
    const el = await fixture<WkPagination>(html`<wk-pagination></wk-pagination>`);
    await el.updateComplete;
    expect(el.getAttribute("lang")).to.equal("fr");
    expect(el.shadowRoot?.querySelector("nav")?.getAttribute("aria-label")).to.equal("Pages");
    expect(el.shadowRoot?.textContent).to.include("Précédent");
    expect(el.shadowRoot?.textContent).to.include("Suivant");
    document.documentElement.lang = "";
  });
});
