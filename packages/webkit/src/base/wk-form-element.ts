import type { ReactiveController } from "lit";
import { WkElement } from "./wk-element.js";

export type FormValue = string | File | FormData | null;

function enabledControl(nodes: NodeListOf<Element>): HTMLElement | undefined {
  for (const node of nodes) {
    if (node instanceof HTMLInputElement && node.type === "hidden") continue;
    if (
      (node instanceof HTMLInputElement ||
        node instanceof HTMLTextAreaElement ||
        node instanceof HTMLSelectElement ||
        node instanceof HTMLButtonElement) &&
      !node.disabled
    ) {
      return node;
    }
  }
  return undefined;
}

function cloneState(value: unknown): unknown {
  if (typeof File !== "undefined" && value instanceof File) return value;
  if (typeof Blob !== "undefined" && value instanceof Blob) return value;
  if (Array.isArray(value)) return value.map((item) => cloneState(item));
  if (value && typeof value === "object") return { ...(value as object) };
  return value;
}

export function listedFormValue(name: string, values: readonly string[]): FormData | null {
  if (!name || !values.length) return null;
  const data = new FormData();
  for (const value of values) data.append(name, value);
  return data;
}

class FormSync implements ReactiveController {
  constructor(private readonly host: WkFormElement) {
    host.addController(this);
  }

  hostUpdated(): void {
    this.host.syncForm();
  }
}

/**
 * Form-associated base. A native form reads the name attribute and `formValue()`,
 * resets through `formResetKeys()`, and sees `error` / `required` as validity.
 * An empty name is omitted. List and file values are omitted too, rather than
 * posted under a stand-in key.
 */
export class WkFormElement extends WkElement {
  static formAssociated = true;

  readonly internals: ElementInternals;

  #defaults = new Map<string, unknown>();
  #captured = false;
  #userDisabled: boolean | null = null;

  constructor() {
    super();
    this.internals = this.attachInternals();
    new FormSync(this);
  }

  get required(): boolean {
    return this.hasAttribute("required");
  }

  set required(value: boolean) {
    this.toggleAttribute("required", Boolean(value));
    this.requestUpdate();
  }

  protected formResetKeys(): readonly string[] {
    return ["value"];
  }

  protected formValue(): FormValue {
    const host = this as unknown as { checked?: boolean; value?: unknown; name?: string };
    if (typeof host.checked === "boolean") return host.checked ? String(host.value ?? "on") : null;
    if (typeof host.value === "number") return Number.isFinite(host.value) ? String(host.value) : "";
    if (typeof host.value === "string") return host.value;
    if (Array.isArray(host.value) && host.value.every((item) => typeof item === "string")) {
      return listedFormValue(host.name ?? "", host.value);
    }
    return null;
  }

  protected formReportsMissing(): boolean {
    return true;
  }

  protected formAnchor(): HTMLElement | undefined {
    const root = this.shadowRoot;
    if (!root) return undefined;
    const field = enabledControl(root.querySelectorAll("input, textarea, select"));
    if (field) return field;
    const trigger = root.querySelector("button[part~='trigger'], button[part~='control']");
    if (trigger instanceof HTMLButtonElement && !trigger.disabled) return trigger;
    return enabledControl(root.querySelectorAll("button"));
  }

  syncForm(): void {
    if (!this.#captured) {
      const host = this as unknown as Record<string, unknown>;
      for (const key of this.formResetKeys()) {
        if (key in host) this.#defaults.set(key, cloneState(host[key]));
      }
      this.#captured = true;
    }
    const value = this.formValue();
    this.internals.setFormValue(value);
    const host = this as unknown as { error?: boolean; message?: string; disabled?: boolean };
    const anchor = host.disabled ? undefined : this.formAnchor();
    if (host.error) {
      this.applyValidity({ customError: true }, host.message || "Invalid", anchor);
      return;
    }
    const empty = value == null || value === "" || (value instanceof FormData && [...value.values()].length === 0);
    if (this.required && this.formReportsMissing() && empty) {
      this.applyValidity({ valueMissing: true }, host.message || "Please fill out this field.", anchor);
      return;
    }
    this.applyValidity({});
  }

  private applyValidity(flags: ValidityStateFlags, message = "", anchor?: HTMLElement): void {
    const invalid = Object.values(flags).some(Boolean);
    try {
      if (invalid) this.internals.setValidity(flags, message, anchor);
      else this.internals.setValidity({});
    } catch {
      this.internals.setValidity(invalid ? flags : {}, invalid ? message : "");
    }
  }

  formDisabledCallback(disabled: boolean): void {
    const host = this as unknown as { disabled?: boolean };
    if (typeof host.disabled !== "boolean") return;
    if (disabled) {
      if (this.#userDisabled === null) this.#userDisabled = host.disabled;
      host.disabled = true;
      return;
    }
    if (this.#userDisabled !== null) {
      host.disabled = this.#userDisabled;
      this.#userDisabled = null;
    }
  }

  formResetCallback(): void {
    const host = this as unknown as Record<string, unknown>;
    for (const [key, value] of this.#defaults) host[key] = cloneState(value);
  }
}
