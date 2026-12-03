import { html, nothing } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-stat.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

const trends = ["up", "down", "flat"] as const;

export class WkStat extends WkElement {
  static properties = {
    label: { type: String },
    value: { type: String },
    change: { type: String },
    trend: { type: String, reflect: true },
    icon: { type: String },
  };

  declare label: string;
  declare value: string;
  declare change: string;
  declare trend: "up" | "down" | "flat";
  declare icon: string;

  constructor() {
    super();
    this.label = "";
    this.value = "";
    this.change = "";
    this.trend = "flat";
    this.icon = "";
  }

  protected willUpdate(): void {
    if (!trends.includes(this.trend)) this.trend = "flat";
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  render() {
    const icon = this.icon.trim();
    const trendIcon = this.trend === "up" ? "chevron-up" : this.trend === "down" ? "chevron-down" : "";
    return html`
      <div part="stat">
        <span class="label">
          ${icon ? html`<wk-icon name=${icon} size="sm"></wk-icon>` : nothing}
          ${this.label}
        </span>
        <strong>${this.value}</strong>
        ${this.change
          ? html`<span class="change">
              ${trendIcon ? html`<wk-icon name=${trendIcon} size="sm"></wk-icon>` : nothing}
              ${this.change}
            </span>`
          : nothing}
      </div>
    `;
  }
}

defineElement("wk-stat", WkStat);

declare global {
  interface HTMLElementTagNameMap {
    "wk-stat": WkStat;
  }
}
