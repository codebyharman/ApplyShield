import { type ChangeEvent, type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Download, FileText, Lock, ShieldCheck, Trash2, Unlock } from "lucide-react";
import { decryptJSON, encryptJSON } from "../crypto/encryption";
import { decryptFile, encryptFile } from "../crypto/fileEncryption";
import {
  createEncryptedVaultPayload,
  isVaultUnlocked,
  lockVault,
  profileAad,
  requireUnlockedDEK,
  resumeAad,
  unlockVaultWithPassword,
  type VaultMetadata,
} from "../crypto/vault";
import type { User } from "../services/auth";
import {
  deleteEncryptedResume,
  type EncryptedResumeSummary,
  getEncryptedProfile,
  getEncryptedResume,
  getVaultMetadata,
  initializeVault,
  listEncryptedResumes,
  saveEncryptedProfile,
  uploadEncryptedResume,
} from "../services/vaultApi";

interface ProfileData {
  first_name: string;
  last_name: string;
  phone: string;
  location: string;
  education: string;
  skills: string;
  linkedin: string;
  github: string;
}

const EMPTY_PROFILE: ProfileData = {
  first_name: "",
  last_name: "",
  phone: "",
  location: "",
  education: "",
  skills: "",
  linkedin: "",
  github: "",
};

interface VaultProps {
  user: User;
}

