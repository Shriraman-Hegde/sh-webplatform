import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-top-bar.css";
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

export class WkTopBar extends WkElement {
  static properties = {
    title: { type: String },
    subtitle: { type: String },
    icon: { type: String },
    sticky: { type: Boolean, reflect: true },
  };

  declare title: string;
  declare subtitle: string;
  declare icon: string;
  declare sticky: boolean;

  #start = false;
  #end = false;

  constructor() {
    super();
    this.title = "";
    this.subtitle = "";
    this.icon = "";
    this.sticky = false;
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  private onSlot(event: Event, key: "start" | "end"): void {
    const filled = slotFilled(event);
    if (key === "start" ? filled === this.#start : filled === this.#end) return;
    if (key === "start") this.#start = filled;
    else this.#end = filled;
    this.requestUpdate();
  }

  render() {
    const title = this.title.trim();
    const subtitle = this.subtitle.trim();
    const icon = this.icon.trim();
    return html`
      <header part="bar">
        <div class="start" ?hidden=${!this.#start}>
          <slot name="start" @slotchange=${(event: Event) => this.onSlot(event, "start")}></slot>
        </div>
        ${icon || title || subtitle
          ? html`<div class="identity">
              ${icon ? html`<wk-icon name=${icon} size="md"></wk-icon>` : nothing}
              ${title || subtitle
                ? html`<div class="titles">
                    ${title ? html`<h1>${title}</h1>` : nothing}
                    ${subtitle ? html`<p>${subtitle}</p>` : nothing}
                  </div>`
                : nothing}
            </div>`
          : nothing}
        <div class="center"><slot></slot></div>
        <div class="end" ?hidden=${!this.#end}>
          <slot name="end" @slotchange=${(event: Event) => this.onSlot(event, "end")}></slot>
        </div>
      </header>
    `;
  }
}

defineElement("wk-top-bar", WkTopBar);

declare global {
  interface HTMLElementTagNameMap {
    "wk-top-bar": WkTopBar;
  }
}
