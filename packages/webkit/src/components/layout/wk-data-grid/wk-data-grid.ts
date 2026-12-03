import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-data-grid.css";
import { idList, WkElement, watchOverlay, type OverlayWatch } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";
import "../wk-pagination/index.js";
import { saveFile, tableCsv, tablePdf } from "./export-table.js";
import { renderDataGrid, type GridHost } from "./grid-view.js";

import {
  cellText,
  childRows,
  isNumericPair,
  legacyFlag,
  sameKeys,
  type SortDirection,
} from "./grid-model.js";
import type { WkGridColumn, WkGridRow, WkGridSpec } from "./grid-model.js";

export type { WkGridColumn, WkGridRow, WkGridSpec };

export class WkDataGrid extends WkElement {
  static properties = {
    columns: { attribute: false },
    rows: { attribute: false },
    caption: { type: String },
    sortable: { type: Boolean, reflect: true, converter: legacyFlag },
    filterable: { type: Boolean, reflect: true, converter: legacyFlag },
    columnManager: { type: Boolean, reflect: true, attribute: "column-manager", converter: legacyFlag },
    download: { type: Boolean, reflect: true },
    pagination: { type: Boolean, reflect: true },
    pageSize: { type: Number, attribute: "page-size" },
    page: { type: Number, reflect: true },
    selected: { attribute: false },
    value: { type: String },
    openIds: { attribute: false },
    selectable: { type: Boolean, reflect: true },
    innerRows: { type: Boolean, reflect: true, attribute: "inner-rows" },
    rowDrag: { type: Boolean, reflect: true, attribute: "row-drag" },
    sortKey: { state: true },
    sortDirection: { state: true },
    filters: { state: true },
    order: { state: true },
    hiddenKeys: { state: true },
    managerOpen: { state: true },
    downloadOpen: { state: true },
    openFilters: { state: true },
    queries: { state: true },
    lifted: { state: true },
  };

  declare columns: WkGridColumn[];
  declare rows: WkGridRow[];
  declare caption: string;
  declare sortable: boolean;
  declare filterable: boolean;
  declare columnManager: boolean;
  declare download: boolean;
  declare pagination: boolean;
  declare pageSize: number;
  declare selectable: boolean;
  declare innerRows: boolean;
  declare rowDrag: boolean;
  declare sortKey: string;
  declare sortDirection: SortDirection;
  declare filters: Record<string, string[]>;
  declare order: string[];
  declare hiddenKeys: string[];
  declare managerOpen: boolean;
  declare downloadOpen: boolean;
  declare openFilters: string[];
  declare queries: Record<string, string>;
  declare page: number;
  declare selected: string[];
  declare openIds: string[];
  declare lifted: string;

  get value(): string[] {
    return [...this.selected];
  }

  set value(next: string[] | string) {
    this.selected = idList(next);
  }

  constructor() {
    super();
    this.columns = [];
    this.rows = [];
    this.caption = "";
    this.sortable = true;
    this.filterable = true;
    this.columnManager = true;
    this.download = false;
    this.pagination = false;
    this.pageSize = 10;
    this.selectable = false;
    this.innerRows = false;
    this.rowDrag = false;
    this.sortKey = "";
    this.sortDirection = "asc";
    this.filters = {};
    this.order = [];
    this.hiddenKeys = [];
    this.managerOpen = false;
    this.downloadOpen = false;
    this.openFilters = [];
    this.queries = {};
    this.page = 1;
    this.selected = [];
    this.openIds = [];
    this.lifted = "";
  }

  static styles = [WkElement.styles, cssText(wkStyles)];

  private sheet: {
    columns: WkGridColumn[];
    matched: WkGridRow[];
    rows: WkGridRow[];
    pages: number;
    span: number;
    pageIds: string[];
    picked: number;
    allPicked: boolean;
    rangeStart: number;
    rangeEnd: number;
    empty: string;
  } = {
    columns: [],
    matched: [],
    rows: [],
    pages: 1,
    span: 1,
    pageIds: [],
    picked: 0,
    allPicked: false,
    rangeStart: 0,
    rangeEnd: 0,
    empty: "",
  };

  private panel?: HTMLElement;
  private dragFrom = "";
  private rowDragId = "";
  private dragGhost?: HTMLElement;
  private rowKeys = new WeakMap<WkGridRow, string>();
  private rowUuids = new WeakMap<WkGridRow, string>();
  private nextKey = 0;

