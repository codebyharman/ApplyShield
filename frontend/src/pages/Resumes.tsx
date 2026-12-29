import { type ChangeEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, FileText, FileUp, Lock, Trash2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { decryptFile, encryptFile } from "../crypto/fileEncryption";
import { isVaultUnlocked, requireUnlockedDEK, resumeAad } from "../crypto/vault";
import type { User } from "../services/auth";
import {
  deleteEncryptedResume,
  type EncryptedResumeSummary,
  getEncryptedResume,
  listEncryptedResumes,
  uploadEncryptedResume,
} from "../services/vaultApi";

interface ResumesProps {
  user: User;
  onLogout: () => void;
}

export function Resumes({ user, onLogout }: ResumesProps) {
  const [resumes, setResumes] = useState<EncryptedResumeSummary[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const unlocked = isVaultUnlocked();

  useEffect(() => {
    listEncryptedResumes().then(setResumes).catch(() => {});
  }, []);

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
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
      setStatusMsg("Resume encrypted in browser (AES-256-GCM) and uploaded.");
    } catch {
      setErrorMsg("Unlock your Secure Vault first before uploading a resume.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleDownload(id: string) {
    setErrorMsg(null);
    try {
      const dek = requireUnlockedDEK();
      const detail = await getEncryptedResume(id);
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
      a.download = `resume-${id.slice(0, 8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMsg("Unlock your Secure Vault first to decrypt this resume.");
    }
  }

  async function handleDelete(id: string) {
    await deleteEncryptedResume(id);
    setResumes((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <AppShell title="My Resume" user={user} onLogout={onLogout}>
      <div className="space-y-6">
        {!unlocked && (
          <div className="saas-card p-4 flex flex-wrap items-center justify-between gap-3 border-amber-500/30">
            <div className="flex items-center gap-2.5 text-sm text-amber-300">
              <Lock className="h-4 w-4" />
              <span>Your Secure Vault is locked. Unlock it to encrypt or decrypt resumes.</span>
            </div>
            <Link to="/vault" className="saas-btn-primary text-xs py-2">
              Go to Secure Vault
            </Link>
          </div>
        )}

        <section className="saas-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Upload Encrypted Resume</h2>
          <p className="text-xs text-[#94A3B8]">
            Files are encrypted locally in your browser before upload. The server only stores ciphertext.
          </p>
          <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-[#101827] px-4 py-6 text-sm text-[#94A3B8] hover:border-[#3B82F6] hover:text-[#F8FAFC] transition cursor-pointer">
            <FileUp className="h-5 w-5 text-[#3B82F6]" />
            <span>Select PDF / DOCX to encrypt &amp; store</span>
            <input type="file" accept=".pdf,.doc,.docx" onChange={handleUpload} className="hidden" />
          </label>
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

        <section className="saas-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Stored Encrypted Resumes ({resumes.length})</h2>
          {resumes.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No encrypted resumes stored yet.</p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {resumes.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#3B82F6]/15 p-2.5 text-[#3B82F6]">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#F8FAFC]">
                        Encrypted Resume ({r.id.slice(0, 8)})
                      </div>
                      <div className="text-xs text-[#94A3B8]">
                        Uploaded {new Date(r.created_at).toLocaleDateString()} • {r.file_metadata.mime_type || "application/pdf"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => handleDownload(r.id)} className="saas-btn-secondary text-xs py-2">
                      <Download className="h-3.5 w-3.5" />
                      <span>Decrypt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      aria-label="Delete resume"
                      className="rounded-lg p-2 text-[#94A3B8] hover:bg-red-500/15 hover:text-red-400 transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
