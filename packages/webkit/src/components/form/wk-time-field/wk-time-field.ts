import { html } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-time-field.css";
import notes from "../../../styles/components/wk-field-notes.css";
import { WkFormElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../../layout/wk-icon/index.js";
import { describedBy, fieldChromeProperties, fieldNotes, initFieldChrome } from "../field-notes.js";

export class WkTimeField extends WkFormElement {
  static properties = {
    label: { type: String },
    ...fieldChromeProperties,
    value: { type: String },
    min: { type: String },
    max: { type: String },
    step: { type: String },
    iconPosition: { type: String, attribute: "icon-position", reflect: true },
  };

  declare label: string;
  declare name: string;
  declare disabled: boolean;
  declare error: boolean;
  declare size: "sm" | "md" | "lg";
  declare hint: string;
  declare message: string;
  declare value: string;
  declare min: string;
  declare max: string;
  declare step: string;
  declare iconPosition: "start" | "end";

  constructor() {
    super();
    this.label = "";
    initFieldChrome(this);
    this.value = "";
    this.min = "";
    this.max = "";
    this.step = "";
    this.iconPosition = "end";
  }

  protected willUpdate(changed: Map<string, unknown>): void {
    if (
      (changed.has("iconPosition") || !this.hasUpdated) &&
      this.iconPosition !== "start" &&
      this.iconPosition !== "end"
    ) {
      this.iconPosition = "end";
    }
  }

  static styles = [WkFormElement.styles, cssText(wkStyles), cssText(notes)];

  protected firstUpdated(): void {
    this.hideNativePicker();
  }

  /** The time input's own glyph ignores shadow stylesheets. A style element hides it. */
  private hideNativePicker(): void {
    const root = this.renderRoot;
    if (root.querySelector("style[data-native-picker]")) return;
    const style = document.createElement("style");
    style.dataset.nativePicker = "";
    style.textContent =
      "input::-webkit-calendar-picker-indicator{display:none!important;opacity:0;width:0;pointer-events:none}";
    root.append(style);
  }

  private commit(event: Event): void {
    this.value = (event.target as HTMLInputElement).value;
    this.dispatchEvent(
      new CustomEvent("wk-change", { detail: { value: this.value }, bubbles: true, composed: true }),
    );
  }

  private openPicker(): void {
    if (this.disabled) return;
    const input = this.renderRoot.querySelector("input");
    if (!(input instanceof HTMLInputElement)) return;
    input.focus();
    try {
      input.showPicker();
    } catch {
      /* The field stays focused when the browser will not open its picker. */
    }
  }

  render() {
    return html`
      <label>
        <span>${this.label}</span>
        <div class="field">
          <input
            part="control"
            type="time"
            name=${this.name}
            .value=${this.value}
            min=${this.min}
            max=${this.max}
            step=${this.step}
            ?disabled=${this.disabled}
            aria-invalid=${this.error ? "true" : "false"}
            aria-describedby=${describedBy(this)}
            @change=${this.commit}
          />
          <button
            type="button"
            class="picker"
            part="picker"
            aria-label=${this.text("openTimePicker")}
            ?disabled=${this.disabled}
            @click=${this.openPicker}
          >
            <wk-icon name="clock" size="sm"></wk-icon>
          </button>
        </div>
        ${fieldNotes(this)}
      </label>
    `;
  }
}

defineElement("wk-time-field", WkTimeField);

declare global {
  interface HTMLElementTagNameMap {
    "wk-time-field": WkTimeField;
  }
}
