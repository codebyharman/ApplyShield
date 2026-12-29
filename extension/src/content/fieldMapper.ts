import type { DetectedField, FieldMapping, ProfileFieldKey } from "../shared/types";

export function detectPlatform(hostname: string): "greenhouse" | "lever" | "generic" {
  if (hostname.includes("greenhouse.io")) return "greenhouse";
  if (hostname.includes("lever.co")) return "lever";
  return "generic";
}

const RULES: Array<{ key: ProfileFieldKey; high: RegExp; medium: RegExp }> = [
  { key: "first_name", high: /\bfirst[\s_-]*name\b/i, medium: /\bgiven[\s_-]*name\b/i },
  { key: "last_name", high: /\blast[\s_-]*name\b/i, medium: /\bsurname|family[\s_-]*name\b/i },
  { key: "email", high: /\be-?mail\b/i, medium: /\bcontact[\s_-]*email\b/i },
  { key: "phone", high: /\bphone|mobile|telephone\b/i, medium: /\bcontact[\s_-]*number\b/i },
  { key: "location", high: /\blocation|city|address\b/i, medium: /\bcurrent[\s_-]*city\b/i },
  { key: "education", high: /\beducation|degree|university|school\b/i, medium: /\bqualification\b/i },
  { key: "skills", high: /\bskills|technologies\b/i, medium: /\bcompetencies\b/i },
  { key: "linkedin", high: /\blinkedin\b/i, medium: /\bprofessional[\s_-]*profile\b/i },
  { key: "github", high: /\bgithub\b/i, medium: /\bportfolio|code[\s_-]*repository\b/i },
];

export function mapDetectedFields(fields: DetectedField[]): FieldMapping[] {
  return fields.map((field) => {
    const combined = `${field.label} ${field.name} ${field.id} ${field.placeholder}`.trim();

    for (const rule of RULES) {
      if (rule.high.test(combined)) {
        return {
          selector: field.selector,
          label: field.label || field.name || field.selector,
          profileKey: rule.key,
          confidence: "high",
        };
      }
      if (rule.medium.test(combined)) {
        return {
          selector: field.selector,
          label: field.label || field.name || field.selector,
          profileKey: rule.key,
          confidence: "medium",
        };
      }
    }

    return {
      selector: field.selector,
      label: field.label || field.name || field.selector,
      profileKey: null,
      confidence: "low",
    };
  });
}
