export type ThemeRoot = ParentNode & { documentElement?: HTMLElement };

export function themeRoot(root: ThemeRoot = document): HTMLElement {
  if ("documentElement" in root && root.documentElement) return root.documentElement;
  return root as HTMLElement;
}
