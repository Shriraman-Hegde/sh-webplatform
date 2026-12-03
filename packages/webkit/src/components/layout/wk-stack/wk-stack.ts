import { html } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-stack.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";

const orientations = ["vertical", "horizontal"] as const;
const gaps = ["sm", "md", "lg"] as const;
const aligns = ["", "start", "center", "end", "stretch"] as const;
const justifies = ["", "start", "center", "end", "between"] as const;

export class WkStack extends WkElement {
  static properties = {
    orientation: { type: String, reflect: true },
    gap: { type: String, reflect: true },
    align: { type: String, reflect: true },
    justify: { type: String, reflect: true },
  };

  declare orientation: "vertical" | "horizontal";
  declare gap: "sm" | "md" | "lg";
  declare align: "" | "start" | "center" | "end" | "stretch";
  declare justify: "" | "start" | "center" | "end" | "between";

  constructor() {
    super();
    this.orientation = "vertical";
    this.gap = "md";
    this.align = "";
    this.justify = "";
  }

  protected willUpdate(): void {
    if (!orientations.includes(this.orientation)) this.orientation = "vertical";
    if (!gaps.includes(this.gap)) this.gap = "md";
    if (!aligns.includes(this.align)) this.align = "";
    if (!justifies.includes(this.justify)) this.justify = "";
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  render() {
    return html`<div part="stack"><slot></slot></div>`;
  }
}

defineElement("wk-stack", WkStack);

declare global {
  interface HTMLElementTagNameMap {
    "wk-stack": WkStack;
  }
}
