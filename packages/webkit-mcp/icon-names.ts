import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Read a string array literal from a generated or source file. */
function readStringList(file: string, marker: string): string[] {
  const text = readFileSync(file, "utf8");
  const start = text.indexOf(marker);
  if (start < 0) throw new Error(`Could not read icon names from ${file}.`);
  const arrayStart = text.indexOf("[", start);
  const arrayEnd = text.indexOf("]", arrayStart);
  const body = text.slice(arrayStart + 1, arrayEnd);
  return [...body.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
}

/** Read names from the built icon package. Importing it would define custom elements. */
function packagedIconNames(): readonly string[] {
  const entry = fileURLToPath(import.meta.resolve("@sh-webplatform/icons"));
  const file = path.join(path.dirname(entry), "icons/registry.generated.js");
  return readStringList(file, "export const generatedIconNames = ");
}

/** Kit glyphs. The package wins when it ships the same name. */
function kitIconNames(): readonly string[] {
  const file = fileURLToPath(new URL("../webkit/src/icons/app-icon-names.ts", import.meta.url));
  return readStringList(file, "export const appIconNames = ");
}

const packaged = new Set<string>(packagedIconNames());
const kit = kitIconNames().filter((name) => !packaged.has(name));

/** Same order and precedence as the CLI and `defaultIconLibrary`. */
export const webkitIconNames: readonly string[] = [...packaged, ...kit];

export function iconSource(name: string): "packaged" | "app" | undefined {
  if (packaged.has(name)) return "packaged";
  if (kit.includes(name)) return "app";
  return undefined;
}
