import { html, nothing, type TemplateResult } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import { cssText } from "../../../styles/css.js";
import wkStyles from "../../../styles/components/wk-data-grid.css";
import { WkElement } from "../../../base/index.js";
import { defineElement } from "../../../registry/index.js";
import "../wk-icon/index.js";
import "../wk-pagination/index.js";
import { saveFile, tableCsv, tablePdf } from "./export-table.js";

export type WkGridColumn = {
  key: string;
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  hidden?: boolean;
};

export type WkGridSpec = {
  caption?: string;
  columns: WkGridColumn[];
  rows: WkGridRow[];
  sortable?: boolean;
  filterable?: boolean;
  columnManager?: boolean;
  download?: boolean;
  pagination?: boolean;
  pageSize?: number;
  selectable?: boolean;
  innerRows?: boolean;
  rowDrag?: boolean;
};

export type WkGridRow = {
  id?: string;
  uuid?: string;
  detail?: string;
  rows?: WkGridRow[];
  grid?: WkGridSpec;
  [key: string]: string | WkGridRow[] | WkGridSpec | undefined;
};

function cellText(row: WkGridRow, key: string): string {
  const value = row[key];
  return typeof value === "string" ? value : "";
}

function childRows(row: WkGridRow): WkGridRow[] | null {
  return Array.isArray(row.rows) ? row.rows : null;
}

function childGrid(row: WkGridRow): WkGridSpec | null {
  const grid = row.grid;
  if (!grid || typeof grid !== "object" || Array.isArray(grid)) return null;
  if (!Array.isArray(grid.columns) || !Array.isArray(grid.rows)) return null;
  return grid;
}

function detailText(row: WkGridRow): string {
  return typeof row.detail === "string" ? row.detail : "";
}

type SortDirection = "asc" | "desc";

const legacyFlag = {
  fromAttribute(value: string | null): boolean {
    return value !== null && value !== "false";
  },
  toAttribute(value: boolean): string | null {
    return value ? "" : null;
  },
};

function sameKeys(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((key, index) => key === right[index]);
}

