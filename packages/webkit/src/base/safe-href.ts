const NAMED_PROTOCOL = /^[a-z][a-z0-9+.-]*:/i;
const ALLOWED_PROTOCOL = /^(https?|mailto|tel):/i;

/** http(s), mailto, tel, a fragment, or a same-document path. Anything else is dropped. */
export function safeHref(raw: string | null | undefined): string | undefined {
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  if (!value || /[\u0000-\u001F\u007F\s]/.test(value)) return undefined;
  if (value.startsWith("//")) return undefined;
  if (
    value.startsWith("#") ||
    value.startsWith("/") ||
    value.startsWith("./") ||
    value.startsWith("../") ||
    value.startsWith("?")
  ) {
    return value;
  }
  if (ALLOWED_PROTOCOL.test(value)) return value;
  if (NAMED_PROTOCOL.test(value)) return undefined;
  return value;
}
