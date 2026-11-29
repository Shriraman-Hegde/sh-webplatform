import { html, nothing, type PropertyValues } from "lit";
import { createRef, ref } from "lit/directives/ref.js";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-multi-select.css";
import notes from "../../../styles/components/wk-field-notes.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../../layout/wk-icon/index.js";
import {
  describedBy,
  fieldChromeProperties,
  fieldNotes,
  initFieldChrome,
} from "../field-notes.js";
import {
  WEBKIT_SELECT_PLACEMENTS,
  type WkSelectOption,
  type WkSelectPlacement,
} from "../wk-select/wk-select.js";

export type { WkSelectOption, WkSelectPlacement };

const GAP = 4;

export class WkMultiSelect extends WkElement {
  static properties = {
    label: { type: String },
    ...fieldChromeProperties,
    value: { type: String },
    options: { attribute: false },
    placement: { type: String, reflect: true },
    hoist: { type: Boolean, reflect: true },
    open: { type: Boolean, reflect: true },
    activeIndex: { state: true },
  };

  declare label: string;
  declare name: string;
  declare disabled: boolean;
  declare error: boolean;
  declare size: "sm" | "md" | "lg";
  declare hint: string;
  declare message: string;
  declare options: WkSelectOption[];
  declare placement: WkSelectPlacement;
  declare hoist: boolean;
  declare open: boolean;
  declare activeIndex: number;

  #tokens: string[] = [];
  #listId = `wk-multi-select-${Math.random().toString(36).slice(2, 9)}`;
  #trigger = createRef<HTMLButtonElement>();
  #box = createRef<HTMLElement>();
  #menu = createRef<HTMLElement>();

  constructor() {
    super();
    initFieldChrome(this);
    this.label = "";
    this.options = [];
    this.placement = "bottom";
    this.hoist = false;
    this.open = false;
    this.activeIndex = 0;
    this.value = "";
  }

  get value(): string {
    return this.#posted();
  }

  set value(next: string) {
    const raw = typeof next === "string" ? next : "";
    const previous = this.#posted();
    this.#tokens = raw === "" ? [] : raw.split(",");
    this.requestUpdate("value", previous);
  }

