import { useEffect, useState } from "react";
import { Bot, Check, Copy, ShieldAlert, Sparkles } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import type { User } from "../services/auth";
import { type AnswerGenerateResponse, generateAnswer, listJobs, type SavedJob } from "../services/jobsApi";

interface AssistantProps {
  user: User;
  onLogout: () => void;
}

export function Assistant({ user, onLogout }: AssistantProps) {
  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [question, setQuestion] = useState("Why should we hire you?");
  const [profileSkillsText, setProfileSkillsText] = useState("Python, FastAPI, PostgreSQL, React, TypeScript");
  const [education, setEducation] = useState("");
  const [answerResult, setAnswerResult] = useState<AnswerGenerateResponse | null>(null);
  const [editableDraft, setEditableDraft] = useState("");
  const [approved, setApproved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listJobs()
      .then((list) => {
        setJobs(list);
        if (list.length > 0) setSelectedJobId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  async function handleGenerate() {
    if (question.trim().length < 5) {
      setError("Enter a question (at least 5 characters).");
      return;
    }
    setError(null);
    setApproved(false);
    setCopied(false);
    setLoading(true);
    try {
      const skills = profileSkillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await generateAnswer({
        question,
        jobTitle: selectedJob?.job_title ?? "Target Role",
        company: selectedJob?.company ?? "Target Company",
        jobDescription: selectedJob?.job_description ?? "Software engineering role.",
        requiredSkills: selectedJob?.required_skills ?? skills,
        profileSkills: skills,
        education: education.trim() || undefined,
      });
      setAnswerResult(res);
      setEditableDraft(res.draft_answer);
    } catch {
      setError("Failed to generate draft answer.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!approved || !editableDraft.trim()) return;
    await navigator.clipboard.writeText(editableDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <AppShell title="AI Assistant" user={user} onLogout={onLogout}>
      <div className="space-y-6">
        <section className="saas-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Bot className="h-5 w-5 text-[#3B82F6]" />
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">Profile-Grounded Answer Generator</h2>
              <p className="text-xs text-[#94A3B8]">
                Generates editable drafts grounded in your verified skills. Restricted questions (visa/salary) always require manual input.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ai-job" className="block text-xs font-medium text-[#94A3B8]">
                Target Saved Job
              </label>
              <select
                id="ai-job"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="saas-input"
              >
                {jobs.length === 0 ? (
                  <option value="">General Role (no saved jobs yet)</option>
                ) : (
                  jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.job_title || "Untitled"} — {j.company || j.job_url}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ai-edu" className="block text-xs font-medium text-[#94A3B8]">
                Education Context (optional)
              </label>
              <input
                id="ai-edu"
                type="text"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="e.g. B.Tech Computer Science"
                className="saas-input"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ai-skills" className="block text-xs font-medium text-[#94A3B8]">
              Verified Skills (comma-separated, non-identifying)
            </label>
            <input
              id="ai-skills"
              type="text"
              value={profileSkillsText}
              onChange={(e) => setProfileSkillsText(e.target.value)}
              className="saas-input"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ai-question" className="block text-xs font-medium text-[#94A3B8]">
              Application Question
            </label>
            <input
              id="ai-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Why do you want to join our company?"
              className="saas-input"
            />
          </div>

          <button type="button" onClick={handleGenerate} disabled={loading} className="saas-btn-primary">
            <Sparkles className="h-4 w-4" />
            <span>{loading ? "Generating Draft..." : "Generate Answer Draft"}</span>
          </button>
        </section>

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {answerResult && (
          <section className="saas-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#94A3B8]">
                Category: <strong className="text-[#F8FAFC]">{answerResult.category}</strong>
              </span>
              {answerResult.grounded_skills.length > 0 && (
                <span className="text-xs text-[#22C55E]">
                  Grounded skills: {answerResult.grounded_skills.join(", ")}
                </span>
              )}
            </div>

            {answerResult.warning && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
                  answerResult.requires_manual_input
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                    : "bg-[#1E293B] border-slate-700/60 text-[#94A3B8]"
                }`}
              >
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{answerResult.warning}</span>
              </div>
            )}

            <textarea
              rows={5}
              value={editableDraft}
              onChange={(e) => setEditableDraft(e.target.value)}
              placeholder="Review and edit your response here..."
              className="saas-input"
            />

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={approved}
                  onChange={(e) => setApproved(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 accent-[#22C55E]"
                />
                <span>I have reviewed and approved this answer as accurate</span>
              </label>

              <button
                type="button"
                onClick={handleCopy}
                disabled={!approved || !editableDraft.trim()}
                className="saas-btn-success"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? "Copied!" : "Copy Approved Answer"}</span>
              </button>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
