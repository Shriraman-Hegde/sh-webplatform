import { fileURLToPath } from "node:url";
import path from "node:path";
import { appIconNames } from "../../webkit/src/icons/app-icon-names.ts";
import { readStringList } from "../../webkit/src/icons/read-name-list.ts";

/** Read the name list from disk. Importing the icon package loads Lit. */
function packagedIconNames(): readonly string[] {
  const entry = fileURLToPath(import.meta.resolve("@sh-webplatform/icons"));
  const file = path.join(path.dirname(entry), "icons/registry.generated.js");
  return readStringList(file, "export const generatedIconNames = ");
}

const packaged = new Set<string>(packagedIconNames());
const kit: string[] = appIconNames.filter((name) => !packaged.has(name));

/** Sister-package names, then kit-only glyphs. Same order as `webkitIconNames`. */
export const iconNames: readonly string[] = [...packaged, ...kit];

export function iconSource(name: string): "packaged" | "app" | undefined {
  if (packaged.has(name)) return "packaged";
  if (kit.includes(name)) return "app";
  return undefined;
}
