export const english = {
  actions: "Actions",
  avatar: "Avatar",
  bold: "Bold",
  breadcrumb: "Breadcrumb",
  browse: "Browse",
  bulletedList: "Bulleted list",
  button: "Button",
  chooseFile: "Choose a file",
  chooseMonth: "Choose month",
  chooseYear: "Choose year",
  clearSelection: "Clear selection",
  close: "Close",
  code: "Code",
  color: "Color",
  colorPicker: "{label} picker",
  columns: "Columns",
  commands: "Commands",
  contextMenu: "Context menu",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Copy failed",
  decrease: "Decrease",
  details: "Details",
  digit: "{label} digit {n}",
  dismiss: "Dismiss",
  download: "Download",
  filterNamed: "Filter {name}",
  formatting: "Formatting",
  hideDetails: "Hide details for {name}",
  hidePassword: "Hide password",
  increase: "Increase",
  italic: "Italic",
  link: "Link",
  list: "List",
  loading: "Loading",
  loadingEllipsis: "Loading…",
  menu: "Menu",
  month: "Month",
  more: "{count} more",
  navigation: "Navigation",
  next: "Next",
  nextMonth: "Next month",
  nextSlide: "Next slide",
  nextYear: "Next year",
  nextYears: "Next years",
  noMatch: "No rows match these filters.",
  noRows: "No rows yet.",
  notes: "Notes",
  nothingHere: "Nothing here",
  nothingToShow: "Nothing to show yet.",
  numberedList: "Numbered list",
  openCalendar: "Open calendar",
  openTimePicker: "Open time picker",
  options: "Options",
  page: "Page {n}",
  pagination: "Pagination",
  people: "People",
  previous: "Previous",
  previousMonth: "Previous month",
  previousSlide: "Previous slide",
  previousYear: "Previous year",
  previousYears: "Previous years",
  progress: "Progress",
  range: "{start}–{end} of {count}",
  rating: "Rating",
  remove: "Remove",
  removeNamed: "Remove {name}",
  reorder: "Reorder",
  reorderLocked: "Reorder {name}, unavailable while sorted",
  reorderNamed: "Reorder {name}",
  resizePanes: "Resize panes",
  rowsPerPage: "Rows per page",
  scoreOf: "{score} of {count}",
  search: "Search",
  searchCommands: "Search commands",
  searchNamed: "Search {name}",
  selectAllRows: "Select all rows",
  selectNamed: "Select {name}",
  selectedCount: "{count} selected",
  showDetails: "Show details for {name}",
  showPassword: "Show password",
  skipToContent: "Skip to content",
  slides: "Slides",
  somethingWrong: "Something went wrong.",
  sortedBy: "Sorted by {name}. Clear sort to reorder rows.",
  tags: "Tags",
  tree: "Tree",
  underline: "Underline",
  writeSomething: "Write something…",
  yearRange: "{from} to {to}",
} as const;

export type MessageKey = keyof typeof english;
export type MessageVars = Record<string, string | number>;

const overrides = new Map<string, Partial<Record<MessageKey, string>>>();
const localeListeners = new Set<() => void>();
let localeObserver: MutationObserver | undefined;

export function registerMessages(lang: string, messages: Partial<Record<MessageKey, string>>): void {
  const key = lang.toLowerCase();
  overrides.set(key, { ...overrides.get(key), ...messages });
  document.dispatchEvent(new Event("wk-messages"));
}

export function translate(lang: string, key: MessageKey, vars?: MessageVars): string {
  const normalized = (lang || "en").toLowerCase();
  const base = normalized.split("-")[0] || normalized;
  const template = overrides.get(normalized)?.[key] ?? overrides.get(base)?.[key] ?? english[key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));
}

export function watchDocumentLocale(listener: () => void): () => void {
  localeListeners.add(listener);
  if (!localeObserver && typeof MutationObserver !== "undefined") {
    localeObserver = new MutationObserver(() => {
      localeListeners.forEach((notify) => notify());
    });
    localeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
  }
  return () => {
    localeListeners.delete(listener);
    if (localeListeners.size === 0) {
      localeObserver?.disconnect();
      localeObserver = undefined;
    }
  };
}
