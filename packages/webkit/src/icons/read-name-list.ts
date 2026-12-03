import { readFileSync } from "node:fs";

/** Read a string array literal. Brackets inside quotes do not end the array. */
export function readStringList(file: string, marker: string): string[] {
  const text = readFileSync(file, "utf8");
  const start = text.indexOf(marker);
  if (start < 0) throw new Error(`Could not read icon names from ${file}.`);
  const arrayStart = text.indexOf("[", start);
  if (arrayStart < 0) throw new Error(`Could not read icon names from ${file}.`);
  let depth = 1;
  let quote = "";
  let escaped = false;
  let end = arrayStart;
  for (let i = arrayStart + 1; i < text.length; i += 1) {
    const ch = text[i] ?? "";
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === "\"" || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "[") depth += 1;
    else if (ch === "]") {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === arrayStart) throw new Error(`Could not read icon names from ${file}.`);
  const body = text.slice(arrayStart + 1, end);
  return [...body.matchAll(/"([^"]+)"/g)].map((match) => match[1] ?? "");
}
