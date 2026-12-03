import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-menubar.css";
import { WkElement, watchOverlay, type OverlayWatch } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export type WkMenuBarCommand = {
  type?: "command";
  value?: string;
  label?: string;
  icon?: string;
  shortcut?: string;
  disabled?: boolean;
  separator?: boolean;
  group?: string;
  checked?: boolean;
};

export type WkMenuBarItem = { id: string; label: string; items: Array<WkMenuBarCommand | { type: "separator" }> };

const gap = 4;
let barSerial = 0;

type WkMenuBarEntry = WkMenuBarCommand | { type: "separator" };

function isSeparator(item: WkMenuBarEntry): item is { type: "separator" } {
  return item.type === "separator" || ("separator" in item && item.separator === true);
}

function isLetter(key: string): boolean {
  return /^\p{L}$/u.test(key);
}

export class WkMenubar extends WkElement {
  static properties = {
    label: { type: String },
    menus: { attribute: false },
    open: { type: String },
    tabStop: { state: true },
  };

  declare label: string;
  declare menus: WkMenuBarItem[];
  declare open: string;
  declare tabStop: string;

  #uid = `wk-menubar-${++barSerial}`;
  #keyboard = false;
  #focusEnd = false;
  #overlay?: OverlayWatch;

  constructor() {
    super();
    this.label = "";
    this.menus = [];
    this.open = "";
    this.tabStop = "";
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

  protected willUpdate(): void {
    if (!this.menus.some((menu) => menu.id === this.tabStop)) this.tabStop = this.menus[0]?.id ?? "";
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("open") || changed.has("menus")) this.#sync();
    this.#overlay?.sync();
    if (!changed.has("open") || !this.open || !this.#keyboard) return;
    this.#keyboard = false;
    const end = this.#focusEnd;
    this.#focusEnd = false;
    this.#focusEnabled(this.open, end);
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

  #rows(id: string): HTMLButtonElement[] {
    return [...(this.#panel(id)?.querySelectorAll<HTMLButtonElement>("button.item") ?? [])];
  }

  #enabled(id: string): HTMLButtonElement[] {
    return this.#rows(id).filter((row) => row.getAttribute("aria-disabled") !== "true");
  }

  #focusEnabled(id: string, end: boolean): void {
    const rows = this.#enabled(id);
    if (!rows.length) {
      this.#trigger(id)?.focus();
      return;
    }
    (end ? rows[rows.length - 1] : rows[0])?.focus();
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
    this.tabStop = id;
    this.open = this.open === id ? "" : id;
  }

  #choose(menuId: string, item: WkMenuBarCommand): void {
    if (item.disabled || isSeparator(item)) return;
    const id = menuId;
    this.open = "";
    this.tabStop = id;
    this.#trigger(id)?.focus();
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

  #moveTop(next: string, openNeighbor: boolean): void {
    this.tabStop = next;
    if (!openNeighbor) {
      this.#trigger(next)?.focus();
      return;
    }
    this.#focusEnd = false;
    if (this.open === next) {
      this.#focusEnabled(next, false);
      return;
    }
    this.#keyboard = true;
    this.open = next;
  }

