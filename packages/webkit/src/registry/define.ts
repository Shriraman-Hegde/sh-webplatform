/**
 * Shared loader for `wk-*` tags.
 * The first registration wins. A second copy of the kit on the same page
 * does not call `customElements.define` again, so it does not throw.
 */
export function defineElement(
  tagName: string,
  ctor: CustomElementConstructor,
): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, ctor);
  }
}

export function isDefined(tagName: string): boolean {
  return Boolean(customElements.get(tagName));
}
