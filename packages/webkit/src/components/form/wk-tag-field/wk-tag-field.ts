import { html } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-tag-field.css";
import notes from "../../../styles/components/wk-field-notes.css";
import { listedFormValue, WkFormElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../../layout/wk-icon/index.js";
import { describedBy, fieldChromeProperties, fieldNotes, initFieldChrome } from "../field-notes.js";

export class WkTagField extends WkFormElement {
  static properties = {
    label: { type: String },
    ...fieldChromeProperties,
    value: { type: String },
    tags: { attribute: false },
  };

  declare label: string;
  declare name: string;
  declare disabled: boolean;
  declare error: boolean;
  declare size: "sm" | "md" | "lg";
  declare hint: string;
  declare message: string;
  #tags: string[] = [];
  private draft = "";

  constructor() {
    super();
    initFieldChrome(this);
    this.label = "";
    this.value = [];
  }

  get value(): string[] {
    return [...this.#tags];
  }

  set value(next: string[] | string) {
    this.#replace(next);
  }

  get tags(): string[] {
    return this.value;
  }

  set tags(next: string[] | string) {
    this.#replace(next);
  }

  static styles = [WkFormElement.styles, cssText(wkStyles), cssText(notes)];

  protected override formResetKeys(): readonly string[] {
    return ["value"];
  }

  protected override formValue() {
    return listedFormValue(this.name, this.#tags);
  }

  #replace(next: string[] | string): void {
    const tags = Array.isArray(next)
      ? next.map((item) => String(item).trim()).filter(Boolean)
      : typeof next === "string" && next.trim() !== ""
        ? next.split(",").map((item) => item.trim()).filter(Boolean)
        : [];
    const previous = this.#tags;
    this.#tags = tags;
    this.requestUpdate("value", previous);
    this.requestUpdate("tags", previous);
  }

  private emit(): void {
    const tags = [...this.#tags];
    this.dispatchEvent(new CustomEvent("wk-change", { detail: { value: tags, tags }, bubbles: true, composed: true }));
  }

  private add(raw: string): void {
    const next = raw.trim();
    if (!next || this.#tags.includes(next)) return;
    this.value = [...this.#tags, next];
    this.draft = "";
    this.emit();
  }

  private removeTag(tag: string): void {
    this.value = this.#tags.filter((item) => item !== tag);
    this.emit();
  }

  private onKey(event: KeyboardEvent): void {
    const input = event.target as HTMLInputElement;
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      this.add(input.value);
      input.value = "";
    } else if (event.key === "Backspace" && !input.value && this.#tags.length) {
      this.removeTag(this.#tags[this.#tags.length - 1]);
    }
  }

  render() {
    return html`
      <label>
        <span>${this.fallback(this.label, "tags")}</span>
        <div class="box" part="control" aria-invalid=${this.error ? "true" : "false"} aria-describedby=${describedBy(this)}>
          ${this.value.map(
            (tag) => html`
              <span class="tag">
                ${tag}
                <button type="button" aria-label=${this.text("removeNamed", { name: tag })} ?disabled=${this.disabled} @click=${() => this.removeTag(tag)}><wk-icon name="close" size="sm"></wk-icon></button>
              </span>
            `,
          )}
          <input
            .value=${this.draft}
            ?disabled=${this.disabled}
            @input=${(event: Event) => { this.draft = (event.target as HTMLInputElement).value; }}
            @keydown=${this.onKey}
          />
        </div>
        ${fieldNotes(this)}
      </label>
      ${this.name ? html`<input type="hidden" name=${this.name} .value=${this.#tags.join(",")} />` : null}
    `;
  }
}

defineElement("wk-tag-field", WkTagField);

declare global {
  interface HTMLElementTagNameMap {
    "wk-tag-field": WkTagField;
  }
}
