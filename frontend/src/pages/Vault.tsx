import { type FormEvent, useEffect, useState } from "react";
import { KeyRound, Lock, ShieldCheck, Unlock } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { decryptJSON, encryptJSON } from "../crypto/encryption";
import {
  createEncryptedVaultPayload,
  isVaultUnlocked,
  lockVault,
  profileAad,
  requireUnlockedDEK,
  unlockVaultWithPassword,
  type VaultMetadata,
} from "../crypto/vault";
import type { User } from "../services/auth";
import {
  getEncryptedProfile,
  getVaultMetadata,
  initializeVault,
  rotateVaultKey,
  saveEncryptedProfile,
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
  onLogout: () => void;
}

export function Vault({ user, onLogout }: VaultProps) {
  const [metadata, setMetadata] = useState<VaultMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(isVaultUnlocked());
  const [vaultPassword, setVaultPassword] = useState("");
  const [newVaultPassword, setNewVaultPassword] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData>(EMPTY_PROFILE);

  useEffect(() => {
    getVaultMetadata()
      .then(setMetadata)
      .catch(() => setErrorMsg("Failed to load vault metadata."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    const dek = requireUnlockedDEK();
    getEncryptedProfile()
      .then(async (enc) => {
        if (!enc) {
          setProfile(EMPTY_PROFILE);
          return;
        }
        const decrypted = await decryptJSON<ProfileData>(
          enc.ciphertext,
          enc.nonce,
          dek,
          profileAad(user.id)
        );
        setProfile(decrypted);
      })
      .catch(() => setErrorMsg("Unable to decrypt vault profile."));
  }, [unlocked, user.id]);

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
      setStatusMsg("Zero-knowledge vault initialized and unlocked in browser memory.");
    } catch (err: unknown) {
      const apiDetail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      const msg = apiDetail || (err instanceof Error ? err.message : "Could not initialize vault.");
      setErrorMsg(`Could not initialize vault: ${msg}`);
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
    } catch (err: unknown) {
      const apiDetail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      const msg = apiDetail || (err instanceof Error ? err.message : "Incorrect vault password or tampered ciphertext.");
      setErrorMsg(msg);
    }
  }

  function handleLock() {
    lockVault();
    setUnlocked(false);
    setProfile(EMPTY_PROFILE);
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

  async function handleRotateKey(e: FormEvent) {
    e.preventDefault();
    if (newVaultPassword.length < 10) {
      setErrorMsg("New vault password must be at least 10 characters.");
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const payload = await createEncryptedVaultPayload(user.id, newVaultPassword);
      const updated = await rotateVaultKey(payload);
      const newDek = requireUnlockedDEK();
      const { ciphertextB64, nonceB64 } = await encryptJSON(profile, newDek, profileAad(user.id));
      await saveEncryptedProfile(ciphertextB64, nonceB64);
      setMetadata(updated);
      setNewVaultPassword("");
      setStatusMsg("Vault key rotated and encrypted profile re-encrypted with new DEK.");
    } catch {
      setErrorMsg("Failed to rotate vault key.");
    }
  }

  return (
    <AppShell title="Secure Vault" user={user} onLogout={onLogout}>
      <div className="space-y-6">
        <section className="saas-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`rounded-xl p-2.5 border ${
                unlocked
                  ? "bg-[#22C55E]/15 border-[#22C55E]/30 text-[#22C55E]"
                  : "bg-slate-800 border-slate-700 text-[#94A3B8]"
              }`}
            >
              {unlocked ? <Unlock className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <div className="text-sm font-semibold text-[#F8FAFC]">
                Encryption Status: {unlocked ? "Unlocked in Memory" : metadata ? "Locked" : "Not Initialized"}
              </div>
              <p className="text-xs text-[#94A3B8]">
                Client-side AES-256-GCM + Argon2id KDF • Zero plaintext stored on server
              </p>
            </div>
          </div>

          {unlocked && (
            <button type="button" onClick={handleLock} className="saas-btn-secondary">
              <Lock className="h-4 w-4" />
              <span>Lock Vault</span>
            </button>
          )}
        </section>

        {statusMsg && (
          <div className="rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E]">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="saas-card p-8 text-center text-sm text-[#94A3B8]">Loading vault metadata...</div>
        ) : !metadata ? (
          <form onSubmit={handleInitialize} className="saas-card p-6 space-y-4 max-w-xl">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#22C55E]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">Initialize Your Zero-Knowledge Vault</h2>
            </div>
            <p className="text-xs text-[#94A3B8]">
              Choose a separate <strong>Vault Password</strong> (never sent to the backend). It derives your Key Encryption Key (KEK) locally via Argon2id.
            </p>
            <input
              type="password"
              required
              minLength={10}
              placeholder="Vault Password (min 10 characters)"
              value={vaultPassword}
              onChange={(e) => setVaultPassword(e.target.value)}
              className="saas-input"
            />
            <button type="submit" className="saas-btn-success">
              Create Encrypted Vault
            </button>
          </form>
        ) : !unlocked ? (
          <form onSubmit={handleUnlock} className="saas-card p-6 space-y-4 max-w-xl">
            <div className="flex items-center gap-2">
              <Unlock className="h-5 w-5 text-[#3B82F6]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">Unlock Vault in Browser</h2>
            </div>
            <input
              type="password"
              required
              placeholder="Enter Vault Password"
              value={vaultPassword}
              onChange={(e) => setVaultPassword(e.target.value)}
              className="saas-input"
            />
            <button type="submit" className="saas-btn-primary">
              Unlock Vault
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleSaveProfile} className="saas-card p-6 space-y-4 lg:col-span-2">
              <h2 className="text-base font-semibold text-[#F8FAFC]">Encrypted Profile Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <input
                  placeholder="First Name"
                  value={profile.first_name}
                  onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
                  className="saas-input"
                />
                <input
                  placeholder="Last Name"
                  value={profile.last_name}
                  onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
                  className="saas-input"
                />
                <input
                  placeholder="Phone Number"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="saas-input"
                />
                <input
                  placeholder="Current Location"
                  value={profile.location}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  className="saas-input"
                />
                <input
                  placeholder="Education"
                  value={profile.education}
                  onChange={(e) => setProfile({ ...profile, education: e.target.value })}
                  className="saas-input"
                />
                <input
                  placeholder="Skills (comma-separated)"
                  value={profile.skills}
                  onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
                  className="saas-input"
                />
                <input
                  placeholder="LinkedIn URL"
                  value={profile.linkedin}
                  onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })}
                  className="saas-input"
                />
                <input
                  placeholder="GitHub URL"
                  value={profile.github}
                  onChange={(e) => setProfile({ ...profile, github: e.target.value })}
                  className="saas-input"
                />
              </div>
              <button type="submit" className="saas-btn-success">
                Encrypt &amp; Save Profile
              </button>
            </form>

            <form onSubmit={handleRotateKey} className="saas-card p-6 space-y-4 h-fit">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#3B82F6]" />
                <h2 className="text-sm font-semibold text-[#F8FAFC]">Rotate Vault Key</h2>
              </div>
              <p className="text-xs text-[#94A3B8]">
                Generate a fresh DEK and re-wrap it with a new Vault Password.
              </p>
              <input
                type="password"
                required
                minLength={10}
                placeholder="New Vault Password (min 10 chars)"
                value={newVaultPassword}
                onChange={(e) => setNewVaultPassword(e.target.value)}
                className="saas-input"
              />
              <button type="submit" className="saas-btn-secondary w-full">
                Rotate Encryption Key
              </button>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
