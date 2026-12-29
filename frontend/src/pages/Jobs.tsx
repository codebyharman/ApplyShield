import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Briefcase, BookmarkPlus, CheckCircle2, Search, Sparkles, Trash2, XCircle } from "lucide-react";
import { decryptFile } from "../crypto/fileEncryption";
import { isVaultUnlocked, requireUnlockedDEK, resumeAad } from "../crypto/vault";
import type { User } from "../services/auth";
import {
  analyzeJob,
  type AnswerGenerateResponse,
  deleteJob,
  generateAnswer,
  type JobAnalysisResult,
  type JobMatchResponse,
  listJobs,
  matchResume,
  type SavedJob,
  saveJob,
} from "../services/jobsApi";
import { type EncryptedResumeSummary, getEncryptedResume, listEncryptedResumes } from "../services/vaultApi";
import { extractTextFromPdfBlob, redactPiiForMatching } from "../utils/pdfExtractor";

interface JobsProps {
  user: User;
}

export function Jobs({ user }: JobsProps) {
  const [jobUrl, setJobUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<JobAnalysisResult | null>(null);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [resumes, setResumes] = useState<EncryptedResumeSummary[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [redactedResumeText, setRedactedResumeText] = useState("");
  const [matchResult, setMatchResult] = useState<JobMatchResponse | null>(null);
  const [matching, setMatching] = useState(false);
  const [questionInput, setQuestionInput] = useState("Why should we hire you?");
  const [answerResult, setAnswerResult] = useState<AnswerGenerateResponse | null>(null);
  const [editableDraft, setEditableDraft] = useState("");
  const [generatingAnswer, setGeneratingAnswer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    listJobs().then(setSavedJobs).catch(() => {});
    listEncryptedResumes()
      .then((list) => {
        setResumes(list);
        if (list.length > 0) setSelectedResumeId(list[0].id);
      })
      .catch(() => {});
  }, []);

  async function handleAnalyze(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setMatchResult(null);
    setAnalyzing(true);
    try {
      const result = await analyzeJob(jobUrl, rawText);
      setAnalysis(result);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Failed to analyze job URL.";
      setError(message);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSave() {
    if (!analysis) return;
    setError(null);
    try {
      const saved = await saveJob(analysis);
      setSavedJobs((prev) => [saved, ...prev]);
      setStatusMsg("Job saved to your tracker.");
    } catch {
      setError("Failed to save job.");
    }
  }

  async function handleDelete(id: string) {
    await deleteJob(id);
    setSavedJobs((prev) => prev.filter((j) => j.id !== id));
  }

  async function handleExtractFromVault() {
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
      setStatusMsg("Resume decrypted locally in browser and PII redacted for matching.");
    } catch {
      setError("Unlock your vault first to decrypt a stored resume.");
    }
  }

  async function handleMatch() {
    if (!analysis) return;
    if (redactedResumeText.trim().length < 20) {
      setError("Extract a vault resume or paste redacted resume text (min 20 chars) first.");
      return;
    }
    setError(null);
    setMatching(true);
    try {
      const res = await matchResume({
        jobDescription: analysis.job_description,
        requiredSkills: analysis.required_skills,
        resumeText: redactedResumeText,
      });
      setMatchResult(res);
    } catch {
      setError("Failed to run resume matching.");
    } finally {
      setMatching(false);
    }
  }

  async function handleGenerateAnswer() {
    if (!analysis || questionInput.trim().length < 5) return;
    setError(null);
    setGeneratingAnswer(true);
    try {
      const profileSkills = matchResult
        ? matchResult.matched_skills.filter((s) => s.matched).map((s) => s.skill)
        : [];
      const res = await generateAnswer({
        question: questionInput,
        jobTitle: analysis.job_title,
        company: analysis.company,
        jobDescription: analysis.job_description,
        requiredSkills: analysis.required_skills,
        profileSkills,
        redactedResumeText,
      });
      setAnswerResult(res);
      setEditableDraft(res.draft_answer);
    } catch {
      setError("Failed to generate answer draft.");
    } finally {
      setGeneratingAnswer(false);
    }
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 840, margin: "40px auto", padding: "0 20px" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Briefcase size={28} color="#2563eb" />
          <h1 style={{ margin: 0, fontSize: 22 }}>AI Job Analyzer &amp; Resume Matcher</h1>
        </div>
        <Link
          to="/dashboard"
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", textDecoration: "none", color: "#0f172a" }}
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
      </header>

      <form onSubmit={handleAnalyze} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 20, display: "grid", gap: 12, marginBottom: 24 }}>
        <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
          <span>Job Application URL</span>
          <input
            type="url"
            required
            placeholder="https://company.com/careers/ai-engineer"
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
            style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
          <span>Optional: Paste Job Description (for login-walled portals)</span>
          <textarea
            rows={4}
            placeholder="Paste job description text if the portal blocks automated fetching..."
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
          />
        </label>

        <button
          type="submit"
          disabled={analyzing}
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 14px", borderRadius: 6, border: "none", background: "#2563eb", color: "#fff", cursor: "pointer" }}
        >
          <Search size={16} />
          <span>{analyzing ? "Analyzing..." : "Analyze Job"}</span>
        </button>
      </form>

      {error && <p style={{ padding: 10, borderRadius: 6, background: "#fee2e2", color: "#991b1b", fontSize: 14 }}>{error}</p>}
      {statusMsg && <p style={{ padding: 10, borderRadius: 6, background: "#dcfce7", color: "#166534", fontSize: 14 }}>{statusMsg}</p>}

      {analysis && (
        <section style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: 20, marginBottom: 24, display: "grid", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>{analysis.job_title || "Extracted Job"}</h2>
            <button
              type="button"
              onClick={handleSave}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, border: "none", background: "#16a34a", color: "#fff", cursor: "pointer" }}
            >
              <BookmarkPlus size={16} /> Save Job
            </button>
          </div>
          <div style={{ fontSize: 14, color: "#334155", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <div><strong>Company:</strong> {analysis.company || "Not specified"}</div>
            <div><strong>Location:</strong> {analysis.location || "Not specified"}</div>
            <div><strong>Experience:</strong> {analysis.experience || "Not specified"}</div>
            <div><strong>Education:</strong> {analysis.education || "Not specified"}</div>
          </div>
          <div>
            <strong style={{ fontSize: 14 }}>Required Skills:</strong>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
              {analysis.required_skills.map((skill) => (
                <span key={skill} style={{ padding: "4px 10px", borderRadius: 999, background: "#eff6ff", color: "#1d4ed8", fontSize: 13 }}>
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 14, display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 15 }}>Match Against Your Resume (Privacy-Preserving)</strong>
            {resumes.length > 0 && (
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", flex: 1 }}
                >
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      Encrypted Resume ({r.id.slice(0, 8)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleExtractFromVault}
                  disabled={!isVaultUnlocked()}
                  style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
                >
                  {isVaultUnlocked() ? "Decrypt & Redact Locally" : "Unlock Vault First"}
                </button>
              </div>
            )}
            <textarea
              rows={4}
              placeholder="Redacted resume text (extracted locally in your browser or pasted here)..."
              value={redactedResumeText}
              onChange={(e) => setRedactedResumeText(e.target.value)}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
            />
            <button
              type="button"
              onClick={handleMatch}
              disabled={matching}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 14px", borderRadius: 6, border: "none", background: "#7c3aed", color: "#fff", cursor: "pointer" }}
            >
              <Sparkles size={16} />
              <span>{matching ? "Matching..." : "Run AI Resume Match"}</span>
            </button>
          </div>

          {matchResult && (
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Compatibility Score: {matchResult.overall_score}%</strong>
                <span style={{ fontSize: 13, color: "#64748b" }}>
                  Skill Coverage: {matchResult.skill_coverage}% • Semantic: {matchResult.semantic_similarity}%
                </span>
              </div>
              <div style={{ display: "grid", gap: 6 }}>
                {matchResult.matched_skills.map((s) => (
                  <div key={s.skill} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                    {s.matched ? <CheckCircle2 size={15} color="#16a34a" /> : <XCircle size={15} color="#dc2626" />}
                    <strong>{s.skill} ({s.score}%):</strong>
                    <span style={{ color: "#475569" }}>{s.evidence || "No evidence found in resume"}</span>
                  </div>
                ))}
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "#334155" }}>
                {matchResult.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 14, display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 15 }}>AI Answer Generator (Editable &amp; Profile-Grounded)</strong>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder="Enter an application question..."
                style={{ flex: 1, padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }}
              />
              <button
                type="button"
                onClick={handleGenerateAnswer}
                disabled={generatingAnswer}
                style={{ padding: "8px 12px", borderRadius: 6, border: "none", background: "#0f172a", color: "#fff", cursor: "pointer" }}
              >
                {generatingAnswer ? "Drafting..." : "Draft Answer"}
              </button>
            </div>
            {answerResult && (
              <div style={{ display: "grid", gap: 8 }}>
                {answerResult.warning && (
                  <p style={{ margin: 0, padding: 8, borderRadius: 6, background: answerResult.requires_manual_input ? "#fef3c7" : "#f1f5f9", fontSize: 13 }}>
                    {answerResult.warning}
                  </p>
                )}
                <textarea
                  rows={4}
                  value={editableDraft}
                  onChange={(e) => setEditableDraft(e.target.value)}
                  placeholder="Review and edit your answer here..."
                  style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
                />
              </div>
            )}
          </div>
        </section>
      )}

      <section style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 20 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Saved Jobs ({savedJobs.length})</h2>
        {savedJobs.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14, color: "#64748b" }}>No saved jobs yet.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 0, listStyle: "none", display: "grid", gap: 10 }}>
            {savedJobs.map((job) => (
              <li key={job.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 12, border: "1px solid #e2e8f0", borderRadius: 8 }}>
                <div>
                  <strong style={{ fontSize: 15 }}>{job.job_title || "Untitled Position"}</strong>
                  <div style={{ fontSize: 13, color: "#64748b" }}>
                    {job.company || job.job_url} • {job.required_skills.slice(0, 5).join(", ")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(job.id)}
                  style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
