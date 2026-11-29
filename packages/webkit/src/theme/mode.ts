import { themeRoot, type ThemeRoot } from "./root.js";

/** Day / night surface mode (independent of look theme). */
export const WEBKIT_MODES = ["day", "night"] as const;
export type WebkitMode = (typeof WEBKIT_MODES)[number];

const DEFAULT_MODE: WebkitMode = "day";
const MODES = new Set<string>(WEBKIT_MODES);

export function normalizeMode(value: string | null | undefined): WebkitMode {
  if (value && MODES.has(value)) {
    return value as WebkitMode;
  }
  return DEFAULT_MODE;
}

export function applyMode(
  mode: string | null | undefined,
  root: ThemeRoot = document,
): WebkitMode {
  const next = normalizeMode(mode);
  const el = themeRoot(root);
  el.setAttribute("data-mode", next);
  el.style.colorScheme = next === "night" ? "dark" : "light";
  return next;
}

export function getMode(root: ThemeRoot = document): WebkitMode {
  return normalizeMode(themeRoot(root).getAttribute("data-mode"));
}