  static styles = [WkElement.styles, cssText(wkStyles), cssText(notes)];

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener("keydown", this.#onHostKeydown);
    document.addEventListener("pointerdown", this.#onDocPointer);
    window.addEventListener("resize", this.#onReposition);
    window.addEventListener("scroll", this.#onReposition, true);
  }

  disconnectedCallback() {
    this.removeEventListener("keydown", this.#onHostKeydown);
    document.removeEventListener("pointerdown", this.#onDocPointer);
    window.removeEventListener("resize", this.#onReposition);
    window.removeEventListener("scroll", this.#onReposition, true);
    super.disconnectedCallback();
  }

  protected willUpdate(changed: PropertyValues) {
    if (
      changed.has("placement") &&
      !(WEBKIT_SELECT_PLACEMENTS as readonly string[]).includes(this.placement)
    ) {
      this.placement = "bottom";
    }
    if (this.disabled) this.open = false;
    if (this.options.length) {
      this.activeIndex = Math.max(0, Math.min(this.options.length - 1, this.activeIndex));
    }
  }

  protected updated(changed: PropertyValues) {
    if (changed.has("open") || (this.open && (changed.has("hoist") || changed.has("placement")))) {
      this.#syncMenu();
    }
  }

  #resolved(): string[] {
    if (!this.options.length) return [...this.#tokens];
    const wanted = new Set(this.#tokens);
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const option of this.options) {
      if (!wanted.has(option.value) || seen.has(option.value)) continue;
      seen.add(option.value);
      ordered.push(option.value);
    }
    return ordered;
  }

  #posted(): string {
    return this.#resolved().join(",");
  }

  #chosen(): WkSelectOption[] {
    if (!this.options.length) return [];
    const ids = new Set(this.#resolved());
    const seen = new Set<string>();
    return this.options.filter((option) => {
      if (!ids.has(option.value) || seen.has(option.value)) return false;
      seen.add(option.value);
      return true;
    });
  }

  #commit(next: string[]): void {
    const before = this.#posted();
    this.#tokens = next;
    const after = this.#posted();
    this.requestUpdate();
    if (before === after) return;
    this.dispatchEvent(
      new CustomEvent("wk-change", {
        detail: { value: after, values: this.#resolved() },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #toggleId(id: string): void {
    if (this.disabled) return;
    const current = this.#resolved();
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    const ordered = this.options.length
      ? this.options.map((option) => option.value).filter((item, index, all) => next.includes(item) && all.indexOf(item) === index)
      : next;
    this.#commit(ordered);
  }

  #removeLast(): void {
    if (this.disabled) return;
    const current = this.#resolved();
    if (!current.length) return;
    this.#commit(current.slice(0, -1));
  }

  #firstChosenIndex(): number {
    const first = this.#resolved()[0];
    if (!first) return 0;
    const index = this.options.findIndex((option) => option.value === first);
    return index >= 0 ? index : 0;
  }

  #onDocPointer = (event: Event) => {
    if (!this.open) return;
    if (event.composedPath().includes(this)) return;
    this.open = false;
  };

  #onReposition = () => {
    if (this.open && this.hoist) this.#positionMenu();
  };

  #onHostKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !this.open || this.disabled) return;
    event.preventDefault();
    this.open = false;
  };

  #syncMenu() {
    const menu = this.#menu.value;
    if (!menu) return;
    if (!this.open || !this.hoist) {
      if (menu.matches(":popover-open")) menu.hidePopover();
      menu.style.top = "";
      menu.style.left = "";
      menu.style.width = "";
      menu.style.minWidth = "";
      return;
    }
    if (!menu.matches(":popover-open")) menu.showPopover();
    this.#positionMenu();
    requestAnimationFrame(() => {
      if (this.open && this.hoist) this.#positionMenu();
    });
  }

  #anchor(): HTMLElement | undefined {
    return this.#box.value ?? this.#trigger.value ?? undefined;
  }

  #positionMenu() {
    const anchor = this.#anchor();
    const menu = this.#menu.value;
    if (!anchor || !menu) return;
    const rect = anchor.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const rtl = getComputedStyle(this).direction === "rtl";
    const placement = this.#fitPlacement(rect, menuRect, rtl);
    const vertical = placement === "top" || placement === "bottom";
    let top = placement === "top" ? rect.top - menuRect.height - GAP : rect.bottom + GAP;
    let left = rect.left;
    if (placement === "start") {
      top = rect.top;
      left = rtl ? rect.right + GAP : rect.left - menuRect.width - GAP;
    } else if (placement === "end") {
      top = rect.top;
      left = rtl ? rect.left - menuRect.width - GAP : rect.right + GAP;
    }
    const usedWidth = vertical ? rect.width : menuRect.width;
    left = Math.max(8, Math.min(left, window.innerWidth - usedWidth - 8));
    top = Math.max(8, Math.min(top, window.innerHeight - menuRect.height - 8));
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.style.width = vertical ? `${rect.width}px` : "";
    menu.style.minWidth = vertical ? "" : `${rect.width}px`;
  }

  #fitPlacement(rect: DOMRect, menu: DOMRect, rtl: boolean): WkSelectPlacement {
    const placement = this.placement;
    const roomBelow = window.innerHeight - rect.bottom;
    const roomAbove = rect.top;
    const roomRight = window.innerWidth - rect.right;
    const roomLeft = rect.left;
    if (placement === "bottom" && roomBelow < menu.height + GAP && roomAbove > roomBelow) return "top";
    if (placement === "top" && roomAbove < menu.height + GAP && roomBelow > roomAbove) return "bottom";
    const startRoom = rtl ? roomRight : roomLeft;
    const endRoom = rtl ? roomLeft : roomRight;
    if (placement === "start" && startRoom < menu.width + GAP && endRoom > startRoom) return "end";
    if (placement === "end" && endRoom < menu.width + GAP && startRoom > endRoom) return "start";
    return placement;
  }