  #overlay?: OverlayWatch;

  override connectedCallback(): void {
    super.connectedCallback();
    this.#overlay = watchOverlay(
      this.onReposition,
      () => this.managerOpen || this.downloadOpen || this.openFilters.length > 0,
    );
  }

  override disconnectedCallback(): void {
    this.finishDrag();
    this.finishRowDrag();
    this.#overlay?.stop();
    super.disconnectedCallback();
  }

  protected willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("columnManager") && !this.columnManager && this.managerOpen) this.managerOpen = false;
    if (changed.has("download") && !this.download && this.downloadOpen) this.downloadOpen = false;
    if (changed.has("filterable") && !this.filterable && this.openFilters.length) this.openFilters = [];
    if (changed.has("sortable") && !this.sortable && this.sortKey) this.sortKey = "";
    if (changed.has("selectable") && !this.selectable && this.selected.length) this.selected = [];
    if (changed.has("innerRows") && !this.innerRows && this.openIds.length) this.openIds = [];
    if (changed.has("pagination") && !this.pagination && this.page !== 1) this.page = 1;
    const size = Math.max(1, Math.floor(Number(this.pageSize)) || 10);
    if (this.pageSize !== size) this.pageSize = size;
    if (
      this.pagination &&
      !changed.has("page") &&
      (changed.has("filters") || changed.has("rows") || changed.has("sortKey") || changed.has("sortDirection") || changed.has("pageSize") || changed.has("pagination"))
    ) {
      if (this.page !== 1) this.page = 1;
    }
    if (this.selectable && (changed.has("rows") || changed.has("selectable") || changed.has("selected"))) this.keepKnown(this.selected, (next) => { this.selected = next; });
    if (this.innerRows && (changed.has("rows") || changed.has("innerRows") || changed.has("openIds"))) this.keepKnown(this.openIds, (next) => { this.openIds = next; });
    if (this.lifted.startsWith("row:") && this.reorderLocked()) this.lifted = "";
    if (changed.has("columns")) {
    const keys = this.columns.map((column) => column.key);
    const initial = this.order.length === 0;
    const known = new Set(this.order);
    const kept = this.order.filter((key) => keys.includes(key));
    const added = keys.filter((key) => !known.has(key));
    const nextOrder = initial ? keys : [...kept, ...added];
    if (!sameKeys(this.order, nextOrder)) this.order = nextOrder;

    const hidden = new Set(this.hiddenKeys.filter((key) => keys.includes(key)));
    for (const column of this.columns) {
      if (column.hidden && (initial || added.includes(column.key))) hidden.add(column.key);
    }
    const nextHidden = [...hidden];
    if (!sameKeys(this.hiddenKeys, nextHidden)) this.hiddenKeys = nextHidden;
    }
    this.stampUuids(this.rows);
    this.prepareSheet();
  }

  private stampUuids(list: WkGridRow[], seen = new Set<string>()): void {
    for (const row of list) {
      this.rowUuid(row, seen);
      const kids = childRows(row);
      if (kids?.length) this.stampUuids(kids, seen);
    }
  }

  private rowUuid(row: WkGridRow, seen?: Set<string>): string {
    const cached = this.rowUuids.get(row);
    if (cached) {
      seen?.add(cached);
      return cached;
    }
    let uuid = typeof row.uuid === "string" ? row.uuid.trim() : "";
    if (!uuid || seen?.has(uuid)) uuid = crypto.randomUUID();
    seen?.add(uuid);
    this.rowUuids.set(row, uuid);
    return uuid;
  }

  private rowKey(row: WkGridRow): string {
    const given = typeof row.id === "string" ? row.id.trim() : "";
    if (given) return given;
    let key = this.rowKeys.get(row);
    if (!key) {
      this.nextKey += 1;
      key = `row-${this.nextKey}`;
      this.rowKeys.set(row, key);
    }
    return key;
  }

  private keepKnown(ids: string[], apply: (next: string[]) => void): void {
    const live = new Set(this.knownIds(this.rows));
    const next = ids.filter((id) => live.has(id));
    if (!sameKeys(ids, next)) apply(next);
  }

  private knownIds(list: WkGridRow[]): string[] {
    return list.flatMap((row) => {
      const kids = childRows(row);
      return [this.rowKey(row), ...(kids ? this.knownIds(kids) : [])];
    });
  }

  private prepareSheet(): void {
    const columns = this.visibleColumns();
    const matched = this.visibleRows(columns);
    const size = Math.max(1, this.pageSize);
    const pages = Math.max(1, Math.ceil(matched.length / size) || 1);
    if (this.pagination) {
      const page = Math.min(pages, Math.max(1, Math.floor(this.page) || 1));
      if (page !== this.page) this.page = page;
    }
    const start = this.pagination ? (this.page - 1) * size : 0;
    const rows = this.pagination ? matched.slice(start, start + size) : matched;
    const pageIds = rows.map((row) => this.rowKey(row));
    const picked = pageIds.filter((id) => this.selected.includes(id)).length;
    const filtering = Object.values(this.filters).some((values) => values.length > 0);
    this.sheet = {
      columns,
      matched,
      rows,
      pages,
      span: columns.length + (this.rowDrag ? 1 : 0) + (this.selectable ? 1 : 0) + (this.innerRows ? 1 : 0),
      pageIds,
      picked,
      allPicked: pageIds.length > 0 && picked === pageIds.length,
      rangeStart: matched.length === 0 ? 0 : start + 1,
      rangeEnd: Math.min(matched.length, start + rows.length),
      empty: filtering ? this.text("noMatch") : this.text("noRows"),
    };
  }

  protected firstUpdated(): void {
    this.panel = this.renderRoot.querySelector(".panel") ?? undefined;
    this.syncManager();
  }

  protected updated(changed: Map<string, unknown>): void {
    this.#overlay?.sync();
    const select = this.renderRoot.querySelector<HTMLSelectElement>(".page-size select");
    if (select && select.value !== String(this.pageSize)) select.value = String(this.pageSize);
    if (changed.has("managerOpen")) this.syncManager();
    if (changed.has("downloadOpen") || changed.has("download")) this.syncDownload();
    if (changed.has("openFilters") || changed.has("filters") || changed.has("queries")) this.syncFilters();
    if (!changed.has("openFilters")) return;
    const previous = (changed.get("openFilters") as string[] | undefined) ?? [];
    const opened = this.openFilters.find((key) => !previous.includes(key));
    if (!opened) return;
    this.renderRoot
      .querySelector<HTMLInputElement>(`.choices[data-key="${opened}"] input[type="search"]`)
      ?.focus();
  }

  private columnByKey(key: string): WkGridColumn | undefined {
    return this.columns.find((column) => column.key === key);
  }

  private visibleColumns(): WkGridColumn[] {
    const hidden = new Set(this.hiddenKeys);
    return this.order
      .filter((key) => !hidden.has(key))
      .map((key) => this.columnByKey(key))
      .filter((column): column is WkGridColumn => Boolean(column));
  }

  private choices(key: string): string[] {
    const seen = new Set<string>();
    const values: string[] = [];
    for (const row of this.rows) {
      const value = cellText(row, key);
      if (seen.has(value)) continue;
      seen.add(value);
      values.push(value);
    }
    return values;
  }

  private matchingChoices(key: string): string[] {
    const query = (this.queries[key] ?? "").trim().toLowerCase();
    const values = this.choices(key);
    if (!query) return values;
    return values.filter((value) => value.toLowerCase().includes(query));
  }

  private canSort(column: WkGridColumn): boolean {
    return this.sortable && Boolean(column.sortable);
  }

  private canFilter(column: WkGridColumn): boolean {
    return this.filterable && Boolean(column.filterable);
  }

  private visibleRows(columns: WkGridColumn[]): WkGridRow[] {
    const active = this.filterable
      ? Object.entries(this.filters).filter(([, values]) => values.length > 0)
      : [];
    let next = this.rows.filter((row) =>
      active.every(([key, values]) =>
        values.some((value) => {
          const needle = value.trim().toLowerCase();
          return needle.length > 0 && cellText(row, key).toLowerCase().includes(needle);
        }),
      ),
    );
    if (!this.sortable || !this.sortKey || !columns.some((column) => column.key === this.sortKey && column.sortable)) return next;
    const key = this.sortKey;
    const direction = this.sortDirection === "asc" ? 1 : -1;
    next = [...next].sort((left, right) => {
      const a = cellText(left, key);
      const b = cellText(right, key);
      const result = isNumericPair(a, b) ? Number(a) - Number(b) : a.localeCompare(b);
      return result * direction;
    });
    return next;
  }

  private sort(key: string): void {
    if (this.sortKey === key) this.sortDirection = this.sortDirection === "asc" ? "desc" : "asc";
    else {
      this.sortKey = key;
      this.sortDirection = "asc";
    }
    this.dispatchEvent(
      new CustomEvent("wk-sort", {
        detail: { key, direction: this.sortDirection },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private clearQuery(key: string): void {
    if (!this.queries[key]) return;
    this.queries = { ...this.queries, [key]: "" };
  }

  private toggleFilter(key: string): void {
    const closing = this.openFilters.includes(key);
    this.openFilters = closing
      ? this.openFilters.filter((item) => item !== key)
      : [...this.openFilters, key];
    if (closing) this.clearQuery(key);
  }

  private search(key: string, value: string): void {
    this.queries = { ...this.queries, [key]: value };
  }

  private onSearchKey(key: string, event: KeyboardEvent): void {
    const selected = this.filters[key] ?? [];
    if (event.key !== "Backspace" || (event.target as HTMLInputElement).value || selected.length === 0) return;
    const last = selected[selected.length - 1];
    if (!last) return;
    event.preventDefault();
    this.pick(key, last);
  }

  private pick(key: string, value: string): void {
    const current = this.filters[key] ?? [];
    const values = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    this.filters = { ...this.filters, [key]: values };
    const filters = Object.fromEntries(Object.entries(this.filters).map(([name, selected]) => [name, selected.join(",")]));
    this.dispatchEvent(
      new CustomEvent("wk-filter", {
        detail: { key, value: values.join(","), values, filters },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private emitColumns(): void {
    const hidden = new Set(this.hiddenKeys);
    this.dispatchEvent(
      new CustomEvent("wk-columns", {
        detail: {
          columns: this.order.filter((key) => !hidden.has(key)),
          hidden: [...hidden],
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private toggleColumn(key: string): void {
    this.hiddenKeys = this.hiddenKeys.includes(key)
      ? this.hiddenKeys.filter((item) => item !== key)
      : [...this.hiddenKeys, key];
    this.emitColumns();
  }

  private onDragStart(key: string, event: DragEvent): void {
    const handle = event.currentTarget;
    const row = handle instanceof HTMLElement ? handle.closest(".manager-row") : null;
    if (!(row instanceof HTMLElement)) return;
    this.dragFrom = key;
    row.dataset.dragging = "true";
    const ghost = this.dragPreview(row);
    const transfer = event.dataTransfer;
    if (!transfer) return;
    transfer.setData("text/plain", key);
    transfer.effectAllowed = "move";
    const rect = row.getBoundingClientRect();
    transfer.setDragImage(ghost, Math.max(12, event.clientX - rect.left), Math.max(12, event.clientY - rect.top));
  }

  private dragPreview(row: HTMLElement): HTMLElement {
    this.dragGhost?.remove();
    const token = (name: string, fallback: string) => getComputedStyle(this).getPropertyValue(name).trim() || fallback;
    const ghost = document.createElement("div");
    ghost.dataset.wkDrag = "";
    ghost.setAttribute("aria-hidden", "true");
    const box = row.getBoundingClientRect();
    ghost.style.cssText = [
      "position:fixed",
      "top:0",
      "left:0",
      "transform:translate(-100vw,-100vh)",
      "display:flex",
      "align-items:center",
      "gap:0.5rem",
      `width:${Math.ceil(box.width)}px`,
      "box-sizing:border-box",
      "padding:0.45rem 0.65rem",
      `background:${token("--wk-surface", "#fff")}`,
      `color:${token("--wk-ink", "#172033")}`,
      `border:1px solid ${token("--wk-accent", "#0b6e99")}`,
      `border-radius:${token("--wk-radius", "8px")}`,
      "box-shadow:0 10px 24px rgb(23 32 51 / 18%)",
      `font:600 ${token("--wk-text-sm", "0.875rem")}/1.2 ${token("--wk-font-sans", "sans-serif")}`,
    ].join(";");
    const icon = row.querySelector("wk-icon")?.shadowRoot?.querySelector("svg");
    if (icon) {
      const copy = icon.cloneNode(true) as SVGElement;
      copy.style.width = "1rem";
      copy.style.height = "1rem";
      copy.style.flex = "0 0 auto";
      ghost.append(copy);
    }
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = Boolean(row.querySelector("input")?.checked);
    input.tabIndex = -1;
    const name = document.createElement("span");
    name.textContent = row.querySelector("label")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    ghost.append(input, name);
    document.body.append(ghost);
    ghost.getBoundingClientRect();
    this.dragGhost = ghost;
    return ghost;
  }

  private onDragEnd = (): void => {
    this.finishDrag();
  };

  private finishDrag(): void {
    this.dragFrom = "";
    this.dragGhost?.remove();
    this.dragGhost = undefined;
    this.renderRoot.querySelectorAll(".manager-row").forEach((row) => {
      row.removeAttribute("data-dragging");
      row.removeAttribute("data-over");
    });
  }

  private onDragOver(event: DragEvent): void {
    event.preventDefault();
    const row = event.currentTarget as HTMLElement;
    row.dataset.over = "true";
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  }

  private onDragLeave(event: DragEvent): void {
    const row = event.currentTarget as HTMLElement;
    const next = event.relatedTarget;
    if (next instanceof Node && row.contains(next)) return;
    row.removeAttribute("data-over");
  }

  private onDrop(key: string, event: DragEvent): void {
    event.preventDefault();
    const from = this.dragFrom || event.dataTransfer?.getData("text/plain") || "";
    this.finishDrag();
    if (!from || from === key) return;
    const next = [...this.order];
    const fromIndex = next.indexOf(from);
    const toIndex = next.indexOf(key);
    if (fromIndex < 0 || toIndex < 0) return;
    next.splice(fromIndex, 1);
    next.splice(toIndex, 0, from);
    this.order = next;
    this.emitColumns();
  }

  private reorderLocked(): boolean {
    return Boolean(this.sortable && this.sortKey);
  }

  private nudgeColumn(key: string, delta: number): void {
    const next = [...this.order];
    const from = next.indexOf(key);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= next.length) return;
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    this.order = next;
    this.emitColumns();
  }

  private onColumnKey(key: string, event: KeyboardEvent): void {
    if (event.key === "Escape") {
      this.lifted = "";
      return;
    }
    const token = `column:${key}`;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.lifted = this.lifted === token ? "" : token;
      return;
    }
    if (this.lifted !== token) return;
    const delta = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!delta) return;
    event.preventDefault();
    this.nudgeColumn(key, delta);
  }

  private childGroup(list: WkGridRow[], id: string): string[] | null {
    for (const row of list) {
      const kids = childRows(row);
      if (!kids?.length) continue;
      if (kids.some((item) => this.rowKey(item) === id)) return kids.map((item) => this.rowKey(item));
      const deeper = this.childGroup(kids, id);
      if (deeper) return deeper;
    }
    return null;
  }

  private onRowKey(id: string, event: KeyboardEvent): void {
    if (this.reorderLocked()) return;
    if (event.key === "Escape") {
      this.lifted = "";
      return;
    }
    const token = `row:${id}`;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.lifted = this.lifted === token ? "" : token;
      return;
    }
    if (this.lifted !== token) return;
    const delta = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    if (!delta) return;
    event.preventDefault();
    const ids = this.childGroup(this.rows, id) ?? this.sheet.rows.map((row) => this.rowKey(row));
    const next = ids[ids.indexOf(id) + delta];
    if (!next) return;
    this.moveRow(id, next);
  }

  private selectFiltered(): void {
    const ids = this.sheet.matched.flatMap((row) => {
      const kids = childRows(row);
      return [this.rowKey(row), ...(kids ? this.knownIds(kids) : [])];
    });
    const chosen = new Set(ids);
    const all = ids.length > 0 && ids.every((id) => this.selected.includes(id));
    this.selected = all ? this.selected.filter((id) => !chosen.has(id)) : [...new Set([...this.selected, ...ids])];
    this.emitSelect();
  }

  private clearSort(): void {
    this.sortKey = "";
  }

  private sizeChoices(): number[] {
    return [...new Set([this.pageSize, 10, 25, 50])].filter((size) => size > 0).sort((left, right) => left - right);
  }

  private onPageSize(event: Event): void {
    const size = Math.max(1, Math.floor(Number((event.target as HTMLSelectElement).value)) || this.pageSize);
    if (size === this.pageSize) return;
    const pages = Math.max(1, Math.ceil(this.sheet.matched.length / size) || 1);
    this.pageSize = size;
    this.page = 1;
    this.dispatchEvent(
      new CustomEvent("wk-page", {
        detail: { page: 1, pages, pageSize: size },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private relayInner(id: string, event: Event): void {
    event.stopPropagation();
    this.dispatchEvent(
      new CustomEvent("wk-inner", {
        detail: { id, event: event.type, detail: event instanceof CustomEvent ? event.detail : null },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private flattenExport(list: WkGridRow[], labelKey: string, parent = "", depth = 0): Array<{ row: WkGridRow; parent: string; depth: number }> {
    const out: Array<{ row: WkGridRow; parent: string; depth: number }> = [];
    for (const row of list) {
      out.push({ row, parent, depth });
      const kids = childRows(row);
      if (!kids?.length) continue;
      const name = cellText(row, labelKey) || (typeof row.id === "string" ? row.id : "");
      out.push(...this.flattenExport(kids, labelKey, name, depth + 1));
    }
    return out;
  }

  private emitSelect(): void {
    const ids = this.knownIds(this.rows).filter((id) => this.selected.includes(id));
    this.dispatchEvent(new CustomEvent("wk-select", { detail: { ids }, bubbles: true, composed: true }));
  }

  private toggleRow(id: string): void {
    this.selected = this.selected.includes(id) ? this.selected.filter((item) => item !== id) : [...this.selected, id];
    this.emitSelect();
  }

  private togglePage(on: boolean, ids: string[]): void {
    const next = new Set(this.selected);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    this.selected = [...next];
    this.emitSelect();
  }

  private toggleInner(id: string): void {
    const open = !this.openIds.includes(id);
    this.openIds = open ? [...this.openIds, id] : this.openIds.filter((item) => item !== id);
    this.dispatchEvent(new CustomEvent("wk-expand", { detail: { id, open }, bubbles: true, composed: true }));
  }

  private onPage = (event: CustomEvent<{ page: number }>): void => {
    event.stopPropagation();
    const page = event.detail?.page;
    if (!page || page === this.page) return;
    this.page = page;
    const pages = Math.max(1, Math.ceil(this.visibleRows(this.visibleColumns()).length / this.pageSize));
    this.dispatchEvent(
      new CustomEvent("wk-page", {
        detail: { page, pages, pageSize: this.pageSize },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private rewriteNested(list: WkGridRow[], fromId: string, toId: string): WkGridRow[] | null {
    for (const row of list) {
      const kids = childRows(row);
      if (!kids?.length) continue;
      const fromIndex = kids.findIndex((item) => this.rowKey(item) === fromId);
      const toIndex = kids.findIndex((item) => this.rowKey(item) === toId);
      if (fromIndex >= 0 && toIndex >= 0) {
        if (fromIndex === toIndex) return list;
        const nextKids = [...kids];
        const [item] = nextKids.splice(fromIndex, 1);
        if (!item) return list;
        nextKids.splice(toIndex, 0, item);
        return list.map((entry) => (entry === row ? { ...entry, rows: nextKids } : entry));
      }
      if (fromIndex >= 0 || toIndex >= 0) return null;
      const deeper = this.rewriteNested(kids, fromId, toId);
      if (deeper) return list.map((entry) => (entry === row ? { ...entry, rows: deeper } : entry));
    }
    return null;
  }

  private moveRow(fromId: string, toId: string): void {
    const nested = this.rewriteNested(this.rows, fromId, toId);
    if (nested) {
      this.rows = nested;
      this.dispatchEvent(new CustomEvent("wk-rows", { detail: { rows: this.rows }, bubbles: true, composed: true }));
      return;
    }
    const columns = this.visibleColumns();
    const matched = this.visibleRows(columns);
    const size = this.pagination ? this.pageSize : matched.length;
    const start = this.pagination ? (this.page - 1) * size : 0;
    const slice = matched.slice(start, start + size);
    const fromIndex = slice.findIndex((row) => this.rowKey(row) === fromId);
    const toIndex = slice.findIndex((row) => this.rowKey(row) === toId);
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return;
    const moved = [...slice];
    const [item] = moved.splice(fromIndex, 1);
    if (!item) return;
    moved.splice(toIndex, 0, item);
    const nextMatched = [...matched.slice(0, start), ...moved, ...matched.slice(start + size)];
    const queue = [...nextMatched];
    const seen = new Set(matched);
    this.rows = this.rows.map((row) => (seen.has(row) ? queue.shift() ?? row : row));
    this.dispatchEvent(new CustomEvent("wk-rows", { detail: { rows: this.rows }, bubbles: true, composed: true }));
  }

  private onRowDragStart(id: string, event: DragEvent): void {
    if (this.reorderLocked()) {
      event.preventDefault();
      return;
    }
    const handle = event.currentTarget;
    const row = handle instanceof HTMLElement ? handle.closest("tr") : null;
    if (!(row instanceof HTMLElement)) return;
    this.rowDragId = id;
    row.dataset.dragging = "true";
    const ghost = this.rowPreview(row);
    const transfer = event.dataTransfer;
    if (!transfer) return;
    transfer.setData("text/plain", id);
    transfer.effectAllowed = "move";
    const rect = row.getBoundingClientRect();
    transfer.setDragImage(ghost, Math.max(12, event.clientX - rect.left), Math.max(12, event.clientY - rect.top));
  }

  private rowPreview(row: HTMLElement): HTMLElement {
    this.dragGhost?.remove();
    const token = (name: string, fallback: string) => getComputedStyle(this).getPropertyValue(name).trim() || fallback;
    const ghost = document.createElement("div");
    ghost.dataset.wkDrag = "";
    ghost.setAttribute("aria-hidden", "true");
    const box = row.getBoundingClientRect();
    ghost.style.cssText = [
      "position:fixed",
      "top:0",
      "left:0",
      "transform:translate(-100vw,-100vh)",
      "display:flex",
      "align-items:center",
      `width:${Math.max(160, Math.ceil(box.width))}px`,
      "box-sizing:border-box",
      "padding:0.55rem 0.75rem",
      `background:${token("--wk-surface", "#fff")}`,
      `color:${token("--wk-ink", "#172033")}`,
      `border:1px solid ${token("--wk-accent", "#0b6e99")}`,
      `border-radius:${token("--wk-radius", "8px")}`,
      "box-shadow:0 10px 24px rgb(23 32 51 / 18%)",
      `font:600 ${token("--wk-text-sm", "0.875rem")}/1.2 ${token("--wk-font-sans", "sans-serif")}`,
    ].join(";");
    ghost.textContent = [...row.querySelectorAll("td")]
      .map((cell) => cell.textContent?.replace(/\s+/g, " ").trim() ?? "")
      .filter(Boolean)
      .join("   ");
    document.body.append(ghost);
    ghost.getBoundingClientRect();
    this.dragGhost = ghost;
    return ghost;
  }

  private onRowDragEnd = (): void => {
    this.finishRowDrag();
  };

  private finishRowDrag(): void {
    this.rowDragId = "";
    this.dragGhost?.remove();
    this.dragGhost = undefined;
    this.renderRoot.querySelectorAll("tbody tr").forEach((row) => {
      row.removeAttribute("data-dragging");
      row.removeAttribute("data-over");
    });
  }

  private onRowDragOver(event: DragEvent): void {
    event.preventDefault();
    const row = event.currentTarget as HTMLElement;
    row.dataset.over = "true";
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  }

  private onRowDragLeave(event: DragEvent): void {
    const row = event.currentTarget as HTMLElement;
    const next = event.relatedTarget;
    if (next instanceof Node && row.contains(next)) return;
    row.removeAttribute("data-over");
  }

  private onRowDrop(id: string, event: DragEvent): void {
    event.preventDefault();
    const from = this.rowDragId || event.dataTransfer?.getData("text/plain") || "";
    this.finishRowDrag();
    if (!from || from === id) return;
    this.moveRow(from, id);
  }

  private fileStem(): string {
    const stem = this.caption.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return stem || "records";
  }

  private exportAs(kind: "csv" | "pdf"): void {
    const columns = this.visibleColumns();
    const labelKey = columns[0]?.key ?? "";
    const tree = this.flattenExport(this.visibleRows(columns), labelKey);
    const nested = tree.some((item) => item.depth > 0);
    const exportColumns = nested ? [{ key: "wk-parent", label: "Parent" }, ...columns] : columns;
    const rows = tree.map(({ row, parent, depth }) => {
      const copy: WkGridRow = { ...row };
      if (nested) copy["wk-parent"] = parent;
      if (labelKey && depth > 0) copy[labelKey] = `${"  ".repeat(depth)}${cellText(row, labelKey)}`;
      return copy;
    });
    const stem = this.fileStem();
    if (kind === "csv") {
      saveFile(`${stem}.csv`, new Blob([tableCsv(exportColumns, rows)], { type: "text/csv;charset=utf-8" }));
    } else {
      saveFile(`${stem}.pdf`, new Blob([tablePdf(this.caption, exportColumns, rows)], { type: "application/pdf" }));
    }
    this.downloadOpen = false;
  }

  private onReposition = (): void => {
    if (this.managerOpen) this.place();
    if (this.downloadOpen) this.placeDownload();
    this.syncFilters();
  };

  private syncFilters(): void {
    this.renderRoot.querySelectorAll<HTMLElement>(".choices").forEach((menu) => {
      const key = menu.dataset.key ?? "";
      const open = this.openFilters.includes(key);
      const shown = menu.matches(":popover-open");
      if (open && !shown && "showPopover" in menu) menu.showPopover();
      else if (!open && shown && "hidePopover" in menu) menu.hidePopover();
      if (open) this.placeNear(menu);
    });
  }

  private placeNear(menu: HTMLElement): void {
    const trigger = this.renderRoot.querySelector(`[data-filter="${menu.dataset.key}"]`);
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = menu.offsetWidth || 160;
    const height = menu.offsetHeight || 120;
    const margin = 8;
    const left = Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin));
    const top = Math.max(margin, Math.min(rect.bottom + 4, window.innerHeight - height - margin));
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
  }

  private onFilterToggle(key: string): void {
    const menu = this.renderRoot.querySelector(`.choices[data-key="${key}"]`);
    if (menu?.matches(":popover-open")) return;
    if (!this.openFilters.includes(key)) return;
    this.openFilters = this.openFilters.filter((item) => item !== key);
    this.clearQuery(key);
  }

  private place(): void {
    const trigger = this.renderRoot.querySelector(".trigger");
    const panel = this.panel;
    if (!trigger || !panel) return;
    const rect = trigger.getBoundingClientRect();
    const width = panel.offsetWidth || 256;
    const margin = 8;
    const left = Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin));
    panel.style.top = `${rect.bottom + 4}px`;
    panel.style.left = `${left}px`;
  }

  private syncManager(): void {
    this.panel = this.renderRoot.querySelector(".panel") ?? undefined;
    const panel = this.panel;
    if (!panel || !("showPopover" in panel)) return;
    const shown = panel.matches(":popover-open");
    if (this.managerOpen && !shown) panel.showPopover();
    else if (!this.managerOpen && shown) panel.hidePopover();
    if (this.managerOpen) requestAnimationFrame(() => this.place());
  }

  private onToggle(): void {
    if (!this.panel?.matches(":popover-open")) this.managerOpen = false;
  }

  private syncDownload(): void {
    const menu = this.renderRoot.querySelector<HTMLElement>(".downloads");
    if (!menu || !("showPopover" in menu)) return;
    const shown = menu.matches(":popover-open");
    if (this.downloadOpen && !shown) menu.showPopover();
    else if (!this.downloadOpen && shown) menu.hidePopover();
    if (this.downloadOpen) requestAnimationFrame(() => this.placeDownload());
  }

  private placeDownload(): void {
    const trigger = this.renderRoot.querySelector("button.download");
    const menu = this.renderRoot.querySelector<HTMLElement>(".downloads");
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const width = menu.offsetWidth || 128;
    const margin = 8;
    const left = Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin));
    menu.style.top = `${rect.bottom + 4}px`;
    menu.style.left = `${left}px`;
  }

  private onDownloadToggle(): void {
    const menu = this.renderRoot.querySelector(".downloads");
    if (!menu?.matches(":popover-open")) this.downloadOpen = false;
  }

  render() {
    return renderDataGrid(this as unknown as GridHost);
  }
}

defineElement("wk-data-grid", WkDataGrid);

declare global {
  interface HTMLElementTagNameMap {
    "wk-data-grid": WkDataGrid;
  }
}
