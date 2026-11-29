import type { Meta, StoryObj } from "@storybook/web-components";
import { html } from "lit";
import "../../src/components/layout/wk-data-grid/index.js";
import { attr, componentDocs } from "../_helpers.js";

const columns = [
  { key: "name", label: "Name", sortable: true, filterable: true },
  { key: "team", label: "Team", sortable: true, filterable: true },
  { key: "status", label: "Status", sortable: true, filterable: true },
];

const rows = [
  { id: "ada", name: "Ada", team: "Platform", status: "Open" },
  { id: "grace", name: "Grace", team: "Design", status: "Closed" },
  { id: "lin", name: "Lin", team: "Platform", status: "Open" },
  { id: "kai", name: "Kai", team: "Research", status: "Open" },
  { id: "noor", name: "Noor", team: "Design", status: "Open" },
  { id: "owen", name: "Owen", team: "Support", status: "Closed" },
  { id: "mina", name: "Mina", team: "Research", status: "Closed" },
];

const sameHeaderRows = [
  {
    id: "ada",
    name: "Ada",
    team: "Platform",
    status: "Open",
    rows: [
      { id: "ada-1", name: "API review", team: "Platform", status: "Open" },
      { id: "ada-2", name: "Release notes", team: "Platform", status: "Closed" },
    ],
  },
  {
    id: "grace",
    name: "Grace",
    team: "Design",
    status: "Closed",
    rows: [{ id: "grace-1", name: "Grid layout", team: "Design", status: "Open" }],
  },
  { id: "lin", name: "Lin", team: "Platform", status: "Open" },
];

const nestedGridRows = [
  {
    id: "ada",
    name: "Ada",
    team: "Platform",
    status: "Open",
    grid: {
      caption: "Ada's tasks",
      sortable: true,
      filterable: true,
      columnManager: true,
      download: true,
      pagination: true,
      pageSize: 2,
      selectable: true,
      innerRows: true,
      rowDrag: true,
      columns: [
        { key: "task", label: "Task", sortable: true, filterable: true },
        { key: "owner", label: "Owner", sortable: true, filterable: true },
        { key: "state", label: "State", sortable: true, filterable: true },
      ],
      rows: [
        {
          id: "t1",
          task: "API review",
          owner: "Ada",
          state: "Open",
          rows: [{ id: "t1a", task: "Draft notes", owner: "Lin", state: "Open" }],
        },
        { id: "t2", task: "Release notes", owner: "Lin", state: "Closed" },
        { id: "t3", task: "On-call rota", owner: "Kai", state: "Open" },
        { id: "t4", task: "Migrate logs", owner: "Mina", state: "Open" },
      ],
    },
  },
  { id: "grace", name: "Grace", team: "Design", status: "Closed" },
];