  #toggle() {
    if (this.disabled) return;
    this.open = !this.open;
    if (this.open) this.activeIndex = this.#firstChosenIndex();
  }

  #move(step: number) {
    if (!this.options.length) return;
    const next = this.activeIndex + step;
    this.activeIndex = Math.max(0, Math.min(this.options.length - 1, next));
  }

  #onTriggerKeydown(event: KeyboardEvent) {
    if (this.disabled) return;
    const key = event.key;
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (!this.open) {
        this.open = true;
        this.activeIndex =
          key === "ArrowUp" ? Math.max(0, this.options.length - 1) : this.#firstChosenIndex();
        return;
      }
      this.#move(key === "ArrowDown" ? 1 : -1);
      return;
    }
    if ((key === "Enter" || key === " ") && this.open) {
      event.preventDefault();
      const option = this.options[this.activeIndex];
      if (option) this.#toggleId(option.value);
      return;
    }
    if (key === "Home" && this.open) {
      event.preventDefault();
      this.activeIndex = 0;
    }
    if (key === "End" && this.open) {
      event.preventDefault();
      this.activeIndex = Math.max(0, this.options.length - 1);
    }
    if (key === "Backspace") {
      event.preventDefault();
      this.#removeLast();
    }
  }

  #icon(name: string | undefined) {
    const icon = name?.trim();
    if (!icon) return nothing;
    const size = this.size === "lg" ? "md" : "sm";
    return html`<wk-icon name=${icon} size=${size}></wk-icon>`;
  }

  render() {
    const chosen = this.#chosen();
    const labels = chosen.map((option) => option.label).join(", ");
    const triggerId = `${this.#listId}-trigger`;
    const activeId = this.open ? `${this.#listId}-opt-${this.activeIndex}` : "";
    const iconSize = this.size === "lg" ? "md" : "sm";
    const resolved = new Set(this.#resolved());
    return html`
      <div class="control">
        <label for=${triggerId}>${this.label}</label>
        <div class="field">
          <div
            ${ref(this.#box)}
            class="box"
            part="control"
          >
            ${chosen.map(
              (option) => html`
                <span class="tag">
                  <span class="label">${option.label}</span>
                  <button
                    type="button"
                    ?disabled=${this.disabled}
                    @click=${() => this.#toggleId(option.value)}
                  >
                    <span class="value">Remove ${option.label}</span>
                    <wk-icon name="close" size="sm"></wk-icon>
                  </button>
                </span>
              `,
            )}
            <button
              ${ref(this.#trigger)}
              id=${triggerId}
              class="trigger"
              part="trigger"
              type="button"
              ?disabled=${this.disabled}
              aria-haspopup="listbox"
              aria-expanded=${this.open ? "true" : "false"}
              aria-controls=${this.#listId}
              aria-invalid=${this.error ? "true" : "false"}
              aria-describedby=${describedBy(this)}
              @click=${this.#toggle}
              @keydown=${this.#onTriggerKeydown}
            >
              <span class="value">${labels}</span>
            </button>
            <span class="chevron" aria-hidden="true">
              <wk-icon name="chevron-down" size=${iconSize}></wk-icon>
            </span>
          </div>
          <ul
            ${ref(this.#menu)}
            id=${this.#listId}
            class="menu"
            part="menu"
            role="listbox"
            aria-label=${this.label || "Options"}
            aria-multiselectable="true"
            aria-activedescendant=${activeId || nothing}
            tabindex="-1"
            popover=${this.hoist ? "manual" : nothing}
            ?hidden=${!this.hoist && !this.open}
            @mousedown=${(event: Event) => event.preventDefault()}
          >
            ${this.options.map(
              (option, index) => html`
                <li
                  id=${`${this.#listId}-opt-${index}`}
                  class="option"
                  part="option"
                  role="option"
                  aria-selected=${resolved.has(option.value) ? "true" : "false"}
                  data-active=${index === this.activeIndex && this.open ? "" : nothing}
                  @pointerenter=${() => {
                    this.activeIndex = index;
                  }}
                  @click=${() => this.#toggleId(option.value)}
                >
                  ${this.#icon(option.icon)}
                  <span>${option.label}</span>
                </li>
              `,
            )}
          </ul>
          ${this.name ? html`<input type="hidden" name=${this.name} .value=${this.value} />` : null}
        </div>
        ${fieldNotes(this)}
      </div>
    `;
  }
}

defineElement("wk-multi-select", WkMultiSelect);

declare global {
  interface HTMLElementTagNameMap {
    "wk-multi-select": WkMultiSelect;
  }
}
