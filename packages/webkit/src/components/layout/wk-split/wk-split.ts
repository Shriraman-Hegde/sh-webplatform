import { html } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-split.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";

const minPosition = 20;
const maxPosition = 80;

export class WkSplit extends WkElement {
  static properties = {
    orientation: { type: String, reflect: true },
    position: { type: Number },
    value: { type: Number },
  };

  declare orientation: "horizontal" | "vertical";
  declare position: number;

  get value(): number {
    return this.position;
  }

  set value(next: number) {
    const position = Number(next);
    if (!Number.isFinite(position) || position === this.position) return;
    this.position = position;
  }

  constructor() {
    super();
    this.orientation = "horizontal";
    this.position = 50;
  }

  protected willUpdate(): void {
    if (this.orientation !== "vertical") this.orientation = "horizontal";
    const rounded = Math.round(Number(this.position));
    const position = Math.min(
      maxPosition,
      Math.max(minPosition, Number.isFinite(rounded) ? rounded : minPosition),
    );
    if (position !== this.position) this.position = position;
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  private commit(next: number): void {
    const position = Math.min(maxPosition, Math.max(minPosition, Math.round(next)));
    if (position === this.position) return;
    this.position = position;
    this.dispatchEvent(
      new CustomEvent("wk-change", {
        detail: { position: this.position },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private drag = (event: PointerEvent): void => {
    const bounds = this.getBoundingClientRect();
    const vertical = this.orientation === "vertical";
    const size = vertical ? bounds.height : bounds.width;
    if (!size) return;
    const offset = vertical ? event.clientY - bounds.top : event.clientX - bounds.left;
    this.commit((offset / size) * 100);
  };

  private stop = (): void => {
    window.removeEventListener("pointermove", this.drag);
    window.removeEventListener("pointerup", this.stop);
  };

  private start(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    window.addEventListener("pointermove", this.drag);
    window.addEventListener("pointerup", this.stop);
  }

  private onKey(event: KeyboardEvent): void {
    const vertical = this.orientation === "vertical";
    const step = event.shiftKey ? 10 : 1;
    const decrease = vertical ? "ArrowUp" : "ArrowLeft";
    const increase = vertical ? "ArrowDown" : "ArrowRight";
    if (event.key === decrease) this.commit(this.position - step);
    else if (event.key === increase) this.commit(this.position + step);
    else if (event.key === "Home") this.commit(minPosition);
    else if (event.key === "End") this.commit(maxPosition);
    else return;
    event.preventDefault();
  }

  override disconnectedCallback(): void {
    this.stop();
    super.disconnectedCallback();
  }

  render() {
    const vertical = this.orientation === "vertical";
    const track = vertical
      ? `grid-template-rows: ${this.position}% 0.5rem 1fr`
      : `grid-template-columns: ${this.position}% 0.5rem 1fr`;
    return html`
      <div class="split" part="split" style=${track}>
        <div class="pane"><slot name="primary"></slot></div>
        <button
          type="button"
          part="divider"
          role="separator"
          aria-orientation=${vertical ? "horizontal" : "vertical"}
          aria-valuenow=${this.position}
          aria-valuemin=${minPosition}
          aria-valuemax=${maxPosition}
          aria-label=${this.text("resizePanes")}
          @pointerdown=${this.start}
          @keydown=${this.onKey}
        ></button>
        <div class="pane"><slot name="secondary"></slot></div>
      </div>
    `;
  }
}

defineElement("wk-split", WkSplit);

declare global {
  interface HTMLElementTagNameMap {
    "wk-split": WkSplit;
  }
}
