import { expect, fixture, html } from "@open-wc/testing";
import "../../src/components/layout/wk-data-grid/index.js";
import { tableCsv, tablePdf } from "../../src/components/layout/wk-data-grid/export-table.js";
import type { WkDataGrid } from "../../src/components/layout/wk-data-grid/index.js";

const columns = [
  { key: "name", label: "Name", sortable: true, filterable: true },
  { key: "team", label: "Team", sortable: true, filterable: true },
  { key: "status", label: "Status", sortable: true },
];
const rows = [
  { name: "Ada", team: "Platform", status: "Open" },
  { name: "Grace", team: "Design", status: "Closed" },
];

describe("wk-data-grid", () => {
  async function grid() {
    return fixture<WkDataGrid>(html`
      <wk-data-grid
        sortable
        filterable
        column-manager
        caption="Records"
        .columns=${columns}
        .rows=${rows}
      ></wk-data-grid>
    `);
  }

  it("assigns a stable uuid on every row", async () => {
    const records = [
      { name: "Ada", team: "Platform", status: "Open", rows: [{ name: "API review", team: "Platform", status: "Open" }] },
      { uuid: "row-grace", name: "Grace", team: "Design", status: "Closed" },
      { uuid: "row-grace", name: "Lin", team: "Platform", status: "Open", detail: "Notes" },
    ];
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid inner-rows .columns=${columns} .rows=${records}></wk-data-grid>
    `);
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const marked = () => [...(el.shadowRoot?.querySelectorAll("tbody tr[data-wk-row]") ?? [])].map((row) => row.getAttribute("data-wk-row"));
    const initial = marked();
    expect(initial).to.have.length(3);
    expect(initial[0]).to.match(uuidPattern);
    expect(initial[1]).to.equal("row-grace");
    expect(initial[2]).to.match(uuidPattern);
    expect(new Set(initial).size).to.equal(3);
    expect(records[0]?.uuid).to.equal(undefined);
    expect(records[2]?.uuid).to.equal("row-grace");
    el.requestUpdate();
    await el.updateComplete;
    expect(marked()).to.deep.equal(initial);
    const expanders = () => [...(el.shadowRoot?.querySelectorAll(".expander") ?? [])] as HTMLButtonElement[];
    expanders()[0]?.click();
    expanders()[1]?.click();
    await el.updateComplete;
    const open = marked();
    expect(open[0]).to.equal(initial[0]);
    expect(open[1]).to.match(uuidPattern);
    expect(open[1]).to.not.equal(initial[0]);
    expect(open[3]).to.equal(initial[2]);
    const parents = [...(el.shadowRoot?.querySelectorAll("tr[data-wk-parent]") ?? [])].map((row) => row.getAttribute("data-wk-parent"));
    expect(parents).to.deep.equal([initial[2]]);
  });

  it("renders string columns named rows and grid as cells", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid
        inner-rows
        .columns=${[
          { key: "name", label: "Name" },
          { key: "rows", label: "Rows" },
          { key: "grid", label: "Grid" },
        ]}
        .rows=${[{ name: "Ada", rows: "4", grid: "main" }]}
      ></wk-data-grid>
    `);
    const cells = [...(el.shadowRoot?.querySelectorAll("tbody td") ?? [])].map((cell) => cell.textContent?.trim());
    expect(cells).to.deep.equal(["", "Ada", "4", "main"]);
    expect(el.shadowRoot?.querySelector(".expander")).to.equal(null);
    expect(el.shadowRoot?.querySelector("wk-data-grid")).to.equal(null);
  });

  it("keeps sort, filter, and the column manager available", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid .columns=${columns} .rows=${rows}></wk-data-grid>
    `);
    expect(el.shadowRoot?.querySelector("button.sort")).to.not.equal(null);
    expect(el.shadowRoot?.querySelector("button.filter")).to.not.equal(null);
    expect(el.shadowRoot?.querySelector("button.trigger")).to.not.equal(null);
    expect(el.shadowRoot?.querySelector("button.download")).to.equal(null);
    expect(el.shadowRoot?.querySelector("wk-pagination")).to.equal(null);
    expect(el.shadowRoot?.querySelector("tbody input")).to.equal(null);
    expect(el.shadowRoot?.querySelector("tbody .handle")).to.equal(null);
    expect(el.shadowRoot?.querySelector(".expander")).to.equal(null);
    const plain = await fixture<WkDataGrid>(html`
      <wk-data-grid sortable="false" filterable="false" column-manager="false" .columns=${columns} .rows=${rows}></wk-data-grid>
    `);
    expect(plain.shadowRoot?.querySelector("button.sort")).to.equal(null);
    expect(plain.shadowRoot?.querySelector("button.filter")).to.equal(null);
    expect(plain.shadowRoot?.querySelector("button.trigger")).to.equal(null);
    const plainLabels = [...(plain.shadowRoot?.querySelectorAll(".label") ?? [])].map((item) => item.textContent?.trim());
    expect(plainLabels).to.deep.equal(["Name", "Team", "Status"]);
  });

  it("sorts a column on the second click", async () => {
    const el = await grid();
    let direction = "";
    el.addEventListener("wk-sort", ((event: CustomEvent<{ direction: string }>) => {
      direction = event.detail.direction;
    }) as EventListener);
    const name = [...(el.shadowRoot?.querySelectorAll("thead button") ?? [])].find(
      (button) => button.textContent?.trim() === "Name",
    ) as HTMLButtonElement;
    name.click();
    await el.updateComplete;
    name.click();
    await el.updateComplete;
    expect(direction).to.equal("desc");
    const first = el.shadowRoot?.querySelector("tbody td");
    expect(first?.textContent).to.equal("Grace");
  });

  it("filters rows by the selected values", async () => {
    const el = await grid();
    let filtered = { key: "", value: "", values: [] as string[], filters: {} as Record<string, string> };
    el.addEventListener("wk-filter", ((event: CustomEvent<{ key: string; value: string; values: string[]; filters: Record<string, string> }>) => {
      filtered = event.detail;
    }) as EventListener);
    (el.shadowRoot?.querySelector("button.filter[aria-label='Filter Team']") as HTMLButtonElement).click();
    await el.updateComplete;
    const option = (label: string) =>
      [...(el.shadowRoot?.querySelectorAll(".choices[data-key='team'] label") ?? [])].find((item) =>
        item.textContent?.includes(label),
      );
    (option("Design")?.querySelector("input") as HTMLInputElement).click();
    await el.updateComplete;
    let cells = [...(el.shadowRoot?.querySelectorAll("tbody td") ?? [])].map((cell) => cell.textContent);
    expect(cells).to.deep.equal(["Grace", "Design", "Closed"]);
    expect(filtered).to.deep.include({ key: "team", value: "Design", values: ["Design"] });
    expect(filtered.filters.team).to.equal("Design");
    (option("Platform")?.querySelector("input") as HTMLInputElement).click();
    await el.updateComplete;
    cells = [...(el.shadowRoot?.querySelectorAll("tbody td") ?? [])].map((cell) => cell.textContent);
    expect(cells).to.deep.equal(["Ada", "Platform", "Open", "Grace", "Design", "Closed"]);
    expect(filtered.values).to.deep.equal(["Design", "Platform"]);
    expect(filtered.value).to.equal("Design,Platform");
    expect(filtered.filters.team).to.equal("Design,Platform");
    const search = el.shadowRoot?.querySelector(
      ".choices[data-key='team'] input[type='search']",
    ) as HTMLInputElement;
    search.value = "plat";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    const visible = [...(el.shadowRoot?.querySelectorAll(".choices[data-key='team'] .options label") ?? [])].map(
      (item) => item.textContent?.trim(),
    );
    expect(visible).to.deep.equal(["Platform"]);
    const chips = [...(el.shadowRoot?.querySelectorAll(".choices[data-key='team'] .picked") ?? [])].map(
      (item) => item.querySelector("span")?.textContent,
    );
    expect(chips).to.deep.equal(["Design", "Platform"]);
    (el.shadowRoot?.querySelector("button[aria-label='Remove Design']") as HTMLButtonElement).click();
    await el.updateComplete;
    cells = [...(el.shadowRoot?.querySelectorAll("tbody td") ?? [])].map((cell) => cell.textContent);
    expect(cells).to.deep.equal(["Ada", "Platform", "Open"]);
    expect(filtered.value).to.equal("Platform");
    expect(filtered.filters.team).to.equal("Platform");
    expect(el.shadowRoot?.querySelector("button[aria-label='Remove Design']")).to.equal(null);
  });

  it("reorders a column by dragging its handle", async () => {
    const el = await grid();
    let columns: string[] = [];
    el.addEventListener("wk-columns", ((event: CustomEvent<{ columns: string[] }>) => {
      columns = event.detail.columns;
    }) as EventListener);
    const row = (label: string) =>
      [...(el.shadowRoot?.querySelectorAll(".manager-row") ?? [])].find((item) =>
        item.textContent?.includes(label),
      );
    const team = row("Team");
    const name = row("Name");
    team?.querySelector(".handle")?.dispatchEvent(new DragEvent("dragstart", { bubbles: true }));
    const preview = document.querySelector("[data-wk-drag]");
    expect(preview?.textContent).to.include("Team");
    expect(team?.getAttribute("data-dragging")).to.equal("true");
    name?.dispatchEvent(new DragEvent("drop", { bubbles: true }));
    expect(document.querySelector("[data-wk-drag]")).to.equal(null);
    await el.updateComplete;
    const headers = [...(el.shadowRoot?.querySelectorAll("thead tr:first-child th") ?? [])].map(
      (cell) => cell.querySelector(".sort span, .label")?.textContent?.trim(),
    );
    expect(headers).to.deep.equal(["Team", "Name", "Status"]);
    expect(columns).to.deep.equal(["team", "name", "status"]);
  });

  it("hides a column from the manager", async () => {
    const el = await grid();
    const status = [...(el.shadowRoot?.querySelectorAll(".manager-row") ?? [])].find((row) =>
      row.textContent?.includes("Status"),
    );
    (status?.querySelector("input") as HTMLInputElement).click();
    await el.updateComplete;
    const headers = [...(el.shadowRoot?.querySelectorAll("thead tr:first-child th") ?? [])].map(
      (cell) => cell.querySelector(".sort span, .label")?.textContent?.trim(),
    );
    expect(headers).to.deep.equal(["Name", "Team"]);
  });

  it("downloads the visible rows as csv and pdf", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid
        caption="Records"
        filterable
        column-manager
        download
        .columns=${columns}
        .rows=${rows}
      ></wk-data-grid>
    `);
    (el.shadowRoot?.querySelector("button.filter[aria-label='Filter Team']") as HTMLButtonElement).click();
    await el.updateComplete;
    const design = [...(el.shadowRoot?.querySelectorAll(".choices[data-key='team'] label") ?? [])].find((item) =>
      item.textContent?.includes("Design"),
    );
    (design?.querySelector("input") as HTMLInputElement).click();
    await el.updateComplete;
    const status = [...(el.shadowRoot?.querySelectorAll(".manager-row") ?? [])].find((row) =>
      row.textContent?.includes("Status"),
    );
    (status?.querySelector("input") as HTMLInputElement).click();
    await el.updateComplete;

    const blobs: Blob[] = [];
    const names: string[] = [];
    const createUrl = URL.createObjectURL;
    const clickLink = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = ((value: Blob | MediaSource) => {
      if (value instanceof Blob) blobs.push(value);
      return createUrl.call(URL, value);
    }) as typeof URL.createObjectURL;
    HTMLAnchorElement.prototype.click = function click() {
      names.push(this.download);
      return clickLink.call(this);
    };
    try {
      (el.shadowRoot?.querySelector("button.download") as HTMLButtonElement).click();
      await el.updateComplete;
      (el.shadowRoot?.querySelector(".downloads button") as HTMLButtonElement).click();
      await el.updateComplete;
      const csv = (await blobs[0]?.text())?.replace(/^\uFEFF/, "");
      expect(names[0]).to.equal("records.csv");
      expect(csv).to.equal("Name,Team\r\nGrace,Design");

      (el.shadowRoot?.querySelector("button.download") as HTMLButtonElement).click();
      await el.updateComplete;
      (el.shadowRoot?.querySelectorAll(".downloads button")[1] as HTMLButtonElement).click();
      await el.updateComplete;
      const pdf = new TextDecoder().decode(await blobs[1]?.arrayBuffer());
      expect(names[1]).to.equal("records.pdf");
      expect(pdf.startsWith("%PDF-1.4")).to.equal(true);
      expect(pdf).to.include("(Records)");
      expect(pdf).to.include("(Name)");
      expect(pdf).to.include("(Grace)");
      expect(pdf).to.include("(Design)");
      expect(pdf).to.not.include("(Ada)");
      expect(pdf).to.not.include("(Status)");
    } finally {
      URL.createObjectURL = createUrl;
      HTMLAnchorElement.prototype.click = clickLink;
    }
  });

  it("pages the filtered rows", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid pagination page-size="1" .columns=${columns} .rows=${rows}></wk-data-grid>
    `);
    let page = 0;
    el.addEventListener("wk-page", ((event: CustomEvent<{ page: number }>) => {
      page = event.detail.page;
    }) as EventListener);
    expect(el.shadowRoot?.querySelector("tbody td")?.textContent).to.equal("Ada");
    expect(el.shadowRoot?.querySelector(".range")?.textContent).to.equal("1–1 of 2");
    const pager = el.shadowRoot?.querySelector("wk-pagination");
    const next = [...(pager?.shadowRoot?.querySelectorAll("button") ?? [])].find(
      (button) => button.textContent?.trim() === "Next",
    ) as HTMLButtonElement;
    next.click();
    await el.updateComplete;
    expect(page).to.equal(2);
    expect(el.shadowRoot?.querySelector("tbody td")?.textContent).to.equal("Grace");
  });

  it("selects rows on the current page", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid selectable .columns=${columns} .rows=${rows.map((row, index) => ({ ...row, id: index === 0 ? "ada" : "grace" }))}></wk-data-grid>
    `);
    let ids: string[] = [];
    el.addEventListener("wk-select", ((event: CustomEvent<{ ids: string[] }>) => {
      ids = event.detail.ids;
    }) as EventListener);
    (el.shadowRoot?.querySelector("input[aria-label='Select Ada']") as HTMLInputElement).click();
    await el.updateComplete;
    expect(ids).to.deep.equal(["ada"]);
    (el.shadowRoot?.querySelector("input[aria-label='Select all rows']") as HTMLInputElement).click();
    await el.updateComplete;
    expect(ids).to.deep.equal(["ada", "grace"]);
  });

  it("expands inner rows under the same headers", async () => {
    const nested = [
      {
        id: "ada",
        name: "Ada",
        team: "Platform",
        status: "Open",
        rows: [
          { id: "task", name: "API review", team: "Platform", status: "Open" },
          { id: "notes", name: "Release notes", team: "Platform", status: "Closed" },
        ],
      },
      { id: "grace", name: "Grace", team: "Design", status: "Closed" },
    ];
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid inner-rows .columns=${columns} .rows=${nested}></wk-data-grid>
    `);
    let opened = false;
    el.addEventListener("wk-expand", ((event: CustomEvent<{ open: boolean }>) => {
      opened = event.detail.open;
    }) as EventListener);
    (el.shadowRoot?.querySelector(".expander") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(opened).to.equal(true);
    const body = [...(el.shadowRoot?.querySelectorAll("tbody tr") ?? [])].map((row) =>
      row.querySelector(".tree")?.textContent?.trim(),
    );
    expect(body).to.deep.equal(["Ada", "API review", "Release notes", "Grace"]);
    expect(el.shadowRoot?.querySelector("wk-data-grid")).to.equal(null);
  });

  it("expands a row into its own data grid", async () => {
    const nested = [
      {
        id: "ada",
        name: "Ada",
        team: "Platform",
        status: "Open",
        grid: {
          caption: "Tasks",
          sortable: true,
          filterable: true,
          columnManager: true,
          download: true,
          pagination: true,
          pageSize: 1,
          selectable: true,
          innerRows: true,
          rowDrag: true,
          columns: [{ key: "task", label: "Task", sortable: true, filterable: true }],
          rows: [
            { id: "t1", task: "API review", rows: [{ id: "t1a", task: "Draft" }] },
            { id: "t2", task: "Release notes" },
          ],
        },
      },
    ];
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid inner-rows .columns=${columns} .rows=${nested}></wk-data-grid>
    `);
    let outerSorts = 0;
    let innerDetail: { id?: string; event?: string } = {};
    el.addEventListener("wk-sort", () => {
      outerSorts += 1;
    });
    el.addEventListener("wk-inner", ((event: CustomEvent<{ id: string; event: string }>) => {
      innerDetail = event.detail;
    }) as EventListener);
    (el.shadowRoot?.querySelector(".expander") as HTMLButtonElement).click();
    await el.updateComplete;
    const inner = el.shadowRoot?.querySelector("wk-data-grid") as WkDataGrid;
    expect(inner.getAttribute("sortable")).to.equal("");
    expect(inner.getAttribute("filterable")).to.equal("");
    expect(inner.getAttribute("column-manager")).to.equal("");
    expect(inner.getAttribute("download")).to.equal("");
    expect(inner.getAttribute("pagination")).to.equal("");
    expect(inner.getAttribute("selectable")).to.equal("");
    expect(inner.getAttribute("inner-rows")).to.equal("");
    expect(inner.getAttribute("row-drag")).to.equal("");
    const task = [...(inner.shadowRoot?.querySelectorAll("thead button") ?? [])].find(
      (button) => button.textContent?.trim() === "Task",
    ) as HTMLButtonElement;
    task.click();
    task.click();
    await inner.updateComplete;
    expect(outerSorts).to.equal(0);
    expect(innerDetail).to.deep.include({ id: "ada", event: "wk-sort" });
    expect(inner.shadowRoot?.querySelector("tbody .tree")?.textContent).to.equal("Release notes");
    const next = [...(inner.shadowRoot?.querySelector("wk-pagination")?.shadowRoot?.querySelectorAll("button") ?? [])].find(
      (button) => button.textContent?.trim() === "Next",
    ) as HTMLButtonElement;
    next.click();
    await inner.updateComplete;
    expect(inner.shadowRoot?.querySelector(".range")?.textContent).to.equal("2–2 of 2");
    expect(inner.shadowRoot?.querySelector("tbody .tree")?.textContent).to.equal("API review");
  });

  it("reorders rows by dragging the handle", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid row-drag .columns=${columns} .rows=${rows.map((row, index) => ({ ...row, id: index === 0 ? "ada" : "grace" }))}></wk-data-grid>
    `);
    let names: string[] = [];
    el.addEventListener("wk-rows", ((event: CustomEvent<{ rows: Array<{ name?: string }> }>) => {
      names = event.detail.rows.map((row) => row.name ?? "");
    }) as EventListener);
    const row = (label: string) =>
      [...(el.shadowRoot?.querySelectorAll("tbody tr") ?? [])].find((item) => item.textContent?.includes(label));
    row("Grace")?.querySelector(".handle")?.dispatchEvent(new DragEvent("dragstart", { bubbles: true }));
    expect(document.querySelector("[data-wk-drag]")?.textContent).to.include("Grace");
    expect(row("Grace")?.getAttribute("data-dragging")).to.equal("true");
    row("Ada")?.dispatchEvent(new DragEvent("drop", { bubbles: true }));
    expect(document.querySelector("[data-wk-drag]")).to.equal(null);
    await el.updateComplete;
    const cells = [...(el.shadowRoot?.querySelectorAll("tbody td") ?? [])].map((cell) => cell.textContent);
    expect(cells[1]).to.equal("Grace");
    expect(names).to.deep.equal(["Grace", "Ada"]);
  });

  it("accepts page, selected, and open ids from the host", async () => {
    const nested = [
      {
        id: "ada",
        name: "Ada",
        team: "Platform",
        status: "Open",
        rows: [{ id: "task", name: "API review", team: "Platform", status: "Open" }],
      },
      { id: "grace", name: "Grace", team: "Design", status: "Closed" },
    ];
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid pagination selectable inner-rows page-size="1" .columns=${columns} .rows=${nested}></wk-data-grid>
    `);
    let pages = 0;
    let selects = 0;
    let expands = 0;
    el.addEventListener("wk-page", () => {
      pages += 1;
    });
    el.addEventListener("wk-select", () => {
      selects += 1;
    });
    el.addEventListener("wk-expand", () => {
      expands += 1;
    });
    el.page = 2;
    el.selected = ["ada"];
    el.openIds = ["ada"];
    await el.updateComplete;
    expect(pages).to.equal(0);
    expect(selects).to.equal(0);
    expect(expands).to.equal(0);
    expect(el.shadowRoot?.querySelector("tbody td.tree")?.textContent).to.equal("Grace");
    expect(el.shadowRoot?.querySelector("input[aria-label='Select Ada']")).to.equal(null);
    el.page = 1;
    await el.updateComplete;
    expect(pages).to.equal(0);
    expect((el.shadowRoot?.querySelector("input[aria-label='Select Ada']") as HTMLInputElement).checked).to.equal(true);
    const body = [...(el.shadowRoot?.querySelectorAll("tbody .tree") ?? [])].map((cell) => cell.textContent?.trim());
    expect(body).to.deep.equal(["Ada", "API review"]);
  });

  it("reorders a column from the keyboard", async () => {
    const el = await grid();
    let order: string[] = [];
    el.addEventListener("wk-columns", ((event: CustomEvent<{ columns: string[] }>) => {
      order = event.detail.columns;
    }) as EventListener);
    const press = (key: string) => {
      const handle = [...(el.shadowRoot?.querySelectorAll(".manager-row") ?? [])]
        .find((row) => row.textContent?.includes("Team"))
        ?.querySelector(".handle") as HTMLButtonElement;
      handle.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    };
    press("Enter");
    await el.updateComplete;
    press("ArrowLeft");
    await el.updateComplete;
    const headers = [...(el.shadowRoot?.querySelectorAll("thead tr:first-child th") ?? [])].map(
      (cell) => cell.querySelector(".sort span, .label")?.textContent?.trim(),
    );
    expect(headers).to.deep.equal(["Team", "Name", "Status"]);
    expect(order).to.deep.equal(["team", "name", "status"]);
  });

  it("reorders a row from the keyboard", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid row-drag .columns=${columns} .rows=${rows.map((row, index) => ({ ...row, id: index === 0 ? "ada" : "grace" }))}></wk-data-grid>
    `);
    let names: string[] = [];
    el.addEventListener("wk-rows", ((event: CustomEvent<{ rows: Array<{ name?: string }> }>) => {
      names = event.detail.rows.map((row) => row.name ?? "");
    }) as EventListener);
    const press = (key: string) => {
      const grace = [...(el.shadowRoot?.querySelectorAll("tbody tr") ?? [])].find((item) => item.textContent?.includes("Grace"));
      (grace?.querySelector(".handle") as HTMLButtonElement).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    };
    press("Enter");
    await el.updateComplete;
    press("ArrowUp");
    await el.updateComplete;
    const cells = [...(el.shadowRoot?.querySelectorAll("tbody td") ?? [])].map((cell) => cell.textContent?.trim());
    expect(cells[1]).to.equal("Grace");
    expect(names).to.deep.equal(["Grace", "Ada"]);
  });

  it("includes same-header child rows in the download", async () => {
    const nested = [
      {
        id: "ada",
        name: "Ada",
        team: "Platform",
        status: "Open",
        rows: [{ id: "task", name: "API review", team: "Platform", status: "Open" }],
      },
      {
        id: "lin",
        name: "Lin",
        team: "Platform",
        status: "Open",
        grid: {
          columns: [{ key: "task", label: "Task" }],
          rows: [{ id: "secret", task: "Secret task" }],
        },
      },
    ];
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid caption="Records" download .columns=${columns} .rows=${nested}></wk-data-grid>
    `);
    const blobs: Blob[] = [];
    const createUrl = URL.createObjectURL;
    const clickLink = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = ((value: Blob | MediaSource) => {
      if (value instanceof Blob) blobs.push(value);
      return createUrl.call(URL, value);
    }) as typeof URL.createObjectURL;
    HTMLAnchorElement.prototype.click = function click() {
      return clickLink.call(this);
    };
    try {
      (el.shadowRoot?.querySelector("button.download") as HTMLButtonElement).click();
      await el.updateComplete;
      (el.shadowRoot?.querySelector(".downloads button") as HTMLButtonElement).click();
      await el.updateComplete;
      const csv = (await blobs[0]?.text())?.replace(/^\uFEFF/, "");
      expect(csv).to.equal("Parent,Name,Team,Status\r\n,Ada,Platform,Open\r\nAda,  API review,Platform,Open\r\n,Lin,Platform,Open");
      (el.shadowRoot?.querySelector("button.download") as HTMLButtonElement).click();
      await el.updateComplete;
      (el.shadowRoot?.querySelectorAll(".downloads button")[1] as HTMLButtonElement).click();
      await el.updateComplete;
      const pdf = new TextDecoder().decode(await blobs[1]?.arrayBuffer());
      expect(pdf).to.include("(Parent)");
      expect(pdf).to.include("API review");
      expect(pdf).to.not.include("(Secret task)");
    } finally {
      URL.createObjectURL = createUrl;
      HTMLAnchorElement.prototype.click = clickLink;
    }
  });

  it("selects filtered rows from the footer", async () => {
    const nested = [
      {
        id: "ada",
        name: "Ada",
        team: "Platform",
        status: "Open",
        rows: [{ id: "task", name: "API review", team: "Platform", status: "Open" }],
      },
      { id: "grace", name: "Grace", team: "Design", status: "Closed" },
    ];
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid pagination selectable page-size="1" .columns=${columns} .rows=${nested}></wk-data-grid>
    `);
    let ids: string[] = [];
    el.addEventListener("wk-select", ((event: CustomEvent<{ ids: string[] }>) => {
      ids = event.detail.ids;
    }) as EventListener);
    (el.shadowRoot?.querySelector("button.select-all") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(ids).to.deep.equal(["ada", "task", "grace"]);
    expect(el.shadowRoot?.querySelector(".picked-count")?.textContent).to.equal("3 selected");
    expect(el.shadowRoot?.querySelector("button.select-all")?.textContent?.trim()).to.equal("Clear selection");
    (el.shadowRoot?.querySelector("button.select-all") as HTMLButtonElement).click();
    await el.updateComplete;
    expect(ids).to.deep.equal([]);
    expect(el.shadowRoot?.querySelector(".picked-count")?.textContent).to.equal("0 selected");
  });

  it("changes rows per page from the footer", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid pagination page-size="1" .columns=${columns} .rows=${rows}></wk-data-grid>
    `);
    let detail = { page: 0, pages: 0, pageSize: 0 };
    el.addEventListener("wk-page", ((event: CustomEvent<{ page: number; pages: number; pageSize: number }>) => {
      detail = event.detail;
    }) as EventListener);
    const select = el.shadowRoot?.querySelector("select") as HTMLSelectElement;
    select.value = "10";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;
    expect(detail).to.deep.equal({ page: 1, pages: 1, pageSize: 10 });
    expect(el.pageSize).to.equal(10);
    expect(select.value).to.equal("10");
    expect(el.shadowRoot?.querySelector(".range")?.textContent).to.equal("1–2 of 2");
  });

  it("disables row handles while a sort is active", async () => {
    const el = await fixture<WkDataGrid>(html`
      <wk-data-grid sortable row-drag caption="Records" .columns=${columns} .rows=${rows}></wk-data-grid>
    `);
    const name = [...(el.shadowRoot?.querySelectorAll("thead button") ?? [])].find(
      (button) => button.textContent?.trim() === "Name",
    ) as HTMLButtonElement;
    name.click();
    await el.updateComplete;
    const handle = el.shadowRoot?.querySelector("tbody .handle") as HTMLButtonElement;
    expect(handle.disabled).to.equal(true);
    (el.shadowRoot?.querySelector(".sort-note") as HTMLButtonElement).click();
    await el.updateComplete;
    expect((el.shadowRoot?.querySelector("tbody .handle") as HTMLButtonElement).disabled).to.equal(false);
    expect(el.sortKey).to.equal("");
  });

  it("prefixes spreadsheet formulas in csv and writes accents as WinAnsi bytes", () => {
    const csv = tableCsv(
      [{ key: "name", label: "Name" }],
      [{ name: "=1+1" }, { name: "Café" }],
    ).replace(/^\uFEFF/, "");
    expect(csv).to.equal("Name\r\n'=1+1\r\nCafé");
    const pdf = new TextDecoder().decode(tablePdf("Records", [{ key: "name", label: "Name" }], [{ name: "Café" }]));
    expect(pdf).to.include("/WinAnsiEncoding");
    expect(pdf).to.include("\\351");
    expect(pdf).to.not.include("Ã©");
  });
});
