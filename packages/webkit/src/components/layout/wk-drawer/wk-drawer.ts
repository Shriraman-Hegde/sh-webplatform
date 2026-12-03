import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-drawer.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

function slotFilled(event: Event): boolean {
  const slot = event.target;
  if (!(slot instanceof HTMLSlotElement)) return false;
  return slot.assignedNodes({ flatten: true }).some((node) =>
    node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()),
  );
}

export class WkDrawer extends WkElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    heading: { type: String },
    placement: { type: String, reflect: true },
    size: { type: String, reflect: true },
  };

  declare open: boolean;
  declare heading: string;
  declare placement: "start" | "end";
  declare size: "sm" | "md" | "lg";

  #actions = false;

  constructor() {
    super();
    this.open = false;
    this.heading = "";
    this.placement = "end";
    this.size = "md";
  }

  protected willUpdate(): void {
    if (this.placement !== "start" && this.placement !== "end") this.placement = "end";
    if (this.size !== "sm" && this.size !== "md" && this.size !== "lg") this.size = "md";
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  private dialogEl?: HTMLDialogElement;

  protected firstUpdated(): void {
    this.dialogEl = this.renderRoot.querySelector("dialog") ?? undefined;
    this.syncOpen();
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("open")) this.syncOpen();
  }

  private syncOpen(): void {
    const dialog = this.dialogEl;
    if (!dialog) return;
    if (this.open && !dialog.open) dialog.showModal();
    else if (!this.open && dialog.open) dialog.close();
  }

  private close(): void {
    this.open = false;
    this.dispatchEvent(
      new CustomEvent("wk-close", { bubbles: true, composed: true }),
    );
  }

  private onDialogClose(): void {
    if (this.open) this.close();
  }

  private onBackdrop(event: Event): void {
    if (event.target === this.dialogEl) this.close();
  }

  private onActions(event: Event): void {
    const filled = slotFilled(event);
    if (filled === this.#actions) return;
    this.#actions = filled;
    this.requestUpdate();
  }

  render() {
    const heading = this.heading.trim();
    return html`
      <dialog
        class=${this.placement === "start" ? "start" : "end"}
        aria-labelledby=${heading ? "heading" : nothing}
        @close=${this.onDialogClose}
        @click=${this.onBackdrop}
      >
        <div class="panel" @click=${(event: Event) => event.stopPropagation()}>
          <header>
            <h2 id="heading">${heading}</h2>
            <button type="button" aria-label=${this.text("close")} @click=${this.close}>
              <wk-icon name="close" size="sm"></wk-icon>
            </button>
          </header>
          <div class="body"><slot></slot></div>
          <footer ?hidden=${!this.#actions}>
            <slot name="actions" @slotchange=${this.onActions}></slot>
          </footer>
        </div>
      </dialog>
    `;
  }
}

defineElement("wk-drawer", WkDrawer);

declare global {
  interface HTMLElementTagNameMap {
    "wk-drawer": WkDrawer;
  }
}
