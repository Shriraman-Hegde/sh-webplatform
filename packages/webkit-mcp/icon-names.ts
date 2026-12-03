import path from "node:path";
import { fileURLToPath } from "node:url";
import { appIconNames } from "../webkit/src/icons/app-icon-names.js";
import { readStringList } from "../webkit/src/icons/read-name-list.js";

/** Read names from the built icon package. Importing it would define custom elements. */
function packagedIconNames(): readonly string[] {
  const entry = fileURLToPath(import.meta.resolve("@sh-webplatform/icons"));
  const file = path.join(path.dirname(entry), "icons/registry.generated.js");
  return readStringList(file, "export const generatedIconNames = ");
}

const packaged = new Set<string>(packagedIconNames());
const kit: string[] = appIconNames.filter((name) => !packaged.has(name));

/** Same order and precedence as the CLI and `defaultIconLibrary`. */
export const webkitIconNames: readonly string[] = [...packaged, ...kit];

export function iconSource(name: string): "packaged" | "app" | undefined {
  if (packaged.has(name)) return "packaged";
  if (kit.includes(name)) return "app";
  return undefined;
}
