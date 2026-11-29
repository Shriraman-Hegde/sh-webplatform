export function idList(next: readonly string[] | string | null | undefined): string[] {
  if (Array.isArray(next)) return next.map((item) => String(item).trim()).filter(Boolean);
  if (typeof next === "string" && next.trim() !== "") {
    return next.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
}
