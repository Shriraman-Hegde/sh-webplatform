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
 * Use native `dir` / `lang` attributes on the host for localization.
 * Shared shadow CSS lives in `src/styles/bootstrap.css`.
 */
export class WkElement extends LitElement {
  static styles: CSSResultGroup = cssText(bootstrapCss);

  #icons = new ContextConsumer(this, {
    context: iconContext,
    subscribe: true,
  });

  #authoredLang = false;
  #authoredDir = false;
  #localeReady = false;
  #applyingLocale = false;
  #stopLocale?: () => void;
  #ownLocale?: MutationObserver;

  #onIcons = (): void => {
    this.requestUpdate();
  };

  #onMessages = (): void => {
    this.requestUpdate();
  };

  #onDocumentLocale = (): void => {
    this.#applyLocale();
    this.requestUpdate();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.#localeReady) {
      this.#authoredLang = this.hasAttribute("lang");
      this.#authoredDir = this.hasAttribute("dir");
      this.#localeReady = true;
    }
    this.#applyLocale();
    this.#ownLocale = new MutationObserver(this.#onOwnLocale);
    this.#ownLocale.observe(this, { attributes: true, attributeFilter: ["lang", "dir"] });
    this.#stopLocale = watchDocumentLocale(this.#onDocumentLocale);
    document.addEventListener("wk-icons", this.#onIcons);
    document.addEventListener("wk-messages", this.#onMessages);
  }

  override disconnectedCallback(): void {
    this.#ownLocale?.disconnect();
    this.#ownLocale = undefined;
    this.#stopLocale?.();
    this.#stopLocale = undefined;
    document.removeEventListener("wk-icons", this.#onIcons);
    document.removeEventListener("wk-messages", this.#onMessages);
    super.disconnectedCallback();
  }

  #onOwnLocale = (): void => {
    if (this.#applyingLocale) return;
    this.#authoredLang = this.hasAttribute("lang");
    this.#authoredDir = this.hasAttribute("dir");
    if (!this.#authoredLang || !this.#authoredDir) this.#applyLocale();
    this.requestUpdate();
  };

  /** Built-in words for this element's language. Author text stays as written. */
  text(key: MessageKey, vars?: MessageVars): string {
    return translate(this.getAttribute("lang") || document.documentElement.lang || "en", key, vars);
  }

  /** Author text when it is set, otherwise the built-in message. */
  fallback(authored: string, key: MessageKey, vars?: MessageVars): string {
    return authored.trim() ? authored : this.text(key, vars);
  }

  #applyLocale(): void {
    this.#applyingLocale = true;
    if (!this.#authoredLang) {
      const lang = document.documentElement.lang;
      if (lang && this.getAttribute("lang") !== lang) this.setAttribute("lang", lang);
    }
    if (!this.#authoredDir) {
      const dir = document.documentElement.dir;
      if ((dir === "ltr" || dir === "rtl" || dir === "auto") && this.getAttribute("dir") !== dir) {
        this.setAttribute("dir", dir);
      }
    }
    queueMicrotask(() => {
      this.#applyingLocale = false;
    });
  }

  /** Prefer Lit context from a host provider; fall back to boot-time default. */
  protected get icons(): IconLibrary {
    return this.#icons.value ?? getIconLibrary();
  }
}
