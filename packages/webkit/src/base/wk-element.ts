import { ContextConsumer } from "@lit/context";
import { LitElement, type CSSResultGroup } from "lit";
import {
  getIconLibrary,
  iconContext,
  type IconLibrary,
} from "../context/icons.js";
import { cssText } from "../styles/css.js";
import bootstrapCss from "../styles/bootstrap.css";
import { translate, watchDocumentLocale, type MessageKey, type MessageVars } from "./locale.js";

/**
 * Shared base for all wk-* elements (kit “base element” layer).
 * Host owns tokens + context; components inherit font/ink and optional icons.
 * Read `lang` from the element, then from the document. Direction inherits.
 * Shared shadow CSS lives in `src/styles/bootstrap.css`.
 */
export class WkElement extends LitElement {
  static styles: CSSResultGroup = cssText(bootstrapCss);

  #icons = new ContextConsumer(this, {
    context: iconContext,
    subscribe: true,
  });

  #stopLocale?: () => void;

  #onIcons = (): void => {
    this.requestUpdate();
  };

  #onMessages = (): void => {
    this.requestUpdate();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.#stopLocale = watchDocumentLocale(this.#onMessages);
    document.addEventListener("wk-icons", this.#onIcons);
    document.addEventListener("wk-messages", this.#onMessages);
  }

  override disconnectedCallback(): void {
    this.#stopLocale?.();
    this.#stopLocale = undefined;
    document.removeEventListener("wk-icons", this.#onIcons);
    document.removeEventListener("wk-messages", this.#onMessages);
    super.disconnectedCallback();
  }

  /** Built-in words. The element's lang wins, then the document lang, then English. */
  text(key: MessageKey, vars?: MessageVars): string {
    return translate(this.getAttribute("lang") || document.documentElement.lang || "en", key, vars);
  }

  /** Author text when it is set, otherwise the built-in message. */
  fallback(authored: string, key: MessageKey, vars?: MessageVars): string {
    return authored.trim() ? authored : this.text(key, vars);
  }

  /** Prefer Lit context from a host provider; fall back to boot-time default. */
  protected get icons(): IconLibrary {
    return this.#icons.value ?? getIconLibrary();
  }
}
