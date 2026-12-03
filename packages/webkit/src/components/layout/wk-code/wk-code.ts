import { html, nothing, type TemplateResult } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-code.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export class WkCode extends WkElement {
  static properties = {
    label: { type: String },
    block: { type: Boolean, reflect: true },
    copy: { type: Boolean, reflect: true },
    wrap: { type: Boolean, reflect: true },
  };

  declare label: string;
  declare block: boolean;
  declare copy: boolean;
  declare wrap: boolean;

  #note: "" | "copied" | "failed" = "";
  #timer = 0;

  constructor() {
    super();
    this.label = "";
    this.block = false;
    this.copy = false;
    this.wrap = false;
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  override disconnectedCallback(): void {
    window.clearTimeout(this.#timer);
    super.disconnectedCallback();
  }

  private async onCopy(): Promise<void> {
    const text = this.textContent ?? "";
    try {
      await navigator.clipboard.writeText(text);
      this.#note = "copied";
      this.dispatchEvent(
        new CustomEvent("wk-copy", { detail: { text }, bubbles: true, composed: true }),
      );
    } catch {
      this.#note = "failed";
    }
    this.requestUpdate();
    window.clearTimeout(this.#timer);
    this.#timer = window.setTimeout(() => {
      this.#note = "";
      this.requestUpdate();
    }, 1600);
  }

  private copyButton(): TemplateResult {
    const note = this.#note;
    const label = note === "copied" ? this.text("copied") : note === "failed" ? this.text("copyFailed") : this.text("copy");
    return html`
      <button type="button" @click=${this.onCopy}>
        <wk-icon name=${note === "copied" ? "check" : "copy"} size="sm"></wk-icon>
        <span>${label}</span>
      </button>
    `;
  }

  render() {
    const label = this.label.trim();
    if (!this.block) {
      return html`
        <span class="inline">
          <code part="code"><slot></slot></code>
          ${this.copy ? this.copyButton() : nothing}
        </span>
      `;
    }
    return html`
      <div class="frame">
        ${label || this.copy
          ? html`<header>
              ${label ? html`<span class="label">${label}</span>` : html`<span></span>`}
              ${this.copy ? this.copyButton() : nothing}
            </header>`
          : nothing}
        <pre part="block"><code><slot></slot></code></pre>
      </div>
    `;
  }
}

defineElement("wk-code", WkCode);

declare global {
  interface HTMLElementTagNameMap {
    "wk-code": WkCode;
  }
}
