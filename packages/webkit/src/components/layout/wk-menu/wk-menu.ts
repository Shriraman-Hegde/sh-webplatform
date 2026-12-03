import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-menu.css";
import { WkElement, watchOverlay, type OverlayWatch } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export type WkMenuItem = {
  value?: string;
  label?: string;
  icon?: string;
  shortcut?: string;
  disabled?: boolean;
  separator?: boolean;
};

const gap = 4;

export class WkMenu extends WkElement {
  static properties = {
    label: { type: String },
    open: { type: Boolean, reflect: true },
    items: { attribute: false },
  };

  declare label: string;
  declare open: boolean;
  declare items: WkMenuItem[];

  #keyboard = false;
  #focusEnd = false;
  #overlay?: OverlayWatch;

  constructor() {
    super();
    this.label = "Actions";
    this.open = false;
    this.items = [];
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("pointerdown", this.#onDocPointer);
    this.#overlay = watchOverlay(this.#place, () => this.open);
  }

  disconnectedCallback(): void {
    document.removeEventListener("pointerdown", this.#onDocPointer);
    this.#overlay?.stop();
    super.disconnectedCallback();
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("open")) this.#sync();
    this.#overlay?.sync();
    if (!changed.has("open") || !this.open || !this.#keyboard) return;
    this.#keyboard = false;
    const end = this.#focusEnd;
    this.#focusEnd = false;
    this.#focusAt(end);
  }

  #onDocPointer = (event: Event): void => {
    if (!this.open) return;
    if (event.composedPath().includes(this)) return;
    this.open = false;
  };

  #panel(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  #commands(): HTMLButtonElement[] {
    const own = [...this.renderRoot.querySelectorAll<HTMLButtonElement>(".panel [role=menuitem]:not(:disabled)")];
    const slot = this.renderRoot.querySelector("slot");
    const slotted = (slot?.assignedElements({ flatten: true }) ?? []).filter(
      (node): node is HTMLButtonElement => node instanceof HTMLButtonElement && !node.disabled,
    );
    return [...own, ...slotted];
  }

  #focusAt(end: boolean): void {
    const items = this.#commands();
    (end ? items[items.length - 1] : items[0])?.focus();
  }

  #sync(): void {
    const panel = this.#panel();
    if (!panel || !("showPopover" in panel)) return;
    const shown = panel.matches(":popover-open");
    if (this.open && !shown) panel.showPopover();
    else if (!this.open && shown) panel.hidePopover();
    if (this.open) {
      this.#place();
      requestAnimationFrame(() => {
        if (this.open) this.#place();
      });
    }
  }

  #place = (): void => {
    const trigger = this.renderRoot.querySelector(".trigger");
    const panel = this.#panel();
    if (!trigger || !panel || !this.open) return;
    const rect = trigger.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const width = box.width || 192;
    const height = box.height || 40;
    const below = window.innerHeight - rect.bottom;
    const top = below < height + gap && rect.top > below
      ? Math.max(8, rect.top - height - gap)
      : rect.bottom + gap;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
  };

  #toggle(): void {
    this.#keyboard = false;
    this.open = !this.open;
  }

  #onTriggerKey(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      event.preventDefault();
      this.open = false;
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    this.#focusEnd = event.key === "ArrowUp";
    if (this.open) {
      this.#focusAt(this.#focusEnd);
      return;
    }
    this.#keyboard = true;
    this.open = true;
  }

  #onMenuKey(event: KeyboardEvent): void {
    const items = this.#commands();
    const current = items.findIndex((item) => event.composedPath().includes(item));
    if (event.key === "Escape") {
      event.preventDefault();
      this.open = false;
      this.renderRoot.querySelector<HTMLButtonElement>(".trigger")?.focus();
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

  #onSlot(): void {
    const slot = this.renderRoot.querySelector("slot");
    for (const node of slot?.assignedElements({ flatten: true }) ?? []) {
      if (node instanceof HTMLButtonElement && !node.getAttribute("role")) {
        node.setAttribute("role", "menuitem");
      }
    }
  }

  #choose(event: Event): void {
    const button = event
      .composedPath()
      .find((node): node is HTMLButtonElement => node instanceof HTMLButtonElement);
    if (!button || button.classList.contains("trigger") || button.disabled) return;
    const value = button.value || button.textContent?.trim() || "";
    this.open = false;
    this.dispatchEvent(new CustomEvent("wk-select", { detail: { value }, bubbles: true, composed: true }));
  }

  render() {
    const reserve = this.items.some((item) => item.icon?.trim());
    return html`
      <button
        class="trigger"
        part="trigger"
        type="button"
        aria-haspopup="menu"
        aria-expanded=${this.open ? "true" : "false"}
        aria-controls="menu"
        @click=${this.#toggle}
        @keydown=${this.#onTriggerKey}
      >
        <span>${this.label}</span>
        <wk-icon class="chevron" name="chevron-down" size="sm"></wk-icon>
      </button>
      <div
        id="menu"
        class="panel"
        part="menu"
        popover="manual"
        role="menu"
        aria-label=${this.label}
        @keydown=${this.#onMenuKey}
        @click=${this.#choose}
      >
        ${this.items.map((item) => {
          if (item.separator) return html`<div class="rule" part="separator" role="separator"></div>`;
          const icon = item.icon?.trim();
          return html`
            <button
              class="item"
              part="item"
              type="button"
              role="menuitem"
              value=${item.value ?? ""}
              ?disabled=${item.disabled}
            >
              ${icon
                ? html`<wk-icon name=${icon} size="sm"></wk-icon>`
                : reserve
                  ? html`<span class="glyph"></span>`
                  : nothing}
              <span class="label">${item.label ?? ""}</span>
              ${item.shortcut ? html`<span class="shortcut">${item.shortcut}</span>` : nothing}
            </button>
          `;
        })}
        <slot @slotchange=${this.#onSlot}></slot>
      </div>
    `;
  }
}

defineElement("wk-menu", WkMenu);

declare global {
  interface HTMLElementTagNameMap {
    "wk-menu": WkMenu;
  }
}
