import { type ChangeEvent, useEffect, useState } from "react";
import { CheckCircle2, FileUp, Lock, Sparkles, XCircle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { decryptFile } from "../crypto/fileEncryption";
import { isVaultUnlocked, requireUnlockedDEK, resumeAad } from "../crypto/vault";
import type { User } from "../services/auth";
import { type JobMatchResponse, listJobs, matchResume, type SavedJob } from "../services/jobsApi";
import { type EncryptedResumeSummary, getEncryptedResume, listEncryptedResumes } from "../services/vaultApi";
import { extractTextFromPdfBlob, redactPiiForMatching } from "../utils/pdfExtractor";

interface MatcherProps {
  user: User;
  onLogout: () => void;
}

export function Matcher({ user, onLogout }: MatcherProps) {
  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [requiredSkillsText, setRequiredSkillsText] = useState("");
  const [resumes, setResumes] = useState<EncryptedResumeSummary[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [redactedResumeText, setRedactedResumeText] = useState("");
  const [result, setResult] = useState<JobMatchResponse | null>(null);
  const [matching, setMatching] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listJobs()
      .then((list) => {
        setJobs(list);
        if (list.length > 0) {
          setSelectedJobId(list[0].id);
          setJobDescription(list[0].job_description);
          setRequiredSkillsText(list[0].required_skills.join(", "));
        }
      })
      .catch(() => {});

    listEncryptedResumes()
      .then((list) => {
        setResumes(list);
        if (list.length > 0) setSelectedResumeId(list[0].id);
      })
      .catch(() => {});
  }, []);

  function handleSelectJob(jobId: string) {
    setSelectedJobId(jobId);
    const job = jobs.find((j) => j.id === jobId);
    if (job) {
      setJobDescription(job.job_description);
      setRequiredSkillsText(job.required_skills.join(", "));
    }
  }

  async function handleLocalPdfUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatusMsg(null);
    try {
      const raw = await extractTextFromPdfBlob(file);
      setRedactedResumeText(redactPiiForMatching(raw));
      setStatusMsg("PDF parsed locally in browser and PII redacted.");
    } catch {
      setError("Failed to extract text from PDF.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleDecryptVaultResume() {
    if (!selectedResumeId) return;
    setError(null);
    setStatusMsg(null);
    try {
      const dek = requireUnlockedDEK();
      const detail = await getEncryptedResume(selectedResumeId);
      const blob = await decryptFile(
        detail.ciphertext,
        detail.nonce,
        dek,
        resumeAad(user.id),
        detail.file_metadata.mime_type || "application/pdf"
      );
      const raw = await extractTextFromPdfBlob(blob);
      setRedactedResumeText(redactPiiForMatching(raw));
      setStatusMsg("Encrypted vault resume decrypted locally and PII redacted.");
    } catch {
      setError("Unlock your Secure Vault first to decrypt a stored resume.");
    }
  }

  async function handleRunMatch() {
    if (redactedResumeText.trim().length < 20) {
      setError("Provide at least 20 characters of redacted resume text.");
      return;
    }
    if (jobDescription.trim().length < 10) {
      setError("Select a saved job or enter a job description.");
      return;
    }
    setError(null);
    setMatching(true);
    try {
      const skills = requiredSkillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await matchResume({
        jobDescription,
        requiredSkills: skills,
        resumeText: redactedResumeText,
      });
      setResult(res);
    } catch {
      setError("Failed to compute resume match.");
    } finally {
      setMatching(false);
    }
  }

  return (
    <AppShell title="Resume Matcher" user={user} onLogout={onLogout}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Resume Source */}
          <section className="saas-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F8FAFC]">1. Resume Source (Local Redaction)</h2>
              <Lock className="h-4 w-4 text-[#22C55E]" />
            </div>

            {resumes.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="saas-input flex-1"
                >
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      Encrypted Vault Resume ({r.id.slice(0, 8)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleDecryptVaultResume}
                  disabled={!isVaultUnlocked()}
                  className="saas-btn-secondary shrink-0"
                >
                  {isVaultUnlocked() ? "Decrypt & Redact" : "Unlock Vault First"}
                </button>
              </div>
            )}

            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-[#101827] px-4 py-3 text-xs text-[#94A3B8] hover:border-[#3B82F6] hover:text-[#F8FAFC] transition cursor-pointer">
              <FileUp className="h-4 w-4 text-[#3B82F6]" />
              <span>Or choose a local PDF file (parsed &amp; redacted in browser)</span>
              <input type="file" accept=".pdf" onChange={handleLocalPdfUpload} className="hidden" />
            </label>

            <textarea
              rows={7}
              value={redactedResumeText}
              onChange={(e) => setRedactedResumeText(e.target.value)}
              placeholder="Redacted resume text appears here..."
              className="saas-input"
            />
          </section>

          {/* Job Context */}
          <section className="saas-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">2. Target Job Description</h2>

            {jobs.length > 0 && (
              <select
                value={selectedJobId}
                onChange={(e) => handleSelectJob(e.target.value)}
                className="saas-input"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.job_title || "Untitled"} — {j.company || j.job_url}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              value={requiredSkillsText}
              onChange={(e) => setRequiredSkillsText(e.target.value)}
              placeholder="Required skills (comma-separated, e.g. Python, FastAPI, SQL)"
              className="saas-input"
            />

            <textarea
              rows={7}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste target job description..."
              className="saas-input"
            />

            <button type="button" onClick={handleRunMatch} disabled={matching} className="saas-btn-primary w-full">
              <Sparkles className="h-4 w-4" />
              <span>{matching ? "Scoring Match..." : "Run AI Resume Match"}</span>
            </button>
          </section>
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E]">
            {statusMsg}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {result && (
          <section className="saas-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#F8FAFC]">
                  Compatibility Score: <span className="text-[#22C55E]">{result.overall_score}%</span>
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Skill Coverage: {result.skill_coverage}% • Semantic Similarity: {result.semantic_similarity}% • Engine: {result.engine}
                </p>
              </div>
              {result.missing_skills.length > 0 && (
                <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-1.5">
                  Missing skills: {result.missing_skills.join(", ")}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.matched_skills.map((item) => (
                <div key={item.skill} className="rounded-xl bg-[#101827] border border-slate-800/80 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-medium text-[#F8FAFC]">
                      {item.matched ? (
                        <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-400" />
                      )}
                      {item.skill}
                    </span>
                    <span className="text-xs font-semibold text-[#94A3B8]">{item.score}%</span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">
                    {item.evidence || "No supporting evidence found in resume"}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#1E293B] border border-slate-700/60 p-4 space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Improvement Suggestions
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[#F8FAFC]">
                {result.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
