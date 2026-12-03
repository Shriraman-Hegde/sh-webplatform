import { html } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-textarea.css";
import { safeHref, WkFormElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../../layout/wk-icon/index.js";

const ALLOWED_TAGS = new Set([
  "A", "B", "BLOCKQUOTE", "BR", "DIV", "EM", "H1", "H2", "H3", "H4", "H5", "H6",
  "I", "LI", "OL", "P", "S", "SPAN", "STRIKE", "STRONG", "U", "UL",
]);
const DROPPED_TAGS = new Set([
  "BASE", "EMBED", "FORM", "IFRAME", "LINK", "MATH", "META", "OBJECT", "SCRIPT", "STYLE", "SVG",
]);

function sanitizeHtml(raw: string): string {
  const template = document.createElement("template");
  template.innerHTML = raw;
  const walk = (parent: Node) => {
    for (const child of [...parent.childNodes]) {
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const el = child as Element;
      const tag = el.tagName;
      if (DROPPED_TAGS.has(tag)) {
        el.remove();
        continue;
      }
      if (!ALLOWED_TAGS.has(tag)) {
        walk(el);
        while (el.firstChild) parent.insertBefore(el.firstChild, el);
        el.remove();
        continue;
      }
      const href = tag === "A" ? safeHref(el.getAttribute("href")) : undefined;
      for (const attr of [...el.attributes]) el.removeAttribute(attr.name);
      if (tag === "A" && href) el.setAttribute("href", href);
      walk(el);
    }
  };
  walk(template.content);
  return template.innerHTML;
}

export class WkTextarea extends WkFormElement {
  static properties = {
    label: { type: String },
    name: { type: String, reflect: true },
    value: { type: String },
    rows: { type: Number },
    disabled: { type: Boolean, reflect: true },
    error: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    placeholder: { type: String },
    /** Opt-in rich text editor (toolbar + HTML value). Off by default. */
    rich: { type: Boolean, reflect: true },
    /** When `rich`, use icon glyphs in the toolbar (needs icon library). */
    showIcons: { type: Boolean, attribute: "show-icons", reflect: true },
  };

  declare label: string;
  declare name: string;
  declare value: string;
  declare rows: number;
  declare disabled: boolean;
  declare error: boolean;
  declare size: "sm" | "md" | "lg";
  declare placeholder: string;
  declare rich: boolean;
  declare showIcons: boolean;

  #editor?: HTMLDivElement;
  #fromEditor = false;

  constructor() {
    super();
    this.label = "";
    this.name = "";
    this.value = "";
    this.rows = 4;
    this.disabled = false;
    this.error = false;
    this.size = "md";
    this.placeholder = "";
    this.rich = false;
    this.showIcons = false;
  }

  static styles = [
    WkFormElement.styles,
    cssText(wkStyles),
  ];

  protected willUpdate(changed: Map<string, unknown>): void {
    if (this.rich && (changed.has("value") || changed.has("rich")) && !this.#fromEditor) {
      const next = sanitizeHtml(this.value);
      if (next !== this.value) this.value = next;
    }
  }

  protected firstUpdated(): void {
    this.bindEditor();
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("rich")) {
      this.bindEditor();
    }
    if (this.rich && changed.has("value") && this.#editor && !this.#fromEditor) {
      if (sanitizeHtml(this.#editor.innerHTML) !== this.value) this.#editor.innerHTML = this.value;
    }
    this.#fromEditor = false;
    if (this.#editor) {
      this.#editor.contentEditable = this.disabled ? "false" : "true";
    }
  }

  private bindEditor() {
    this.#editor = this.rich
      ? (this.renderRoot.querySelector(".editor") ?? undefined)
      : undefined;
    if (this.#editor && this.value) {
      this.#editor.innerHTML = sanitizeHtml(this.value);
    }
  }

  private onPlainInput(e: Event) {
    const next = (e.target as HTMLTextAreaElement).value;
    this.value = next;
    this.dispatchEvent(
      new CustomEvent("wk-input", {
        detail: { value: next },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private emitRich(type: "wk-input" | "wk-change") {
    const next = sanitizeHtml(this.#editor?.innerHTML ?? "");
    if (this.value !== next) {
      this.#fromEditor = true;
      this.value = next;
    }
    this.dispatchEvent(
      new CustomEvent(type, {
        detail: { value: next },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private exec(command: string, value?: string) {
    if (this.disabled) return;
    this.#editor?.focus();
    document.execCommand(command, false, value);
    this.emitRich("wk-input");
  }

  private link() {
    if (this.disabled) return;
    const url = window.prompt("Link URL");
    const href = safeHref(url);
    if (!href) return;
    this.exec("createLink", href);
  }

  private tool(
    title: string,
    label: string,
    icon: string,
    onClick: () => void,
  ) {
    return html`
      <button
        type="button"
        title=${title}
        ?disabled=${this.disabled}
        @click=${onClick}
      >
        ${this.showIcons
          ? html`<wk-icon name=${icon} size="sm"></wk-icon>`
          : label}
      </button>
    `;
  }

  private renderRich() {
    return html`
      <div class="wrap">
        ${this.label ? html`<div class="label">${this.label}</div>` : null}
        <div class="shell">
          <div class="toolbar" role="toolbar" aria-label=${this.text("formatting")}>
            ${this.tool(this.text("bold"), "B", "bold", () => this.exec("bold"))}
            ${this.tool(this.text("italic"), "I", "italic", () => this.exec("italic"))}
            ${this.tool(this.text("underline"), "U", "underline", () =>
              this.exec("underline"),
            )}
            ${this.tool(this.text("bulletedList"), "•", "list", () =>
              this.exec("insertUnorderedList"),
            )}
            ${this.tool(this.text("numberedList"), "1.", "list", () =>
              this.exec("insertOrderedList"),
            )}
            ${this.tool(this.text("link"), this.text("link"), "link", () => this.link())}
          </div>
          <div
            class="editor"
            role="textbox"
            aria-multiline="true"
            aria-label=${this.fallback(this.label, "notes")}
            aria-invalid=${this.error ? "true" : "false"}
            data-placeholder=${this.placeholder || this.text("writeSomething")}
            @input=${() => this.emitRich("wk-input")}
            @blur=${() => this.emitRich("wk-change")}
          ></div>
        </div>
      </div>
    `;
  }

  private renderPlain() {
    return html`
      <label>
        <span>${this.label}</span>
        <textarea
          name=${this.name}
          rows=${this.rows}
          .value=${this.value}
          placeholder=${this.placeholder}
          ?disabled=${this.disabled}
          aria-invalid=${this.error ? "true" : "false"}
          @input=${this.onPlainInput}
        ></textarea>
      </label>
    `;
  }

  render() {
    return this.rich ? this.renderRich() : this.renderPlain();
  }
}

defineElement("wk-textarea", WkTextarea);

declare global {
  interface HTMLElementTagNameMap {
    "wk-textarea": WkTextarea;
  }
}
