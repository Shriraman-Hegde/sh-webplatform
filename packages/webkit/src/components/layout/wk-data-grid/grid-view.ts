import { html, nothing, type TemplateResult } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { MessageKey } from "../../../base/index.js";
import { cellText, childGrid, childRows, detailText } from "./grid-model.js";
import type { WkGridColumn, WkGridRow, WkGridSpec } from "./grid-model.js";

type GridSheet = {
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
};

/** Members the view reads. The class keeps these private and asserts once at the call. */
export type GridHost = {
  sheet: GridSheet;
  order: string[];
  caption: string;
  columnManager: boolean;
  download: boolean;
  rowDrag: boolean;
  sortKey: string;
  selectable: boolean;
  innerRows: boolean;
  pagination: boolean;
  selected: string[];
  openIds: string[];
  lifted: string;
  hiddenKeys: string[];
  managerOpen: boolean;
  downloadOpen: boolean;
  openFilters: string[];
  queries: Record<string, string>;
  filters: Record<string, string[]>;
  sortDirection: "asc" | "desc";
  page: number;
  pageSize: number;
  text: (key: MessageKey, vars?: Record<string, string | number>) => string;
  rowKey: (row: WkGridRow) => string;
  rowUuid: (row: WkGridRow, seen?: Set<string>) => string;
  reorderLocked: () => boolean;
  clearSort: () => void;
  columnByKey: (key: string) => WkGridColumn | undefined;
  canSort: (column: WkGridColumn) => boolean;
  canFilter: (column: WkGridColumn) => boolean;
  matchingChoices: (key: string) => string[];
  sizeChoices: () => number[];
  knownIds: (list: WkGridRow[]) => string[];
  togglePage: (on: boolean, ids: string[]) => void;
  selectFiltered: () => void;
  onPageSize: (event: Event) => void;
  onPage: (event: CustomEvent<{ page: number }>) => void;
  toggleRow: (id: string) => void;
  toggleInner: (id: string) => void;
  toggleColumn: (key: string) => void;
  toggleFilter: (key: string) => void;
  onFilterToggle: (key: string) => void;
  pick: (key: string, value: string) => void;
  search: (key: string, value: string) => void;
  sort: (key: string) => void;
  exportAs: (kind: "csv" | "pdf") => void;
  onDownloadToggle: () => void;
  onToggle: () => void;
  onDragOver: (event: DragEvent) => void;
  onDragLeave: (event: DragEvent) => void;
  onDrop: (key: string, event: DragEvent) => void;
  onDragStart: (key: string, event: DragEvent) => void;
  onDragEnd: () => void;
  onColumnKey: (key: string, event: KeyboardEvent) => void;
  onRowDragStart: (id: string, event: DragEvent) => void;
  onRowDragEnd: () => void;
  onRowDragOver: (event: DragEvent) => void;
  onRowDragLeave: (event: DragEvent) => void;
  onRowDrop: (id: string, event: DragEvent) => void;
  onRowKey: (id: string, event: KeyboardEvent) => void;
  onSearchKey: (key: string, event: KeyboardEvent) => void;
  relayInner: (id: string, event: Event) => void;
};

