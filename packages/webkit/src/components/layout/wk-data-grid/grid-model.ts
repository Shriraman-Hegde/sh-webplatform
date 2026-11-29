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

export function cellText(row: WkGridRow, key: string): string {
  const value = row[key];
  return typeof value === "string" ? value : "";
}

export function childRows(row: WkGridRow): WkGridRow[] | null {
  return Array.isArray(row.rows) ? row.rows : null;
}

export function childGrid(row: WkGridRow): WkGridSpec | null {
  const grid = row.grid;
  if (!grid || typeof grid !== "object" || Array.isArray(grid)) return null;
  if (!Array.isArray(grid.columns) || !Array.isArray(grid.rows)) return null;
  return grid;
}

export function detailText(row: WkGridRow): string {
  return typeof row.detail === "string" ? row.detail : "";
}

export type SortDirection = "asc" | "desc";

export const legacyFlag = {
  fromAttribute(value: string | null): boolean {
    return value !== null && value !== "false";
  },
  toAttribute(value: boolean): string | null {
    return value ? "" : null;
  },
};

export function sameKeys(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((key, index) => key === right[index]);
}

export function isNumericPair(left: string, right: string): boolean {
  if (left.trim() === "" || right.trim() === "") return false;
  return Number.isFinite(Number(left)) && Number.isFinite(Number(right));
}