const meta: Meta = {
  title: "Layout/Data Grid",
  component: "wk-data-grid",
  tags: ["autodocs"],
  parameters: componentDocs(
    "Sorting, filtering, and the column manager stay on unless set to false. Download, pagination, selection, inner rows, and row drag stay off until set. Each story shows one option.",
  ),
  args: {
    caption: "Records",
    sortable: false,
    filterable: false,
    columnManager: false,
    download: false,
    pagination: false,
    pageSize: 10,
    page: 1,
    selectable: false,
    innerRows: false,
    rowDrag: false,
  },
  argTypes: {
    caption: attr("Table caption"),
    sortable: attr("On unless set to false. A column also needs sortable. Emits wk-sort { key, direction }.", {
      control: "boolean",
      type: "boolean",
      defaultValue: "true",
    }),
    filterable: attr("On unless set to false. A column also needs filterable. Emits wk-filter { key, value, values, filters }. value is the selected values joined by commas.", {
      control: "boolean",
      type: "boolean",
      defaultValue: "true",
    }),
    columnManager: attr("On unless set to false. Drag a handle, or press Enter then ArrowLeft or ArrowRight. Attribute column-manager.", {
      control: "boolean",
      type: "boolean",
      defaultValue: "true",
    }),
    download: attr("Show the download menu. CSV and PDF save the filtered rows, including same-header child rows.", {
      control: "boolean",
      type: "boolean",
      defaultValue: "false",
    }),
    pagination: attr("Page the filtered rows. The footer sets rows per page. Emits wk-page { page, pages, pageSize }.", {
      control: "boolean",
      type: "boolean",
      defaultValue: "false",
    }),
    pageSize: attr("Rows per page when pagination is set. Attribute page-size.", {
      control: "number",
      type: "number",
      defaultValue: "10",
    }),
    page: attr("Current page, starting at 1.", {
      control: "number",
      type: "number",
      defaultValue: "1",
    }),
    selectable: attr("Checkbox on each row. The footer selects every filtered row. Emits wk-select { ids }.", {
      control: "boolean",
      type: "boolean",
      defaultValue: "false",
    }),
    selected: attr("Property: string[] of selected row ids.", { control: false }),
    innerRows: attr("Expand a row. rows uses the outer headers. grid is a nested data grid. Attribute inner-rows.", {
      control: "boolean",
      type: "boolean",
      defaultValue: "false",
    }),
    openIds: attr("Property: string[] of expanded row ids.", { control: false }),
    rowDrag: attr("Reorder rows by drag or by Enter then ArrowUp or ArrowDown. Disabled while a sort is active. Attribute row-drag. Emits wk-rows { rows }.", {
      control: "boolean",
      type: "boolean",
      defaultValue: "false",
    }),
    columns: attr("Property: { key, label, sortable?, filterable?, hidden? }[]", { control: false }),
    rows: attr("Property: { id?, uuid?, detail?, rows?, grid?, [column]: string }[]. A missing uuid is set on the row as data-wk-row.", { control: false }),
  },
  render: (args) => html`<wk-data-grid
    caption=${args.caption}
    .sortable=${args.sortable}
    .filterable=${args.filterable}
    .columnManager=${args.columnManager}
    ?download=${args.download}
    ?pagination=${args.pagination}
    page-size=${args.pageSize}
    page=${args.page}
    ?selectable=${args.selectable}
    ?inner-rows=${args.innerRows}
    ?row-drag=${args.rowDrag}
    .columns=${columns}
    .rows=${args.rows ?? rows}
  ></wk-data-grid>`,
};

export default meta;
type Story = StoryObj;

const story = (description: string): Story["parameters"] => ({
  docs: { description: { story: description } },
});

export const Overview: Story = {
  parameters: story("Columns and rows only. Sorting, filtering, and the other options stay hidden."),
};

export const Sorting: Story = {
  args: { sortable: true },
  parameters: story("sortable shows the sort icon on columns that also set sortable. Clicking it emits wk-sort with { key, direction }."),
};

export const Filtering: Story = {
  args: { filterable: true },
  parameters: story("filterable opens a multi-select on columns that also set filterable. Search narrows the values, selected values stay as removable chips, and the field emits wk-filter with { key, value, values, filters }. value is the selected values joined by commas."),
};

export const ColumnManager: Story = {
  name: "Column manager",
  args: { columnManager: true },
  parameters: story("column-manager lists every column. Uncheck one to hide it. Drag its handle, or press Enter then ArrowLeft or ArrowRight, to reorder. The manager emits wk-columns with { columns, hidden }."),
};

export const Download: Story = {
  args: { download: true },
  parameters: story("download saves the filtered rows and visible columns. CSV and PDF include every matching row, including rows on other pages and same-header child rows. A Parent column appears when any exported row has children. An inner grid keeps its own download."),
};

export const Pagination: Story = {
  args: { pagination: true, pageSize: 3 },
  parameters: story("pagination splits the filtered rows. page starts at 1 and page-size defaults to 10. The footer changes rows per page. Changing the page emits wk-page with { page, pages, pageSize }."),
};

export const SelectRows: Story = {
  name: "Select rows",
  args: { selectable: true },
  parameters: story("selectable adds a checkbox on each row. The header checkbox selects the current page. The footer shows how many rows are selected and selects every filtered row, including other pages and same-header child rows. It emits wk-select with { ids }."),
};

export const InnerRows: Story = {
  name: "Inner rows",
  args: { innerRows: true, rows: sameHeaderRows },
  parameters: story("inner-rows with rows lines the inner records up under the same headers. The chevron emits wk-expand with { id, open }."),
};

export const InnerGrid: Story = {
  name: "Inner grid",
  args: { innerRows: true, rows: nestedGridRows },
  parameters: story("inner-rows with grid opens a data grid for that row. The inner grid has its own columns and the same optional features. Its events reach the outer grid as wk-inner with { id, event, detail }."),
};

export const DragRows: Story = {
  name: "Drag rows",
  args: { rowDrag: true },
  parameters: story("row-drag shows a handle on each row. Drag it, or press Enter then ArrowUp or ArrowDown. An active sort disables the handles until Clear sort is used. Reordering emits wk-rows with { rows }."),
};
