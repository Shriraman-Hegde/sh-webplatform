import { html, nothing, type TemplateResult } from "lit";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-tree.css";
import { idList, WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";

export type WkTreeNode = { id: string; label: string; icon?: string; children?: WkTreeNode[] };

export class WkTree extends WkElement {
  static properties = {
    label: { type: String },
    nodes: { attribute: false },
    expanded: { attribute: false },
    selected: { type: String },
    value: { type: String },
  };

  declare label: string;
  declare nodes: WkTreeNode[];
  declare expanded: string[];
  declare selected: string;

  get value(): string[] {
    return [...this.expanded];
  }

  set value(next: string[] | string) {
    this.expanded = idList(next);
  }

  constructor() {
    super();
    this.label = "";
    this.nodes = [];
    this.expanded = [];
    this.selected = "";
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  private toggleNode(id: string): void {
    this.expanded = this.expanded.includes(id)
      ? this.expanded.filter((item) => item !== id)
      : [...this.expanded, id];
    this.dispatchEvent(
      new CustomEvent("wk-change", {
        detail: { expanded: [...this.expanded] },
        bubbles: true,
        composed: true,
      }),
    );
    void this.updateComplete.then(() => {
      this.renderRoot.querySelector<HTMLButtonElement>(`button[data-id="${CSS.escape(id)}"]`)?.focus();
    });
  }

  private select(node: WkTreeNode): void {
    if (node.children?.length) {
      this.toggleNode(node.id);
      return;
    }
    if (this.selected === node.id) return;
    this.selected = node.id;
    this.dispatchEvent(
      new CustomEvent("wk-select", { detail: { value: node.id }, bubbles: true, composed: true }),
    );
  }

  private onKey(event: KeyboardEvent): void {
    const button = event.target;
    if (!(button instanceof HTMLButtonElement)) return;
    const buttons = [...this.renderRoot.querySelectorAll<HTMLButtonElement>("button")];
    const index = buttons.indexOf(button);
    if (index < 0) return;
    const item = button.closest("[role=treeitem]");
    const id = button.dataset.id ?? "";
    if (event.key === "ArrowDown") {
      event.preventDefault();
      buttons[Math.min(buttons.length - 1, index + 1)]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      buttons[Math.max(0, index - 1)]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      buttons[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      buttons[buttons.length - 1]?.focus();
    } else if (event.key === "ArrowRight" && id) {
      event.preventDefault();
      if (item?.getAttribute("aria-expanded") === "false") this.toggleNode(id);
      else buttons[index + 1]?.focus();
    } else if (event.key === "ArrowLeft" && id) {
      event.preventDefault();
      if (item?.getAttribute("aria-expanded") === "true") this.toggleNode(id);
      else item?.parentElement?.closest("[role=treeitem]")?.querySelector("button")?.focus();
    }
  }

  private branch(node: WkTreeNode): TemplateResult {
    const open = this.expanded.includes(node.id);
    const hasChildren = Boolean(node.children?.length);
    const icon = node.icon?.trim();
    return html`
      <li
        role="treeitem"
        aria-expanded=${hasChildren ? (open ? "true" : "false") : nothing}
        aria-selected=${this.selected === node.id ? "true" : nothing}
      >
        <button type="button" data-id=${node.id} @click=${() => this.select(node)}>
          <span class="mark" aria-hidden="true">
            ${hasChildren
              ? html`<wk-icon class=${open ? "" : "dir"} name=${open ? "chevron-down" : "chevron-right"} size="sm"></wk-icon>`
              : nothing}
          </span>
          ${icon ? html`<wk-icon name=${icon} size="sm"></wk-icon>` : nothing}
          <span>${node.label}</span>
        </button>
        ${hasChildren && open
          ? html`<ul role="group">${node.children!.map((child) => this.branch(child))}</ul>`
          : nothing}
      </li>
    `;
  }

  render() {
    return html`
      <ul role="tree" aria-label=${this.fallback(this.label, "tree")} part="tree" @keydown=${this.onKey}>
        ${this.nodes.map((node) => this.branch(node))}
      </ul>
    `;
  }
}

defineElement("wk-tree", WkTree);

declare global {
  interface HTMLElementTagNameMap {
    "wk-tree": WkTree;
  }
}
