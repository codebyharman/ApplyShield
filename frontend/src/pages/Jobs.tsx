import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookmarkPlus, Briefcase, ExternalLink, Search, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import type { User } from "../services/auth";
import {
  analyzeJob,
  deleteJob,
  type JobAnalysisResult,
  listJobs,
  type SavedJob,
  saveJob,
} from "../services/jobsApi";

interface JobsProps {
  user: User;
  onLogout: () => void;
}

export function Jobs({ user, onLogout }: JobsProps) {
  const [jobUrl, setJobUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<JobAnalysisResult | null>(null);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    listJobs().then(setSavedJobs).catch(() => {});
  }, []);

  async function handleAnalyze(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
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
      setStatusMsg("Job saved to your workspace.");
    } catch {
      setError("Failed to save job.");
    }
  }

  async function handleDelete(id: string) {
    await deleteJob(id);
    setSavedJobs((prev) => prev.filter((j) => j.id !== id));
  }

  return (
    <AppShell title="Job Analyzer" user={user} onLogout={onLogout}>
      <div className="space-y-6">
        <form onSubmit={handleAnalyze} className="saas-card p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">Analyze a Job Posting</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Paste a public job URL (SSRF-protected) or paste the job description text for login-walled portals.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="job-url" className="block text-xs font-medium text-[#94A3B8]">
              Job Application URL
            </label>
            <input
              id="job-url"
              type="url"
              required
              placeholder="https://company.com/careers/ai-engineer"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              className="saas-input"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="job-raw" className="block text-xs font-medium text-[#94A3B8]">
              Optional Job Description Text
            </label>
            <textarea
              id="job-raw"
              rows={4}
              placeholder="Paste job description text if the career portal blocks automated fetching..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="saas-input"
            />
          </div>

          <button type="submit" disabled={analyzing} className="saas-btn-primary">
            <Search className="h-4 w-4" />
            <span>{analyzing ? "Analyzing..." : "Analyze Job"}</span>
          </button>
        </form>

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}
        {statusMsg && (
          <div className="rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E]">
            {statusMsg}
          </div>
        )}

        {analysis && (
          <section className="saas-card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#F8FAFC]">
                  {analysis.job_title || "Extracted Job Position"}
                </h2>
                <p className="text-sm text-[#94A3B8] mt-0.5">
                  {analysis.company || "Company not specified"} • {analysis.location || "Location not specified"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleSave} className="saas-btn-success">
                  <BookmarkPlus className="h-4 w-4" />
                  <span>Save Job</span>
                </button>
                <Link to="/matcher" className="saas-btn-secondary">
                  <Sparkles className="h-4 w-4 text-[#3B82F6]" />
                  <span>Match Resume</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-[#101827] border border-slate-800/80 p-3.5">
                <div className="text-xs text-[#94A3B8]">Experience Requirements</div>
                <div className="mt-1 font-medium text-[#F8FAFC]">{analysis.experience || "Not specified"}</div>
              </div>
              <div className="rounded-xl bg-[#101827] border border-slate-800/80 p-3.5">
                <div className="text-xs text-[#94A3B8]">Education Requirements</div>
                <div className="mt-1 font-medium text-[#F8FAFC]">{analysis.education || "Not specified"}</div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Required Skills</h3>
              <div className="flex flex-wrap gap-2">
                {analysis.required_skills.length > 0 ? (
                  analysis.required_skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-3 py-1 text-xs font-medium text-[#60A5FA]"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#94A3B8]">No specific skills extracted</span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Extracted Summary</h3>
              <p className="rounded-xl bg-[#101827] border border-slate-800/80 p-4 text-xs leading-relaxed text-[#94A3B8] max-h-48 overflow-y-auto">
                {analysis.job_description}
              </p>
            </div>
          </section>
        )}

        <section className="saas-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F8FAFC]">Saved Jobs ({savedJobs.length})</h2>
            <Briefcase className="h-4 w-4 text-[#94A3B8]" />
          </div>

          {savedJobs.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No saved jobs yet. Analyze a job above and click Save Job.</p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {savedJobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-[#F8FAFC]">
                        {job.job_title || "Untitled Position"}
                      </span>
                      <a
                        href={job.job_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#94A3B8] hover:text-[#3B82F6]"
                        aria-label="Open job link"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    <p className="truncate text-xs text-[#94A3B8] mt-0.5">
                      {job.company || job.job_url} • {job.required_skills.slice(0, 5).join(", ") || "No skills tagged"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(job.id)}
                    aria-label="Delete saved job"
                    className="rounded-lg p-2 text-[#94A3B8] hover:bg-red-500/15 hover:text-red-400 transition cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
