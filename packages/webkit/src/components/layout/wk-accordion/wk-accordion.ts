import { html } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-accordion.css";
import { idList, WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export type WkAccordionItem = { id: string; title: string; icon?: string };

export class WkAccordion extends WkElement {
  static properties = {
    items: { attribute: false },
    openIds: { attribute: false },
    value: { type: String },
    multiple: { type: Boolean, reflect: true },
  };

  declare items: WkAccordionItem[];
  declare openIds: string[];
  declare multiple: boolean;

  get value(): string[] {
    return [...this.openIds];
  }

  set value(next: string[] | string) {
    this.openIds = idList(next);
  }

  constructor() {
    super();
    this.items = [];
    this.openIds = [];
    this.multiple = false;
  }

  static styles = [
    WkElement.styles,
    cssText(wkStyles),
  ];

  private isOpen(id: string): boolean {
    return this.openIds.includes(id);
  }

  private toggle(id: string) {
    const open = this.isOpen(id);
    if (this.multiple) {
      this.openIds = open
        ? this.openIds.filter((x) => x !== id)
        : [...this.openIds, id];
    } else {
      this.openIds = open ? [] : [id];
    }
    this.dispatchEvent(
      new CustomEvent("wk-change", {
        detail: { openIds: [...this.openIds] },
        bubbles: true,
        composed: true,
      }),
    );
  }

  render() {
    return html`
      ${this.items.map(
        (item) => html`
          <div class="item">
            <button
              type="button"
              aria-expanded=${this.isOpen(item.id) ? "true" : "false"}
              aria-controls="panel-${item.id}"
              id="header-${item.id}"
              @click=${() => this.toggle(item.id)}
            >
              <span class="title">
                ${item.icon
                  ? html`<wk-icon name=${item.icon} size="sm"></wk-icon>`
                  : null}
                ${item.title}
              </span>
              <span class="chevron" aria-hidden="true"></span>
            </button>
            ${this.isOpen(item.id)
              ? html`<div
                  class="panel"
                  role="region"
                  id="panel-${item.id}"
                  aria-labelledby="header-${item.id}"
                >
                  <slot name=${item.id}></slot>
                </div>`
              : null}
          </div>
        `,
      )}
    `;
  }
}

defineElement("wk-accordion", WkAccordion);

declare global {
  interface HTMLElementTagNameMap {
    "wk-accordion": WkAccordion;
  }
}