  #matchLetter(key: string, rows: HTMLButtonElement[]): void {
    if (key.length !== 1 || !rows.length) return;
    const active = (this.renderRoot as ShadowRoot).activeElement;
    const start = rows.findIndex((row) => row === active);
    const needle = key.toLocaleLowerCase();
    for (let step = 1; step <= rows.length; step += 1) {
      const row = rows[(Math.max(start, 0) + step) % rows.length];
      const label = (row?.querySelector(".label")?.textContent ?? row?.textContent ?? "").trim().toLocaleLowerCase();
      if (label.startsWith(needle)) {
        if (row?.classList.contains("trigger")) this.tabStop = row.dataset.id ?? this.tabStop;
        row?.focus();
        return;
      }
    }
  }

  #onKey(event: KeyboardEvent): void {
    if (!this.menus.length || event.altKey || event.ctrlKey || event.metaKey) return;
    const active = (this.renderRoot as ShadowRoot).activeElement;
    const inPanel = active instanceof HTMLElement && Boolean(active.closest(".panel"));
    const current = inPanel ? this.open : active instanceof HTMLElement ? active.dataset.id ?? this.tabStop : this.tabStop;

    if (event.key === "Escape" && this.open) {
      event.preventDefault();
      const id = this.open;
      this.open = "";
      this.tabStop = id;
      this.#trigger(id)?.focus();
      return;
    }
    if (event.key === "Tab" && this.open) {
      this.open = "";
      return;
    }

    if (!inPanel) {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        this.#moveTop(this.#step(current || this.menus[0].id, event.key === "ArrowRight" ? 1 : -1), Boolean(this.open));
        return;
      }
      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const next = event.key === "Home" ? this.menus[0].id : this.menus[this.menus.length - 1].id;
        this.#moveTop(next, Boolean(this.open));
        return;
      }
      if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const id = current || this.menus[0].id;
        this.tabStop = id;
        this.#focusEnd = event.key === "ArrowUp";
        if (this.open === id) {
          this.#focusEnabled(id, this.#focusEnd);
          return;
        }
        this.#keyboard = true;
        this.open = id;
        return;
      }
      if (isLetter(event.key)) {
        this.#matchLetter(event.key, [...this.renderRoot.querySelectorAll<HTMLButtonElement>("button.trigger")]);
      }
      return;
    }

    const rows = this.#rows(this.open);
    const index = rows.indexOf(active as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!rows.length) return;
      const next = event.key === "ArrowDown"
        ? (Math.max(index, 0) + 1) % rows.length
        : (index <= 0 ? rows.length : index) - 1;
      rows[next]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      (event.key === "Home" ? rows[0] : rows[rows.length - 1])?.focus();
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      this.#moveTop(this.#step(this.open, event.key === "ArrowRight" ? 1 : -1), true);
    } else if (isLetter(event.key)) {
      event.preventDefault();
      this.#matchLetter(event.key, rows);
    }
  }

  render() {
    return html`
      <div class="bar" part="bar" role="menubar" aria-label=${this.fallback(this.label, "menu")} aria-orientation="horizontal" @keydown=${this.#onKey}>
        ${this.menus.map((menu) => {
          const reserve = menu.items.some((item) => !isSeparator(item) && (item.icon?.trim() || item.group));
          const expanded = this.open === menu.id;
          const checkedGroups = new Set<string>();
          return html`
            <div class="menu">
              <button
                class="trigger"
                part="trigger"
                type="button"
                role="menuitem"
                data-id=${menu.id}
                tabindex=${menu.id === this.tabStop ? "0" : "-1"}
                aria-haspopup="menu"
                aria-expanded=${expanded ? "true" : "false"}
                aria-controls=${`${this.#uid}-${menu.id}`}
                @click=${() => this.#toggle(menu.id)}
              >
                <span class="label">${menu.label}</span>
              </button>
              <div
                id=${`${this.#uid}-${menu.id}`}
                class="panel"
                part="menu"
                popover="manual"
                role="menu"
                aria-label=${menu.label}
                data-id=${menu.id}
              >
                ${menu.items.map((item) => {
                  if (isSeparator(item)) return html`<div class="rule" part="separator" role="separator"></div>`;
                  const group = item.group?.trim() ?? "";
                  let checked = false;
                  if (group && item.checked && !checkedGroups.has(group)) {
                    checkedGroups.add(group);
                    checked = true;
                  }
                  const icon = checked ? "check" : item.icon?.trim();
                  return html`
                    <button
                      class="item"
                      part="item"
                      type="button"
                      role=${group ? "menuitemradio" : "menuitem"}
                      tabindex="-1"
                      aria-disabled=${item.disabled ? "true" : "false"}
                      aria-checked=${group ? (checked ? "true" : "false") : nothing}
                      aria-keyshortcuts=${item.shortcut || nothing}
                      @click=${() => this.#choose(menu.id, item)}
                    >
                      ${icon
                        ? html`<wk-icon name=${icon} size="sm"></wk-icon>`
                        : reserve
                          ? html`<span class="glyph"></span>`
                          : nothing}
                      <span class="label">${item.label ?? ""}</span>
                      ${item.shortcut ? html`<span class="shortcut" aria-hidden="true">${item.shortcut}</span>` : nothing}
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