function isNumericPair(left: string, right: string): boolean {
  if (left.trim() === "" || right.trim() === "") return false;
  return Number.isFinite(Number(left)) && Number.isFinite(Number(right));
}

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
    empty: "No rows yet.",
  };

  private panel?: HTMLElement;
  private dragFrom = "";
  private rowDragId = "";
  private dragGhost?: HTMLElement;
  private rowKeys = new WeakMap<WkGridRow, string>();
  private rowUuids = new WeakMap<WkGridRow, string>();
  private nextKey = 0;

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("resize", this.onReposition);
    window.addEventListener("scroll", this.onReposition, true);
  }

  override disconnectedCallback(): void {
    this.finishDrag();
    this.finishRowDrag();
    window.removeEventListener("resize", this.onReposition);
    window.removeEventListener("scroll", this.onReposition, true);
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
      empty: filtering ? "No rows match these filters." : "No rows yet.",
    };
  }

  protected firstUpdated(): void {
    this.panel = this.renderRoot.querySelector(".panel") ?? undefined;
    this.syncManager();
  }

  protected updated(changed: Map<string, unknown>): void {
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

  private renderGrid(id: string, uuid: string, grid: WkGridSpec, span: number) {
    const relay = (event: Event) => this.relayInner(id, event);
    return html`<tr class="inner" data-wk-parent=${uuid}>
      <td
        class="nest"
        colspan=${String(Math.max(span, 1))}
        @wk-sort=${relay}
        @wk-filter=${relay}
        @wk-columns=${relay}
        @wk-page=${relay}
        @wk-select=${relay}
        @wk-expand=${relay}
        @wk-rows=${relay}
      >
        <wk-data-grid
          caption=${grid.caption ?? ""}
          .sortable=${grid.sortable !== false}
          .filterable=${grid.filterable !== false}
          .columnManager=${grid.columnManager !== false}
          ?download=${Boolean(grid.download)}
          ?pagination=${Boolean(grid.pagination)}
          page-size=${grid.pageSize ?? 10}
          ?selectable=${Boolean(grid.selectable)}
          ?inner-rows=${Boolean(grid.innerRows)}
          ?row-drag=${Boolean(grid.rowDrag)}
          .columns=${grid.columns}
          .rows=${grid.rows}
        ></wk-data-grid>
      </td>
    </tr>`;
  }

  private renderRow(row: WkGridRow, columns: WkGridColumn[], span: number, depth: number): TemplateResult {
    const id = this.rowKey(row);
    const uuid = this.rowUuid(row);
    const name = cellText(row, columns[0]?.key ?? "") || id;
    const open = this.openIds.includes(id);
    const children = childRows(row);
    const grid = childGrid(row);
    const detail = detailText(row);
    const expandable = Boolean(detail || children?.length || grid);
    return html`
      <tr
        data-wk-row=${uuid}
        data-depth=${String(depth)}
        ?data-open=${open}
        ?data-selected=${this.selected.includes(id)}
        style=${styleMap({ "--wk-row-depth": String(depth) })}
        @dragover=${this.rowDrag ? this.onRowDragOver : null}
        @dragleave=${this.rowDrag ? this.onRowDragLeave : null}
        @drop=${this.rowDrag ? (event: DragEvent) => this.onRowDrop(id, event) : null}
      >
        ${this.rowDrag
          ? html`<td class="lead">
              <button
                type="button"
                class="handle"
                draggable=${this.reorderLocked() ? "false" : "true"}
                ?disabled=${this.reorderLocked()}
                aria-label=${this.reorderLocked() ? `Reorder ${name}, unavailable while sorted` : `Reorder ${name}`}
                aria-pressed=${this.lifted === `row:${id}` ? "true" : "false"}
                aria-keyshortcuts="ArrowUp ArrowDown Enter"
                @dragstart=${(event: DragEvent) => this.onRowDragStart(id, event)}
                @dragend=${this.onRowDragEnd}
                @keydown=${(event: KeyboardEvent) => this.onRowKey(id, event)}
              >
                <wk-icon name="menu" size="sm"></wk-icon>
              </button>
            </td>`
          : nothing}
        ${this.selectable
          ? html`<td class="lead">
              <input
                type="checkbox"
                aria-label=${`Select ${name}`}
                .checked=${this.selected.includes(id)}
                @change=${() => this.toggleRow(id)}
              />
            </td>`
          : nothing}
        ${this.innerRows
          ? html`<td class="lead">
              ${expandable
                ? html`<button
                    class="expander"
                    type="button"
                    aria-expanded=${open ? "true" : "false"}
                    aria-label=${`${open ? "Hide" : "Show"} details for ${name}`}
                    @click=${() => this.toggleInner(id)}
                  >
                    <wk-icon name=${open ? "chevron-down" : "chevron-right"} size="sm"></wk-icon>
                  </button>`
                : nothing}
            </td>`
          : nothing}
        ${repeat(
          columns,
          (column) => column.key,
          (column, index) => html`<td class=${classMap({ tree: index === 0 })}>${cellText(row, column.key)}</td>`,
        )}
      </tr>
      ${this.innerRows && open && grid ? this.renderGrid(id, uuid, grid, span) : nothing}
      ${this.innerRows && open && !grid && children?.length
        ? repeat(children, (child) => this.rowUuid(child), (child) => this.renderRow(child, columns, span, depth + 1))
        : nothing}
      ${this.innerRows && open && !grid && !children?.length && detail
        ? html`<tr class="inner" data-wk-parent=${uuid}><td colspan=${String(Math.max(span, 1))}>${detail}</td></tr>`
        : nothing}
    `;
  }

  render() {
    const { columns, matched, rows, pages, span, pageIds, picked, allPicked, rangeStart, rangeEnd, empty } = this.sheet;
    return html`
      <div class="frame">
        <div class="sheet">
        <table part="table">
          ${this.caption || this.columnManager || this.download || (this.rowDrag && this.sortKey)
            ? html`<caption>
                <div class="bar">
                ${this.caption ? html`<span class="title">${this.caption}</span>` : nothing}
                ${this.rowDrag && this.sortKey
                  ? html`<button type="button" class="sort-note" @click=${() => this.clearSort()}>
                      Sorted by ${this.columnByKey(this.sortKey)?.label ?? this.sortKey}. Clear sort to reorder rows.
                    </button>`
                  : nothing}
                ${this.columnManager || this.download
                  ? html`<div class="tools">
          ${this.download
            ? html`<button
                class="download"
                type="button"
                aria-label="Download"
                aria-haspopup="menu"
                aria-expanded=${this.downloadOpen ? "true" : "false"}
                @click=${() => {
                  this.downloadOpen = !this.downloadOpen;
                }}
              >
                <wk-icon name="download" size="sm"></wk-icon>
              </button>
              <div class="downloads" popover="auto" role="menu" aria-label="Download" @toggle=${this.onDownloadToggle}>
                <button type="button" role="menuitem" @click=${() => this.exportAs("csv")}>CSV</button>
                <button type="button" role="menuitem" @click=${() => this.exportAs("pdf")}>PDF</button>
              </div>`
            : null}
          ${this.columnManager
            ? html`<button
            class="trigger"
            type="button"
            aria-label="Columns"
            aria-haspopup="dialog"
            aria-expanded=${this.managerOpen ? "true" : "false"}
            @click=${() => {
              this.managerOpen = !this.managerOpen;
            }}
          >
            <wk-icon name="settings" size="sm"></wk-icon>
          </button>
          <div class="panel" popover="auto" role="dialog" aria-label="Columns" @toggle=${this.onToggle}>
            ${this.order.map((key) => {
              const column = this.columnByKey(key);
              if (!column) return null;
              const shown = !this.hiddenKeys.includes(key);
              return html`
                <div
                  class="manager-row"
                  @dragover=${this.onDragOver}
                  @dragleave=${this.onDragLeave}
                  @drop=${(event: DragEvent) => this.onDrop(key, event)}
                >
                  <button
                    type="button"
                    class="handle"
                    draggable="true"
                    aria-label=${`Reorder ${column.label}`}
                    aria-pressed=${this.lifted === `column:${key}` ? "true" : "false"}
                    aria-keyshortcuts="ArrowLeft ArrowRight Enter"
                    @dragstart=${(event: DragEvent) => this.onDragStart(key, event)}
                    @dragend=${this.onDragEnd}
                    @keydown=${(event: KeyboardEvent) => this.onColumnKey(key, event)}
                  >
                    <wk-icon name="menu" size="sm"></wk-icon>
                  </button>
                  <label>
                    <input
                      type="checkbox"
                      .checked=${shown}
                      @change=${() => this.toggleColumn(key)}
                    />
                    ${column.label}
                  </label>
                </div>
              `;
            })}
          </div>`
            : nothing}
                </div>`
                  : nothing}
                </div>
              </caption>`
            : nothing}
          <thead>
            <tr>
              ${this.rowDrag ? html`<th class="lead"><span class="sr">Reorder</span></th>` : null}
              ${this.selectable
                ? html`<th class="lead">
                    <input
                      type="checkbox"
                      aria-label="Select all rows"
                      .checked=${allPicked}
                      .indeterminate=${picked > 0 && !allPicked}
                      ?disabled=${pageIds.length === 0}
                      @change=${(event: Event) => this.togglePage((event.target as HTMLInputElement).checked, pageIds)}
                    />
                  </th>`
                : null}
              ${this.innerRows ? html`<th class="lead"><span class="sr">Details</span></th>` : null}
              ${repeat(columns, (column) => column.key, (column) => {
                const active = this.sortKey === column.key;
                const sorting = this.canSort(column);
                const filtering = this.canFilter(column);
                const sort = !sorting ? "none" : active ? this.sortDirection === "asc" ? "ascending" : "descending" : "none";
                const sortIcon = !active ? "chevron-down" : this.sortDirection === "asc" ? "chevron-up" : "chevron-down";
                const selected = this.filters[column.key] ?? [];
                const filterOpen = this.openFilters.includes(column.key);
                const matches = filtering ? this.matchingChoices(column.key) : [];
                return html`
                  <th scope="col" aria-sort=${sort}>
                    <span class="head">
                      ${sorting
                        ? html`<button class="sort" type="button" @click=${() => this.sort(column.key)}>
                            <span>${column.label}</span>
                            <wk-icon name=${sortIcon} size="sm"></wk-icon>
                          </button>`
                        : html`<span class="label">${column.label}</span>`}
                      ${filtering
                        ? html`<span class="filter-anchor">
                            <button
                              class="filter"
                              type="button"
                              data-filter=${column.key}
                              aria-label=${`Filter ${column.label}`}
                              aria-haspopup="dialog"
                              aria-expanded=${filterOpen ? "true" : "false"}
                              aria-pressed=${selected.length > 0 ? "true" : "false"}
                              @click=${() => this.toggleFilter(column.key)}
                            >
                              <wk-icon name="filter" size="sm"></wk-icon>
                            </button>
                            <div
                              class="choices"
                              data-key=${column.key}
                              popover="auto"
                              role="group"
                              aria-label=${`Filter ${column.label}`}
                              @toggle=${() => this.onFilterToggle(column.key)}
                            >
                              <div class="finder">
                                ${selected.map(
                                  (value) => html`
                                    <span class="picked">
                                      <span>${value}</span>
                                      <button
                                        type="button"
                                        aria-label=${`Remove ${value}`}
                                        @mousedown=${(event: Event) => event.preventDefault()}
                                        @click=${() => this.pick(column.key, value)}
                                      >
                                        <wk-icon name="close" size="sm"></wk-icon>
                                      </button>
                                    </span>
                                  `,
                                )}
                                <input
                                  type="search"
                                  aria-label=${`Search ${column.label}`}
                                  placeholder="Search"
                                  .value=${this.queries[column.key] ?? ""}
                                  @input=${(event: Event) =>
                                    this.search(column.key, (event.target as HTMLInputElement).value)}
                                  @keydown=${(event: KeyboardEvent) => this.onSearchKey(column.key, event)}
                                />
                              </div>
                              <div class="options">
                                ${matches.length
                                  ? matches.map(
                                      (value) => html`
                                        <label>
                                          <input
                                            type="checkbox"
                                            .checked=${selected.includes(value)}
                                            @change=${() => this.pick(column.key, value)}
                                          />
                                          ${value}
                                        </label>
                                      `,
                                    )
                                  : html`<p class="empty">No matches</p>`}
                              </div>
                            </div>
                          </span>`
                        : null}
                    </span>
                  </th>
                `;
              })}
            </tr>
          </thead>
          <tbody>
            ${rows.length
              ? repeat(rows, (row) => this.rowUuid(row), (row) => this.renderRow(row, columns, span, 0))
              : html`<tr><td class="empty" colspan=${String(Math.max(span, 1))}>${empty}</td></tr>`}
          </tbody>
          ${this.pagination || this.selectable
            ? html`<tfoot>
                <tr>
                  <td colspan=${String(Math.max(span, 1))}>
                    <div class="pager">
                      <div class="pager-meta">
                        ${this.pagination ? html`<span class="range">${rangeStart}–${rangeEnd} of ${matched.length}</span>` : nothing}
                        ${this.selectable
                          ? html`<span class="picked-count">${this.selected.length} selected</span>
                              <button type="button" class="select-all" @click=${() => this.selectFiltered()}>
                                ${this.sheet.matched.length > 0 && this.sheet.matched.every((row) => {
                                  const kids = childRows(row);
                                  const ids = [this.rowKey(row), ...(kids ? this.knownIds(kids) : [])];
                                  return ids.every((item) => this.selected.includes(item));
                                })
                                  ? "Clear selection"
                                  : "Select all rows"}
                              </button>`
                          : nothing}
                      </div>
                      ${this.pagination
                        ? html`<div class="pager-controls">
                            <label class="page-size">
                              Rows per page
                              <select aria-label="Rows per page" @change=${(event: Event) => this.onPageSize(event)}>
                                ${this.sizeChoices().map(
                                  (size) => html`<option value=${size} ?selected=${size === this.pageSize}>${size}</option>`,
                                )}
                              </select>
                            </label>
                            <wk-pagination page=${this.page} pages=${pages} @wk-change=${this.onPage}></wk-pagination>
                          </div>`
                        : nothing}
                    </div>
                  </td>
                </tr>
              </tfoot>`
            : nothing}
        </table>
        </div>
      </div>
    `;
  }
}

defineElement("wk-data-grid", WkDataGrid);

declare global {
  interface HTMLElementTagNameMap {
    "wk-data-grid": WkDataGrid;
  }
}
