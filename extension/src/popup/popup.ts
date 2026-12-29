import { unlockAndDecryptProfile, type VaultMetadata } from "../crypto/vaultDecryptor";
import type {
  DecryptedProfile,
  DetectFieldsResponse,
  FieldMapping,
  FillFieldsResponse,
  FillInstruction,
} from "../shared/types";

const API_BASE = "http://127.0.0.1:8000";

let unlockedProfile: DecryptedProfile | null = null;
let currentMappings: FieldMapping[] = [];

const statusBox = document.getElementById("status-box") as HTMLDivElement;
const unlockCard = document.getElementById("unlock-card") as HTMLDivElement;
const actionCard = document.getElementById("action-card") as HTMLDivElement;
const previewList = document.getElementById("preview-list") as HTMLDivElement;
const fillBtn = document.getElementById("fill-btn") as HTMLButtonElement;

function showStatus(msg: string, isError = false) {
  statusBox.textContent = msg;
  statusBox.className = `status ${isError ? "err" : "ok"}`;
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

document.getElementById("unlock-btn")?.addEventListener("click", async () => {
  const email = (document.getElementById("email") as HTMLInputElement).value.trim();
  const accountPassword = (document.getElementById("account-password") as HTMLInputElement).value;
  const vaultPassword = (document.getElementById("vault-password") as HTMLInputElement).value;

  if (!email || !accountPassword || !vaultPassword) {
    showStatus("Enter email, account password, and vault password.", true);
    return;
  }

  try {
    const loginRes = await apiJson<{ user: { id: string; email: string } }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password: accountPassword }),
    });
    const metadata = await apiJson<VaultMetadata>("/api/vault/metadata");
    const encProfile = await apiJson<{ ciphertext: string; nonce: string }>("/api/vault/profile");

    unlockedProfile = await unlockAndDecryptProfile(
      loginRes.user.id,
      vaultPassword,
      metadata,
      encProfile,
      loginRes.user.email
    );

    (document.getElementById("account-password") as HTMLInputElement).value = "";
    (document.getElementById("vault-password") as HTMLInputElement).value = "";
    unlockCard.classList.add("hidden");
    actionCard.classList.remove("hidden");
    showStatus("Vault unlocked in extension memory.");
  } catch (err) {
    showStatus(err instanceof Error ? err.message : "Failed to unlock vault.", true);
  }
});

document.getElementById("detect-btn")?.addEventListener("click", () => {
  if (!unlockedProfile) return;
  chrome.runtime.sendMessage({ type: "DETECT_FIELDS" }, (response: DetectFieldsResponse) => {
    if (!response?.ok) {
      showStatus(response?.error || "Unable to detect fields on this tab.", true);
      return;
    }

    currentMappings = response.mappings.filter((m) => m.profileKey !== null);
    previewList.innerHTML = "";

    if (currentMappings.length === 0) {
      fillBtn.classList.add("hidden");
      showStatus(`Platform: ${response.platform}. No matching profile fields detected.`, true);
      return;
    }

    currentMappings.forEach((mapping, idx) => {
      const value = mapping.profileKey ? unlockedProfile?.[mapping.profileKey] || "" : "";
      const row = document.createElement("label");
      row.className = "field-row";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.dataset.idx = String(idx);
      checkbox.checked = Boolean(value);

      const textSpan = document.createElement("span");
      const strong = document.createElement("strong");
      strong.textContent = mapping.label;
      textSpan.appendChild(strong);
      textSpan.appendChild(document.createTextNode(` -> ${mapping.profileKey} (${mapping.confidence})`));

      row.appendChild(checkbox);
      row.appendChild(textSpan);
      previewList.appendChild(row);
    });

    fillBtn.classList.remove("hidden");
    showStatus(`Detected ${currentMappings.length} mappable field(s) on ${response.platform}. Review & approve below.`);
  });
});

fillBtn.addEventListener("click", () => {
  if (!unlockedProfile) return;
  const checkboxes = Array.from(previewList.querySelectorAll<HTMLInputElement>("input[type=checkbox]"));
  const instructions: FillInstruction[] = [];

  for (const cb of checkboxes) {
    if (!cb.checked) continue;
    const idx = Number(cb.dataset.idx);
    const mapping = currentMappings[idx];
    if (mapping?.profileKey) {
      const val = unlockedProfile[mapping.profileKey] || "";
      if (val) {
        instructions.push({ selector: mapping.selector, value: val });
      }
    }
  }

  chrome.runtime.sendMessage(
    { type: "FILL_APPROVED_FIELDS", instructions },
    (response: FillFieldsResponse) => {
      if (!response?.ok) {
        showStatus(response?.error || "Failed to fill fields.", true);
        return;
      }
      showStatus(`Filled ${response.filledCount} approved field(s). Please review and click Submit manually on the page.`);
    }
  );
});

document.getElementById("lock-btn")?.addEventListener("click", () => {
  unlockedProfile = null;
  currentMappings = [];
  previewList.innerHTML = "";
  fillBtn.classList.add("hidden");
  actionCard.classList.add("hidden");
  unlockCard.classList.remove("hidden");
  showStatus("Vault locked. Decrypted data cleared from memory.");
});
