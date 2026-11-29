import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/composite/wk-workbench/index.js";
import "../../src/components/form/wk-checkbox/index.js";
import "../../src/components/form/wk-text-field/index.js";
import "../../src/components/layout/wk-avatar/index.js";
import "../../src/components/layout/wk-card/index.js";
import "../../src/components/layout/wk-chip/index.js";
import "../../src/components/layout/wk-data-table/index.js";
import "../../src/components/layout/wk-divider/index.js";
import "../../src/components/layout/wk-drawer/index.js";
import "../../src/components/layout/wk-empty/index.js";
import "../../src/components/layout/wk-menu/index.js";
import "../../src/components/layout/wk-page-shell/index.js";
import "../../src/components/layout/wk-pagination/index.js";
import "../../src/components/layout/wk-popover/index.js";
import "../../src/components/layout/wk-spinner/index.js";
import "../../src/components/layout/wk-status-banner/index.js";
import "../../src/components/layout/wk-toast/index.js";
import "../../src/components/layout/wk-toolbar/index.js";

const tags = [
  ["wk-text-field", html`<wk-text-field label="Title"></wk-text-field>`],
  ["wk-checkbox", html`<wk-checkbox label="Urgent"></wk-checkbox>`],
  ["wk-pagination", html`<wk-pagination page="1" pages="3"></wk-pagination>`],
  ["wk-drawer", html`<wk-drawer heading="Record">Details</wk-drawer>`],
  ["wk-menu", html`<wk-menu label="Actions"><button type="button" value="edit">Edit</button></wk-menu>`],
  ["wk-toast", html`<wk-toast>Saved</wk-toast>`],
  ["wk-avatar", html`<wk-avatar label="Ada"></wk-avatar>`],
  ["wk-empty", html`<wk-empty heading="None">Nothing here</wk-empty>`],
  ["wk-page-shell", html`<wk-page-shell page-title="Home"></wk-page-shell>`],
  ["wk-card", html`<wk-card heading="Record">Body</wk-card>`],
  ["wk-data-table", html`<wk-data-table caption="Records"></wk-data-table>`],
  ["wk-chip", html`<wk-chip>Ada</wk-chip>`],
  ["wk-popover", html`<wk-popover></wk-popover>`],
  ["wk-toolbar", html`<wk-toolbar></wk-toolbar>`],
  ["wk-spinner", html`<wk-spinner></wk-spinner>`],
  ["wk-divider", html`<wk-divider></wk-divider>`],
  ["wk-status-banner", html`<wk-status-banner>Saved</wk-status-banner>`],
  ["wk-workbench", html`<wk-workbench></wk-workbench>`],
] as const;

describe("components that had no test", () => {
  for (const [tag, markup] of tags) {
    it(`upgrades ${tag}`, async () => {
      const el = await fixture(markup);
      expect(el.tagName.toLowerCase()).to.equal(tag);
      expect(el.shadowRoot?.childElementCount).to.be.greaterThan(0);
    });
  }
});