export function Vault({ user }: VaultProps) {
  const [metadata, setMetadata] = useState<VaultMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(isVaultUnlocked());
  const [vaultPassword, setVaultPassword] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [profile, setProfile] = useState<ProfileData>(EMPTY_PROFILE);
  const [resumes, setResumes] = useState<EncryptedResumeSummary[]>([]);

  useEffect(() => {
    getVaultMetadata()
      .then((meta) => setMetadata(meta))
      .catch(() => setErrorMsg("Failed to load vault metadata."))
      .finally(() => setLoading(false));
  }, []);

  async function loadDecryptedVaultContents() {
    const dek = requireUnlockedDEK();
    const encryptedProfile = await getEncryptedProfile();
    if (encryptedProfile) {
      const decrypted = await decryptJSON<ProfileData>(
        encryptedProfile.ciphertext,
        encryptedProfile.nonce,
        dek,
        profileAad(user.id)
      );
      setProfile(decrypted);
    } else {
      setProfile(EMPTY_PROFILE);
    }
    const list = await listEncryptedResumes();
    setResumes(list);
  }

  useEffect(() => {
    if (unlocked) {
      loadDecryptedVaultContents().catch(() => {
        setErrorMsg("Unable to decrypt vault contents.");
      });
    }
  }, [unlocked]);

  async function handleInitialize(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (vaultPassword.length < 10) {
      setErrorMsg("Vault password must be at least 10 characters.");
      return;
    }
    try {
      const payload = await createEncryptedVaultPayload(user.id, vaultPassword);
      const created = await initializeVault(payload);
      setMetadata(created);
      setVaultPassword("");
      setUnlocked(true);
      setStatusMsg("Zero-knowledge vault initialized and unlocked in memory.");
    } catch {
      setErrorMsg("Could not initialize vault.");
    }
  }

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    if (!metadata) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await unlockVaultWithPassword(user.id, vaultPassword, metadata);
      setVaultPassword("");
      setUnlocked(true);
      setStatusMsg("Vault unlocked in browser memory.");
    } catch {
      setErrorMsg("Incorrect vault password or tampered ciphertext.");
    }
  }

  function handleLock() {
    lockVault();
    setUnlocked(false);
    setProfile(EMPTY_PROFILE);
    setResumes([]);
    setStatusMsg("Vault locked. Decrypted keys cleared from memory.");
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const dek = requireUnlockedDEK();
      const { ciphertextB64, nonceB64 } = await encryptJSON(profile, dek, profileAad(user.id));
      await saveEncryptedProfile(ciphertextB64, nonceB64);
      setStatusMsg("Profile encrypted in browser (AES-256-GCM) and saved as ciphertext.");
    } catch {
      setErrorMsg("Failed to encrypt or save profile.");
    }
  }

  async function handleResumeUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const dek = requireUnlockedDEK();
      const { ciphertextB64, nonceB64, mimeType } = await encryptFile(file, dek, resumeAad(user.id));
      await uploadEncryptedResume(ciphertextB64, nonceB64, mimeType);
      const list = await listEncryptedResumes();
      setResumes(list);
      setStatusMsg("Resume encrypted in browser and uploaded as ciphertext.");
    } catch {
      setErrorMsg("Failed to encrypt or upload resume.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleResumeDownload(resumeId: string) {
    setErrorMsg(null);
    try {
      const dek = requireUnlockedDEK();
      const detail = await getEncryptedResume(resumeId);
      const blob = await decryptFile(
        detail.ciphertext,
        detail.nonce,
        dek,
        resumeAad(user.id),
        detail.file_metadata.mime_type || "application/pdf"
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `resume-${resumeId.slice(0, 8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMsg("Failed to decrypt resume.");
    }
  }

  async function handleResumeDelete(resumeId: string) {
    await deleteEncryptedResume(resumeId);
    setResumes((prev) => prev.filter((r) => r.id !== resumeId));
  }

  if (loading) {
    return <div style={{ fontFamily: "system-ui, sans-serif", padding: 48, textAlign: "center" }}>Loading vault...</div>;
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 760, margin: "40px auto", padding: "0 20px" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <ShieldCheck size={28} color="#16a34a" />
          <h1 style={{ margin: 0, fontSize: 22 }}>Client-Side Encrypted Vault</h1>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {unlocked && (
            <button
              onClick={handleLock}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
            >
              <Lock size={16} /> Lock Vault
            </button>
          )}
          <Link
            to="/dashboard"
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", textDecoration: "none", color: "#0f172a" }}
          >
            <ArrowLeft size={16} /> Dashboard
          </Link>
        </div>
      </header>

      {statusMsg && <p style={{ padding: 10, borderRadius: 6, background: "#dcfce7", color: "#166534", fontSize: 14 }}>{statusMsg}</p>}
      {errorMsg && <p style={{ padding: 10, borderRadius: 6, background: "#fee2e2", color: "#991b1b", fontSize: 14 }}>{errorMsg}</p>}

      {!metadata ? (
        <form onSubmit={handleInitialize} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 20, display: "grid", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Initialize Your Zero-Knowledge Vault</h2>
          <p style={{ margin: 0, fontSize: 14, color: "#475569" }}>
            Choose a separate <strong>Vault Password</strong> (never sent to the backend). It derives your Key Encryption Key (KEK) via Argon2id.
          </p>
          <input
            type="password"
            required
            minLength={10}
            placeholder="Vault Password (min 10 characters)"
            value={vaultPassword}
            onChange={(e) => setVaultPassword(e.target.value)}
            style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1" }}
          />
          <button type="submit" style={{ padding: "10px 14px", borderRadius: 6, border: "none", background: "#16a34a", color: "#fff", cursor: "pointer" }}>
            Create Encrypted Vault
          </button>
        </form>
      ) : !unlocked ? (
        <form onSubmit={handleUnlock} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 20, display: "grid", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Unlock size={18} /> Unlock Vault
          </h2>
          <input
            type="password"
            required
            placeholder="Enter Vault Password"
            value={vaultPassword}
            onChange={(e) => setVaultPassword(e.target.value)}
            style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1" }}
          />
          <button type="submit" style={{ padding: "10px 14px", borderRadius: 6, border: "none", background: "#0f172a", color: "#fff", cursor: "pointer" }}>
            Unlock in Browser
          </button>
        </form>
      ) : (
        <div style={{ display: "grid", gap: 24 }}>
          <form onSubmit={handleSaveProfile} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 20, display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Encrypted Profile</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <input placeholder="First Name" value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              <input placeholder="Last Name" value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              <input placeholder="Phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              <input placeholder="Location" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              <input placeholder="Education" value={profile.education} onChange={(e) => setProfile({ ...profile, education: e.target.value })} style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              <input placeholder="Skills (comma-separated)" value={profile.skills} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              <input placeholder="LinkedIn URL" value={profile.linkedin} onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })} style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              <input placeholder="GitHub URL" value={profile.github} onChange={(e) => setProfile({ ...profile, github: e.target.value })} style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
            </div>
            <button type="submit" style={{ padding: "10px 14px", borderRadius: 6, border: "none", background: "#16a34a", color: "#fff", cursor: "pointer" }}>
              Encrypt & Save Profile
            </button>
          </form>

          <section style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 20, display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Encrypted Resumes</h2>
            <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} />
            {resumes.length === 0 ? (
              <p style={{ margin: 0, fontSize: 14, color: "#64748b" }}>No encrypted resumes uploaded yet.</p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 0, listStyle: "none", display: "grid", gap: 8 }}>
                {resumes.map((r) => (
                  <li key={r.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 10, border: "1px solid #e2e8f0", borderRadius: 8 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
                      <FileText size={16} />
                      Encrypted Resume ({r.id.slice(0, 8)}) — {new Date(r.created_at).toLocaleDateString()}
                    </span>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button type="button" onClick={() => handleResumeDownload(r.id)} style={{ display: "flex", alignItems: "center", gap: 4, padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>
                        <Download size={14} /> Decrypt
                      </button>
                      <button type="button" onClick={() => handleResumeDelete(r.id)} style={{ display: "flex", alignItems: "center", gap: 4, padding: "6px 10px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
