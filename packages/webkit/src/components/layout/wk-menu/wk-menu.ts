import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-menu.css";
import { WkElement, watchOverlay, type OverlayWatch } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export type WkMenuCommand = {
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

export type WkMenuSeparator = { type: "separator" };

export type WkMenuItem = WkMenuCommand | WkMenuSeparator;

const gap = 4;
let menuSerial = 0;

function isSeparator(item: WkMenuItem): item is WkMenuSeparator {
  return item.type === "separator" || ("separator" in item && item.separator === true);
}

function isLetter(key: string): boolean {
  return /^\p{L}$/u.test(key);
}

export class WkMenu extends WkElement {
  static properties = {
    label: { type: String },
    open: { type: Boolean, reflect: true },
    items: { attribute: false },
  };

  declare label: string;
  declare open: boolean;
  declare items: WkMenuItem[];

  #panelId = `wk-menu-${++menuSerial}`;
  #keyboard = false;
  #focusEnd = false;
  #overlay?: OverlayWatch;

  constructor() {
    super();
    this.label = "";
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
    this.#focusEnabled(end);
  }

  #onDocPointer = (event: Event): void => {
    if (!this.open) return;
    if (event.composedPath().includes(this)) return;
    this.open = false;
  };

  #panel(): HTMLElement | null {
    return this.renderRoot.querySelector(".panel");
  }

  #trigger(): HTMLButtonElement | null {
    return this.renderRoot.querySelector(".trigger");
  }

  #rows(): HTMLButtonElement[] {
    const own = [...this.renderRoot.querySelectorAll<HTMLButtonElement>(".panel button.item")];
    const slot = this.renderRoot.querySelector("slot");
    const slotted = (slot?.assignedElements({ flatten: true }) ?? []).filter(
      (node): node is HTMLButtonElement =>
        node instanceof HTMLButtonElement &&
        (node.getAttribute("role") === "menuitem" || node.getAttribute("role") === "menuitemradio"),
    );
    return [...own, ...slotted];
  }

  #enabled(): HTMLButtonElement[] {
    return this.#rows().filter((row) => row.getAttribute("aria-disabled") !== "true");
  }

  #focusEnabled(end: boolean): void {
    const rows = this.#enabled();
    (end ? rows[rows.length - 1] : rows[0])?.focus();
  }

  #activeRow(): number {
    const active = (this.renderRoot as ShadowRoot).activeElement;
    return this.#rows().findIndex((row) => row === active);
  }

  #labelOf(row: HTMLButtonElement): string {
    return (row.querySelector(".label")?.textContent ?? row.textContent ?? "").trim().toLocaleLowerCase();
  }

  #matchLetter(key: string): void {
    if (key.length !== 1) return;
    const rows = this.#rows();
    if (!rows.length) return;
    const needle = key.toLocaleLowerCase();
    const start = this.#activeRow();
    for (let step = 1; step <= rows.length; step += 1) {
      const row = rows[(Math.max(start, 0) + step) % rows.length];
      if (row && this.#labelOf(row).startsWith(needle)) {
        row.focus();
        return;
      }
    }
  }

  #closeToTrigger(): void {
    this.open = false;
    this.#trigger()?.focus();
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
    const trigger = this.#trigger();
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

  #openFromKey(end: boolean): void {
    this.#focusEnd = end;
    if (this.open) {
      this.#focusEnabled(end);
      return;
    }
    this.#keyboard = true;
    this.open = true;
  }

  #onTriggerKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.open = false;
      return;
    }
    if (event.key === "Tab" && this.open) {
      this.open = false;
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.#openFromKey(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      this.#openFromKey(event.key === "ArrowUp");
      return;
    }
    if (this.open && isLetter(event.key)) this.#matchLetter(event.key);
  }

  #onMenuKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const rows = this.#rows();
    const current = rows.findIndex((row) => event.composedPath().includes(row));
    if (event.key === "Escape") {
      event.preventDefault();
      this.#closeToTrigger();
      return;
    }
    if (event.key === "Tab") {
      this.open = false;
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!rows.length) return;
      const next = event.key === "ArrowDown"
        ? (Math.max(current, 0) + 1) % rows.length
        : (current <= 0 ? rows.length : current) - 1;
      rows[next]?.focus();
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      rows[0]?.focus();
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      rows[rows.length - 1]?.focus();
      return;
    }
    if (isLetter(event.key)) {
      event.preventDefault();
      this.#matchLetter(event.key);
    }
  }

  #choose(event: Event): void {
    const button = event
      .composedPath()
      .find((node): node is HTMLButtonElement => node instanceof HTMLButtonElement);
    if (!button || button.classList.contains("trigger") || button.getAttribute("aria-disabled") === "true") return;
    const value = button.value || button.querySelector(".label")?.textContent?.trim() || "";
    this.#closeToTrigger();
    this.dispatchEvent(new CustomEvent("wk-select", { detail: { value }, bubbles: true, composed: true }));
  }

  render() {
    const reserve = this.items.some((item) => !isSeparator(item) && (item.icon?.trim() || item.group));
    const checkedGroups = new Set<string>();
    return html`
      <button
        class="trigger"
        part="trigger"
        type="button"
        aria-haspopup="menu"
        aria-expanded=${this.open ? "true" : "false"}
        aria-controls=${this.#panelId}
        @click=${this.#toggle}
        @keydown=${this.#onTriggerKey}
      >
        <span class="label">${this.fallback(this.label, "actions")}</span>
        <wk-icon class="chevron" name="chevron-down" size="sm"></wk-icon>
      </button>
      <div
        id=${this.#panelId}
        class="panel"
        part="menu"
        popover="manual"
        role="menu"
        aria-label=${this.fallback(this.label, "actions")}
        @keydown=${this.#onMenuKey}
        @click=${this.#choose}
      >
        ${this.items.map((item) => {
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
              value=${item.value ?? ""}
              aria-disabled=${item.disabled ? "true" : "false"}
              aria-checked=${group ? (checked ? "true" : "false") : nothing}
              aria-keyshortcuts=${item.shortcut || nothing}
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
        <slot></slot>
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
