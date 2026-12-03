import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-context-menu.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export type WkContextItem = {
  value: string;
  label: string;
  icon?: string;
  disabled?: boolean;
};

export class WkContextMenu extends WkElement {
  static properties = {
    label: { type: String },
    items: { attribute: false },
    open: { type: Boolean, reflect: true },
  };

  declare label: string;
  declare items: WkContextItem[];
  declare open: boolean;

  #x = 0;
  #y = 0;

  constructor() {
    super();
    this.label = "";
    this.items = [];
    this.open = false;
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  private panel?: HTMLElement;

  protected firstUpdated(): void {
    this.panel = this.renderRoot.querySelector(".panel") ?? undefined;
  }

  protected updated(changed: Map<string, unknown>): void {
    if (!changed.has("open") || !this.open) return;
    this.place();
    this.renderRoot.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }

  private openAt(event: MouseEvent): void {
    event.preventDefault();
    this.#x = event.clientX;
    this.#y = event.clientY;
    this.open = true;
    const panel = this.panel;
    if (panel && "showPopover" in panel && !panel.matches(":popover-open")) panel.showPopover();
    this.place();
  }

  private place(): void {
    const panel = this.panel;
    if (!panel) return;
    const margin = 8;
    const box = panel.getBoundingClientRect();
    const width = box.width || 160;
    const height = box.height || 40;
    const left = Math.max(margin, Math.min(this.#x, window.innerWidth - width - margin));
    const top = Math.max(margin, Math.min(this.#y, window.innerHeight - height - margin));
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }

  private close(): void {
    this.open = false;
    this.panel?.hidePopover?.();
  }

  private onToggle(): void {
    if (!this.panel?.matches(":popover-open")) this.open = false;
  }

  private choose(item: WkContextItem): void {
    if (item.disabled) return;
    this.close();
    this.dispatchEvent(
      new CustomEvent("wk-select", { detail: { value: item.value }, bubbles: true, composed: true }),
    );
  }

  private onKey(event: KeyboardEvent): void {
    const items = [...this.renderRoot.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const current = event.target instanceof HTMLButtonElement ? items.indexOf(event.target) : -1;
    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
      return;
    }
    if (!items.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.key === "ArrowDown"
        ? (Math.max(current, 0) + 1) % items.length
        : (current <= 0 ? items.length : current) - 1;
      items[next]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  render() {
    return html`
      <div class="target" @contextmenu=${this.openAt}><slot></slot></div>
      <div
        class="panel"
        part="menu"
        popover="auto"
        role="menu"
        aria-label=${this.fallback(this.label, "contextMenu")}
        @keydown=${this.onKey}
        @toggle=${this.onToggle}
      >
        ${this.items.map((item) => {
          const icon = item.icon?.trim();
          return html`
            <button
              type="button"
              role="menuitem"
              ?disabled=${item.disabled}
              @click=${() => this.choose(item)}
            >
              ${icon ? html`<wk-icon name=${icon} size="sm"></wk-icon>` : nothing}
              <span>${item.label}</span>
            </button>
          `;
        })}
      </div>
    `;
  }
}

defineElement("wk-context-menu", WkContextMenu);

declare global {
  interface HTMLElementTagNameMap {
    "wk-context-menu": WkContextMenu;
  }
}
