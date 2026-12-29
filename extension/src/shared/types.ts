export type ProfileFieldKey =
  | "first_name"
  | "last_name"
  | "email"
  | "phone"
  | "location"
  | "education"
  | "skills"
  | "linkedin"
  | "github";

export interface DecryptedProfile {
  first_name: string;
  last_name: string;
  email?: string;
  phone: string;
  location: string;
  education: string;
  skills: string;
  linkedin: string;
  github: string;
}

export interface DetectedField {
  selector: string;
  tag: string;
  inputType: string;
  name: string;
  id: string;
  label: string;
  placeholder: string;
  required: boolean;
}

export interface FieldMapping {
  selector: string;
  label: string;
  profileKey: ProfileFieldKey | null;
  confidence: "high" | "medium" | "low";
}

export interface FillInstruction {
  selector: string;
  value: string;
}

export type ExtensionMessage =
  | { type: "DETECT_FIELDS" }
  | { type: "FILL_APPROVED_FIELDS"; instructions: FillInstruction[] };

export interface DetectFieldsResponse {
  ok: boolean;
  platform: "greenhouse" | "lever" | "generic";
  url: string;
  mappings: FieldMapping[];
  error?: string;
}

export interface FillFieldsResponse {
  ok: boolean;
  filledCount: number;
  error?: string;
}
