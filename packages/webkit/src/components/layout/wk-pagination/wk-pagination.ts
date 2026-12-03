import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-pagination.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export class WkPagination extends WkElement {
  static properties = {
    label: { type: String },
    page: { type: Number, reflect: true },
    pages: { type: Number, reflect: true },
    value: { type: Number },
  };

  declare label: string;
  declare page: number;
  declare pages: number;

  get value(): number {
    return this.page;
  }

  set value(next: number) {
    const page = Number(next);
    if (!Number.isFinite(page) || page === this.page) return;
    this.page = page;
  }

  constructor() {
    super();
    this.label = "";
    this.page = 1;
    this.pages = 1;
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  protected willUpdate(): void {
    const pages = Math.max(1, Math.floor(this.pages) || 1);
    const page = Math.min(pages, Math.max(1, Math.floor(this.page) || 1));
    this.pages = pages;
    this.page = page;
  }

  private go(next: number): void {
    if (next === this.page || next < 1 || next > this.pages) return;
    this.page = next;
    this.dispatchEvent(
      new CustomEvent("wk-change", {
        detail: { page: this.page },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private window(): number[] {
    const total = this.pages;
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const start = Math.max(1, Math.min(this.page - 2, total - 4));
    return Array.from({ length: 5 }, (_, i) => start + i);
  }

  render() {
    const items = this.window();
    return html`
      <nav aria-label=${this.fallback(this.label, "pagination")}>
        <button
          type="button"
          ?disabled=${this.page <= 1}
          @click=${() => this.go(this.page - 1)}
        >
          <wk-icon class="dir" name="chevron-left" size="sm"></wk-icon>
          <span>${this.text("previous")}</span>
        </button>
        ${items[0] > 1
          ? html`<button type="button" aria-label=${this.text("page", { n: 1 })} @click=${() => this.go(1)}>1</button
              ><span aria-hidden="true">…</span>`
          : nothing}
        ${items.map(
          (n) => html`
            <button
              type="button"
              aria-label=${this.text("page", { n })}
              aria-current=${n === this.page ? "page" : nothing}
              @click=${() => this.go(n)}
            >
              ${n}
            </button>
          `,
        )}
        ${items[items.length - 1] < this.pages
          ? html`<span aria-hidden="true">…</span
              ><button type="button" aria-label=${this.text("page", { n: this.pages })} @click=${() => this.go(this.pages)}>
                ${this.pages}
              </button>`
          : nothing}
        <button
          type="button"
          ?disabled=${this.page >= this.pages}
          @click=${() => this.go(this.page + 1)}
        >
          <span>${this.text("next")}</span>
          <wk-icon class="dir" name="chevron-right" size="sm"></wk-icon>
        </button>
      </nav>
    `;
  }
}

defineElement("wk-pagination", WkPagination);

declare global {
  interface HTMLElementTagNameMap {
    "wk-pagination": WkPagination;
  }
}
