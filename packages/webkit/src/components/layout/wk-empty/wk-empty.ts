import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-empty.css";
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

export class WkEmpty extends WkElement {
  static properties = {
    heading: { type: String },
    icon: { type: String },
  };

  declare heading: string;
  declare icon: string;

  #body = false;
  #actions = false;

  constructor() {
    super();
    this.heading = "";
    this.icon = "";
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  private onSlot(event: Event, key: "body" | "actions"): void {
    const filled = slotFilled(event);
    if (key === "body" ? filled === this.#body : filled === this.#actions) return;
    if (key === "body") this.#body = filled;
    else this.#actions = filled;
    this.requestUpdate();
  }

  render() {
    const icon = this.icon.trim();
    return html`
      <div class="panel" role="status">
        ${icon ? html`<wk-icon name=${icon} size="lg"></wk-icon>` : nothing}
        <h2>${this.fallback(this.heading, "nothingHere")}</h2>
        <div class="body" ?hidden=${!this.#body}>
          <slot @slotchange=${(event: Event) => this.onSlot(event, "body")}></slot>
        </div>
        <div class="actions" ?hidden=${!this.#actions}>
          <slot name="actions" @slotchange=${(event: Event) => this.onSlot(event, "actions")}></slot>
        </div>
      </div>
    `;
  }
}

defineElement("wk-empty", WkEmpty);

declare global {
  interface HTMLElementTagNameMap {
    "wk-empty": WkEmpty;
  }
}
