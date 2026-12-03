import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-menubar.css";
import { WkElement, watchOverlay, type OverlayWatch } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export type WkMenuBarCommand = {
  value?: string;
  label?: string;
  icon?: string;
  shortcut?: string;
  disabled?: boolean;
  separator?: boolean;
};

export type WkMenuBarItem = { id: string; label: string; items: WkMenuBarCommand[] };

const gap = 4;

export class WkMenubar extends WkElement {
  static properties = {
    label: { type: String },
    menus: { attribute: false },
    open: { type: String },
  };

  declare label: string;
  declare menus: WkMenuBarItem[];
  declare open: string;

  #keyboard = false;
  #focusEnd = false;
  #overlay?: OverlayWatch;

  constructor() {
    super();
    this.label = "Menu";
    this.menus = [];
    this.open = "";
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("pointerdown", this.#onDocPointer);
    this.#overlay = watchOverlay(() => this.#place(this.open), () => Boolean(this.open));
  }

  disconnectedCallback(): void {
    document.removeEventListener("pointerdown", this.#onDocPointer);
    this.#overlay?.stop();
    super.disconnectedCallback();
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("open") || changed.has("menus")) this.#sync();
    this.#overlay?.sync();
    if (!changed.has("open") || !this.open || !this.#keyboard) return;
    this.#keyboard = false;
    const end = this.#focusEnd;
    this.#focusEnd = false;
    this.#focusCommand(this.open, end ? -1 : 0);
  }

  #onDocPointer = (event: Event): void => {
    if (!this.open) return;
    if (event.composedPath().includes(this)) return;
    this.open = "";
  };

  #trigger(id: string): HTMLButtonElement | null {
    return this.renderRoot.querySelector(`button.trigger[data-id="${CSS.escape(id)}"]`);
  }

  #panel(id: string): HTMLElement | null {
    return this.renderRoot.querySelector(`.panel[data-id="${CSS.escape(id)}"]`);
  }

  #commands(id: string): HTMLButtonElement[] {
    return [...(this.#panel(id)?.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not(:disabled)") ?? [])];
  }

  #focusCommand(id: string, index: number): void {
    const items = this.#commands(id);
    if (!items.length) return;
    const next = index < 0 ? items.length - 1 : index;
    items[next]?.focus();
  }

  #sync(): void {
    for (const menu of this.menus) {
      const panel = this.#panel(menu.id);
      if (!panel || !("showPopover" in panel)) continue;
      const shown = panel.matches(":popover-open");
      if (menu.id === this.open) {
        if (!shown) panel.showPopover();
        this.#place(menu.id);
      } else if (shown) {
        panel.hidePopover();
      }
    }
    if (!this.open) return;
    const id = this.open;
    requestAnimationFrame(() => {
      if (this.open === id) this.#place(id);
    });
  }

  #place(id: string): void {
    const trigger = this.#trigger(id);
    const panel = this.#panel(id);
    if (!trigger || !panel) return;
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
  }

  #toggle(id: string): void {
    this.#keyboard = false;
    this.open = this.open === id ? "" : id;
  }

  #hover(id: string): void {
    if (!this.open || this.open === id) return;
    this.#keyboard = false;
    this.open = id;
  }

  #choose(item: WkMenuBarCommand): void {
    if (item.disabled || item.separator) return;
    this.open = "";
    this.dispatchEvent(
      new CustomEvent("wk-select", {
        detail: { value: item.value ?? "" },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #step(id: string, delta: number): string {
    const ids = this.menus.map((menu) => menu.id);
    if (!ids.length) return "";
    const index = Math.max(0, ids.indexOf(id));
    return ids[(index + delta + ids.length) % ids.length] ?? "";
  }

  #onKey(event: KeyboardEvent): void {
    if (!this.menus.length) return;
    const active = (this.renderRoot as ShadowRoot).activeElement;
    const inPanel = active instanceof HTMLElement && Boolean(active.closest(".panel"));
    const current = inPanel ? this.open : active instanceof HTMLElement ? active.dataset.id ?? this.open : this.open;

    if (event.key === "Escape") {
      if (!this.open) return;
      event.preventDefault();
      const id = this.open;
      this.open = "";
      this.#trigger(id)?.focus();
      return;
    }

    if (!inPanel) {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const next = this.#step(current || this.menus[0].id, event.key === "ArrowRight" ? 1 : -1);
        if (this.open) {
          this.#keyboard = true;
          this.open = next;
        }
        this.#trigger(next)?.focus();
        return;
      }
      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const next = event.key === "Home" ? this.menus[0].id : this.menus[this.menus.length - 1].id;
        if (this.open) {
          this.#keyboard = true;
          this.open = next;
        }
        this.#trigger(next)?.focus();
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const id = current || this.menus[0].id;
        this.#focusEnd = event.key === "ArrowUp";
        if (this.open === id) {
          this.#focusCommand(id, this.#focusEnd ? -1 : 0);
          return;
        }
        this.#keyboard = true;
        this.open = id;
      }
      return;
    }

    const items = this.#commands(this.open);
    const index = items.indexOf(active as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!items.length) return;
      const next = event.key === "ArrowDown"
        ? (Math.max(index, 0) + 1) % items.length
        : (index <= 0 ? items.length : index) - 1;
      items[next]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      this.#focusCommand(this.open, event.key === "Home" ? 0 : -1);
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const next = this.#step(this.open, event.key === "ArrowRight" ? 1 : -1);
      this.#keyboard = true;
      this.open = next;
    }
  }

  render() {
    return html`
      <div class="bar" part="bar" role="menubar" aria-label=${this.label} aria-orientation="horizontal" @keydown=${this.#onKey}>
        ${this.menus.map((menu) => {
          const reserve = menu.items.some((item) => item.icon?.trim());
          const expanded = this.open === menu.id;
          return html`
            <div class="menu">
              <button
                class="trigger"
                part="trigger"
                type="button"
                role="menuitem"
                data-id=${menu.id}
                aria-haspopup="menu"
                aria-expanded=${expanded ? "true" : "false"}
                aria-controls=${`menu-${menu.id}`}
                @click=${() => this.#toggle(menu.id)}
                @mouseenter=${() => this.#hover(menu.id)}
              >
                ${menu.label}
              </button>
              <div
                id=${`menu-${menu.id}`}
                class="panel"
                part="menu"
                popover="manual"
                role="menu"
                aria-label=${menu.label}
                data-id=${menu.id}
              >
                ${menu.items.map((item) => {
                  if (item.separator) return html`<div class="rule" part="separator" role="separator"></div>`;
                  const icon = item.icon?.trim();
                  return html`
                    <button
                      class="item"
                      part="item"
                      type="button"
                      role="menuitem"
                      ?disabled=${item.disabled}
                      @click=${() => this.#choose(item)}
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
              </div>
            </div>
          `;
        })}
      </div>
    `;
  }
}

defineElement("wk-menubar", WkMenubar);

declare global {
  interface HTMLElementTagNameMap {
    "wk-menubar": WkMenubar;
  }
}
