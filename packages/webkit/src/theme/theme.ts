import { themeRoot, type ThemeRoot } from "./root.js";

/** Theme ids are kebab-case look names, not product/industry labels. */
export const WEBKIT_THEMES = ["default", "warm", "slate", "forest"] as const;
export type WebkitTheme = (typeof WEBKIT_THEMES)[number];

const DEFAULT_THEME: WebkitTheme = "default";
const THEMES = new Set<string>(WEBKIT_THEMES);

export function normalizeTheme(value: string | null | undefined): WebkitTheme {
  if (value && THEMES.has(value)) {
    return value as WebkitTheme;
  }
  return DEFAULT_THEME;
}

export function applyTheme(
  theme: string | null | undefined,
  root: ThemeRoot = document,
): WebkitTheme {
  const next = normalizeTheme(theme);
  themeRoot(root).setAttribute("data-theme", next);
  return next;
}

export function getTheme(root: ThemeRoot = document): WebkitTheme {
  return normalizeTheme(themeRoot(root).getAttribute("data-theme"));
}
