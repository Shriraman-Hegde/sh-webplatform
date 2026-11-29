import type { ReactiveController } from "lit";
import { WkElement } from "./wk-element.js";

export type FormValue = string | File | FormData | null;

function cloneState(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => cloneState(item));
  if (value && typeof value === "object") return { ...(value as object) };
  return value;
}

export function listedFormValue(name: string, values: readonly string[]): FormData | null {
  if (!values.length) return null;
  const data = new FormData();
  const key = name || "value";
  for (const value of values) data.append(key, value);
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

  protected formAnchor(): HTMLElement | undefined {
    const node = this.shadowRoot?.querySelector("input, textarea, select, button");
    return node instanceof HTMLElement ? node : undefined;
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
      this.internals.setValidity({ customError: true }, host.message || "Invalid", anchor);
      return;
    }
    const empty = value == null || value === "" || (value instanceof FormData && [...value.values()].length === 0);
    if (this.required && empty) {
      this.internals.setValidity({ valueMissing: true }, host.message || "Please fill out this field.", anchor);
      return;
    }
    this.internals.setValidity({});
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