function renderNested(host: GridHost, id: string, uuid: string, grid: WkGridSpec, span: number) {
    const relay = (event: Event) => host.relayInner(id, event);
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

  function renderGridRow(host: GridHost, row: WkGridRow, columns: WkGridColumn[], span: number, depth: number): TemplateResult {
    const id = host.rowKey(row);
    const uuid = host.rowUuid(row);
    const name = cellText(row, columns[0]?.key ?? "") || id;
    const open = host.openIds.includes(id);
    const children = childRows(row);
    const grid = childGrid(row);
    const detail = detailText(row);
    const expandable = Boolean(detail || children?.length || grid);
    return html`
      <tr
        data-wk-row=${uuid}
        data-depth=${String(depth)}
        ?data-open=${open}
        ?data-selected=${host.selected.includes(id)}
        style=${styleMap({ "--wk-row-depth": String(depth) })}
        @dragover=${host.rowDrag ? host.onRowDragOver : null}
        @dragleave=${host.rowDrag ? host.onRowDragLeave : null}
        @drop=${host.rowDrag ? (event: DragEvent) => host.onRowDrop(id, event) : null}
      >
        ${host.rowDrag
          ? html`<td class="lead">
              <button
                type="button"
                class="handle"
                draggable=${host.reorderLocked() ? "false" : "true"}
                ?disabled=${host.reorderLocked()}
                aria-label=${host.reorderLocked() ? host.text("reorderLocked", { name }) : host.text("reorderNamed", { name })}
                aria-pressed=${host.lifted === `row:${id}` ? "true" : "false"}
                aria-keyshortcuts="ArrowUp ArrowDown Enter"
                @dragstart=${(event: DragEvent) => host.onRowDragStart(id, event)}
                @dragend=${host.onRowDragEnd}
                @keydown=${(event: KeyboardEvent) => host.onRowKey(id, event)}
              >
                <wk-icon name="menu" size="sm"></wk-icon>
              </button>
            </td>`
          : nothing}
        ${host.selectable
          ? html`<td class="lead">
              <input
                type="checkbox"
                aria-label=${host.text("selectNamed", { name })}
                .checked=${host.selected.includes(id)}
                @change=${() => host.toggleRow(id)}
              />
            </td>`
          : nothing}
        ${host.innerRows
          ? html`<td class="lead">
              ${expandable
                ? html`<button
                    class="expander"
                    type="button"
                    aria-expanded=${open ? "true" : "false"}
                    aria-label=${open ? host.text("hideDetails", { name }) : host.text("showDetails", { name })}
                    @click=${() => host.toggleInner(id)}
                  >
                    <wk-icon class=${open ? "" : "dir"} name=${open ? "chevron-down" : "chevron-right"} size="sm"></wk-icon>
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
      ${host.innerRows && open && grid ? renderNested(host, id, uuid, grid, span) : nothing}
      ${host.innerRows && open && !grid && children?.length
        ? repeat(children, (child) => host.rowUuid(child), (child) => renderGridRow(host, child, columns, span, depth + 1))
        : nothing}
      ${host.innerRows && open && !grid && !children?.length && detail
        ? html`<tr class="inner" data-wk-parent=${uuid}><td colspan=${String(Math.max(span, 1))}>${detail}</td></tr>`
        : nothing}
    `;
  }

export function renderDataGrid(host: GridHost) {
    const { columns, matched, rows, pages, span, pageIds, picked, allPicked, rangeStart, rangeEnd, empty } = host.sheet;
    const order = host.order;
    return html`
      <div class="frame">
        <div class="sheet">
        <table part="table">
          ${host.caption || host.columnManager || host.download || (host.rowDrag && host.sortKey)
            ? html`<caption>
                <div class="bar">
                ${host.caption ? html`<span class="title">${host.caption}</span>` : nothing}
                ${host.rowDrag && host.sortKey
                  ? html`<button type="button" class="sort-note" @click=${() => host.clearSort()}>
                      ${host.text("sortedBy", { name: host.columnByKey(host.sortKey)?.label ?? host.sortKey })}
                    </button>`
                  : nothing}
                ${host.columnManager || host.download
                  ? html`<div class="tools">
          ${host.download
            ? html`<button
                class="download"
                type="button"
                aria-label=${host.text("download")}
                aria-haspopup="menu"
                aria-expanded=${host.downloadOpen ? "true" : "false"}
                @click=${() => {
                  host.downloadOpen = !host.downloadOpen;
                }}
              >
                <wk-icon name="download" size="sm"></wk-icon>
              </button>
              <div class="downloads" popover="auto" role="menu" aria-label=${host.text("download")} @toggle=${host.onDownloadToggle}>
                <button type="button" role="menuitem" @click=${() => host.exportAs("csv")}>CSV</button>
                <button type="button" role="menuitem" @click=${() => host.exportAs("pdf")}>PDF</button>
              </div>`
            : null}
          ${host.columnManager
            ? html`<button
            class="trigger"
            type="button"
            aria-label=${host.text("columns")}
            aria-haspopup="dialog"
            aria-expanded=${host.managerOpen ? "true" : "false"}
            @click=${() => {
              host.managerOpen = !host.managerOpen;
            }}
          >
            <wk-icon name="settings" size="sm"></wk-icon>
          </button>
          <div class="panel" popover="auto" role="dialog" aria-label=${host.text("columns")} @toggle=${host.onToggle}>
            ${order.map((key: string) => {
              const column = host.columnByKey(key);
              if (!column) return null;
              const shown = !host.hiddenKeys.includes(key);
              return html`
                <div
                  class="manager-row"
                  @dragover=${host.onDragOver}
                  @dragleave=${host.onDragLeave}
                  @drop=${(event: DragEvent) => host.onDrop(key, event)}
                >
                  <button
                    type="button"
                    class="handle"
                    draggable="true"
                    aria-label=${host.text("reorderNamed", { name: column.label })}
                    aria-pressed=${host.lifted === `column:${key}` ? "true" : "false"}
                    aria-keyshortcuts="ArrowLeft ArrowRight Enter"
                    @dragstart=${(event: DragEvent) => host.onDragStart(key, event)}
                    @dragend=${host.onDragEnd}
                    @keydown=${(event: KeyboardEvent) => host.onColumnKey(key, event)}
                  >
                    <wk-icon name="menu" size="sm"></wk-icon>
                  </button>
                  <label>
                    <input
                      type="checkbox"
                      .checked=${shown}
                      @change=${() => host.toggleColumn(key)}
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
              ${host.rowDrag ? html`<th class="lead"><span class="sr">${host.text("reorder")}</span></th>` : null}
              ${host.selectable
                ? html`<th class="lead">
                    <input
                      type="checkbox"
                      aria-label=${host.text("selectAllRows")}
                      .checked=${allPicked}
                      .indeterminate=${picked > 0 && !allPicked}
                      ?disabled=${pageIds.length === 0}
                      @change=${(event: Event) => host.togglePage((event.target as HTMLInputElement).checked, pageIds)}
                    />
                  </th>`
                : null}
              ${host.innerRows ? html`<th class="lead"><span class="sr">${host.text("details")}</span></th>` : null}
              ${repeat(columns, (column) => column.key, (column) => {
                const active = host.sortKey === column.key;
                const sorting = host.canSort(column);
                const filtering = host.canFilter(column);
                const sort = !sorting ? "none" : active ? host.sortDirection === "asc" ? "ascending" : "descending" : "none";
                const sortIcon = !active ? "chevron-down" : host.sortDirection === "asc" ? "chevron-up" : "chevron-down";
                const selected = host.filters[column.key] ?? [];
                const filterOpen = host.openFilters.includes(column.key);
                const matches = filtering ? host.matchingChoices(column.key) : [];
                return html`
                  <th scope="col" aria-sort=${sort}>
                    <span class="head">
                      ${sorting
                        ? html`<button class="sort" type="button" @click=${() => host.sort(column.key)}>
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
                              aria-label=${host.text("filterNamed", { name: column.label })}
                              aria-haspopup="dialog"
                              aria-expanded=${filterOpen ? "true" : "false"}
                              aria-pressed=${selected.length > 0 ? "true" : "false"}
                              @click=${() => host.toggleFilter(column.key)}
                            >
                              <wk-icon name="filter" size="sm"></wk-icon>
                            </button>
                            <div
                              class="choices"
                              data-key=${column.key}
                              popover="auto"
                              role="group"
                              aria-label=${host.text("filterNamed", { name: column.label })}
                              @toggle=${() => host.onFilterToggle(column.key)}
                            >
                              <div class="finder">
                                ${selected.map(
                                  (value: string) => html`
                                    <span class="picked">
                                      <span>${value}</span>
                                      <button
                                        type="button"
                                        aria-label=${host.text("removeNamed", { name: value })}
                                        @mousedown=${(event: Event) => event.preventDefault()}
                                        @click=${() => host.pick(column.key, value)}
                                      >
                                        <wk-icon name="close" size="sm"></wk-icon>
                                      </button>
                                    </span>
                                  `,
                                )}
                                <input
                                  type="search"
                                  aria-label=${host.text("searchNamed", { name: column.label })}
                                  placeholder=${host.text("search")}
                                  .value=${host.queries[column.key] ?? ""}
                                  @input=${(event: Event) =>
                                    host.search(column.key, (event.target as HTMLInputElement).value)}
                                  @keydown=${(event: KeyboardEvent) => host.onSearchKey(column.key, event)}
                                />
                              </div>
                              <div class="options">
                                ${matches.length
                                  ? matches.map(
                                      (value: string) => html`
                                        <label>
                                          <input
                                            type="checkbox"
                                            .checked=${selected.includes(value)}
                                            @change=${() => host.pick(column.key, value)}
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
              ? repeat(rows, (row) => host.rowUuid(row), (row) => renderGridRow(host, row, columns, span, 0))
              : html`<tr><td class="empty" colspan=${String(Math.max(span, 1))}>${empty}</td></tr>`}
          </tbody>
          ${host.pagination || host.selectable
            ? html`<tfoot>
                <tr>
                  <td colspan=${String(Math.max(span, 1))}>
                    <div class="pager">
                      <div class="pager-meta">
                        ${host.pagination ? html`<span class="range">${host.text("range", { start: rangeStart, end: rangeEnd, count: matched.length })}</span>` : nothing}
                        ${host.selectable
                          ? html`<span class="picked-count">${host.text("selectedCount", { count: host.selected.length })}</span>
                              <button type="button" class="select-all" @click=${() => host.selectFiltered()}>
                                ${matched.length > 0 && matched.every((row: WkGridRow) => {
                                  const kids = childRows(row);
                                  const ids = [host.rowKey(row), ...(kids ? host.knownIds(kids) : [])];
                                  return ids.every((item) => host.selected.includes(item));
                                })
                                  ? host.text("clearSelection")
                                  : host.text("selectAllRows")}
                              </button>`
                          : nothing}
                      </div>
                      ${host.pagination
                        ? html`<div class="pager-controls">
                            <label class="page-size">
                              ${host.text("rowsPerPage")}
                              <select aria-label=${host.text("rowsPerPage")} @change=${(event: Event) => host.onPageSize(event)}>
                                ${host.sizeChoices().map(
                                  (size: number) => html`<option value=${size} ?selected=${size === host.pageSize}>${size}</option>`,
                                )}
                              </select>
                            </label>
                            <wk-pagination page=${host.page} pages=${pages} @wk-change=${host.onPage}></wk-pagination>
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
