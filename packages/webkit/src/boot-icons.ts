import { generatedIconNames, iconRegistry } from "@sh-webplatform/icons";
import type { IconLibrary } from "./context/icons.js";
import { appIconNames, appIcons } from "./icons/app-icons.js";

/** Sister-package names plus the kit's app glyphs. */
const packaged = new Set<string>(generatedIconNames);

export const webkitIconNames: readonly string[] = [
  ...generatedIconNames,
  ...appIconNames.filter((name) => !packaged.has(name)),
];

/**
 * Default icon library for demo, Storybook, and the sample app.
 * `@sh-webplatform/icons` wins. `appIcons` only supplies names that package does not.
 */
export const defaultIconLibrary: IconLibrary = {
  names: webkitIconNames,
  get(name) {
    const extra = appIcons[name as keyof typeof appIcons];
    return iconRegistry.get(name) ?? extra?.();
  },
};
