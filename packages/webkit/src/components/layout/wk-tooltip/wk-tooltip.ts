import { html } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-tooltip.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";

let tipCount = 0;

export class WkTooltip extends WkElement {
  static properties = {
    content: { type: String },
    placement: { type: String, reflect: true },
    shown: { state: true },
  };

  declare content: string;
  declare placement: "top" | "bottom";
  declare shown: boolean;

  #tipId = `wk-tooltip-${++tipCount}`;

  constructor() {
    super();
    this.content = "";
    this.placement = "top";
    this.shown = false;
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("pointerenter", this.#show);
    this.addEventListener("pointerleave", this.#hide);
    this.addEventListener("focusin", this.#show);
    this.addEventListener("focusout", this.#onFocusOut);
  }

  override disconnectedCallback(): void {
    this.removeEventListener("pointerenter", this.#show);
    this.removeEventListener("pointerleave", this.#hide);
    this.removeEventListener("focusin", this.#show);
    this.removeEventListener("focusout", this.#onFocusOut);
    super.disconnectedCallback();
  }

  #show = (): void => {
    this.shown = true;
  };

  #hide = (): void => {
    this.shown = false;
  };

  #onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && (next === this || this.contains(next) || this.shadowRoot?.contains(next))) return;
    this.shown = false;
  };

  #link = (): void => {
    const slot = this.renderRoot.querySelector("slot");
    if (!(slot instanceof HTMLSlotElement)) return;
    for (const node of slot.assignedElements()) {
      node.setAttribute("aria-describedby", this.#tipId);
    }
  };

  protected firstUpdated(): void {
    this.#link();
  }

  render() {
    return html`
      <slot @slotchange=${this.#link}></slot>
      <span id=${this.#tipId} class="tip" role="tooltip" aria-hidden=${this.shown ? "false" : "true"}>${this.content}</span>
    `;
  }
}

defineElement("wk-tooltip", WkTooltip);

declare global {
  interface HTMLElementTagNameMap {
    "wk-tooltip": WkTooltip;
  }
}
