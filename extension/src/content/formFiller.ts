import type { FillInstruction } from "../shared/types";

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  if (descriptor?.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

/**
 * Fill ONLY user-approved fields. Never clicks Submit or bypasses CAPTCHA/MFA.
 */
export function fillApprovedFields(instructions: FillInstruction[]): number {
  let filledCount = 0;

  for (const item of instructions) {
    if (!item.value) continue;
    const el = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(item.selector);
    if (!el) continue;

    setNativeValue(el, item.value);
    filledCount += 1;
  }

  return filledCount;
}
