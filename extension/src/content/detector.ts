import type { DetectedField } from "../shared/types";

function getLabelText(el: HTMLElement): string {
  const id = el.getAttribute("id");
  if (id) {
    const explicit = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (explicit?.textContent?.trim()) {
      return explicit.textContent.trim();
    }
  }
  const parentLabel = el.closest("label");
  if (parentLabel?.textContent?.trim()) {
    return parentLabel.textContent.trim();
  }
  return (
    el.getAttribute("aria-label")?.trim() ||
    el.getAttribute("placeholder")?.trim() ||
    el.getAttribute("name")?.trim() ||
    ""
  );
}

function buildSelector(el: HTMLElement, index: number): string {
  const id = el.getAttribute("id");
  if (id) return `#${CSS.escape(id)}`;
  const name = el.getAttribute("name");
  if (name) return `${el.tagName.toLowerCase()}[name="${CSS.escape(name)}"]`;
  el.setAttribute("data-applyshield-idx", String(index));
  return `[data-applyshield-idx="${index}"]`;
}

export function detectFormFields(): DetectedField[] {
  const elements = Array.from(
    document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")
  );
  const fields: DetectedField[] = [];

  elements.forEach((el, idx) => {
    const inputType = (el.getAttribute("type") || "text").toLowerCase();
    if (["hidden", "password", "submit", "button", "reset", "file", "checkbox", "radio"].includes(inputType)) {
      return;
    }

    fields.push({
      selector: buildSelector(el, idx),
      tag: el.tagName.toLowerCase(),
      inputType,
      name: el.getAttribute("name") || "",
      id: el.getAttribute("id") || "",
      label: getLabelText(el),
      placeholder: el.getAttribute("placeholder") || "",
      required: el.hasAttribute("required") || el.getAttribute("aria-required") === "true",
    });
  });

  return fields;
}
