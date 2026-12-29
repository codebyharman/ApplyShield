import { type FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpDown, PlusCircle, Search, Trash2 } from "lucide-react";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppShell } from "../components/layout/AppShell";
import {
  type ApplicationAnalytics,
  type ApplicationRecord,
  type ApplicationStatus,
  createApplication,
  deleteApplication,
  getApplicationAnalytics,
  listApplications,
  updateApplicationStatus,
} from "../services/applicationsApi";
import type { User } from "../services/auth";
import { listJobs, type SavedJob } from "../services/jobsApi";

const STATUS_OPTIONS: ApplicationStatus[] = ["Draft", "Applied", "Interview", "Offer", "Rejected"];

interface ApplicationsProps {
  user: User;
  onLogout: () => void;
}

export function Applications({ user, onLogout }: ApplicationsProps) {
  const [searchParams] = useSearchParams();
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [analytics, setAnalytics] = useState<ApplicationAnalytics | null>(null);
  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [initialStatus, setInitialStatus] = useState<ApplicationStatus>("Applied");
  const [confirmationRef, setConfirmationRef] = useState("");

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"date_desc" | "company_asc" | "status_asc">("date_desc");

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function refreshAll() {
    const [appList, stats, jobList] = await Promise.all([
      listApplications(),
      getApplicationAnalytics(),
      listJobs(),
    ]);
    setApps(appList);
    setAnalytics(stats);
    setJobs(jobList);
    if (jobList.length > 0 && !selectedJobId) {
      setSelectedJobId(jobList[0].id);
    }
  }

  useEffect(() => {
    refreshAll().catch(() => {});
  }, []);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null) setQuery(q);
  }, [searchParams]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = apps.filter((app) => {
      const matchesStatus = statusFilter === "ALL" || app.status === statusFilter;
      const matchesQuery =
        !q ||
        (app.job_title || "").toLowerCase().includes(q) ||
        (app.company || "").toLowerCase().includes(q) ||
        (app.confirmation_ref || "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "company_asc") {
        return (a.company || "").localeCompare(b.company || "");
      }
      if (sortBy === "status_asc") {
        return a.status.localeCompare(b.status);
      }
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [apps, query, statusFilter, sortBy]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!selectedJobId) return;
    setError(null);
    setStatusMsg(null);
    try {
      await createApplication({
        jobId: selectedJobId,
        status: initialStatus,
        confirmationRef,
      });
      setConfirmationRef("");
      setStatusMsg("Application recorded.");
      await refreshAll();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Failed to record application.";
      setError(msg);
    }
  }

  async function handleStatusChange(id: string, nextStatus: ApplicationStatus) {
    setError(null);
    await updateApplicationStatus(id, nextStatus);
    await refreshAll();
  }

  async function handleDelete(id: string) {
    await deleteApplication(id);
    await refreshAll();
  }

  return (
    <AppShell title="Application Tracker" user={user} onLogout={onLogout}>
      <div className="space-y-6">
        {analytics && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              ["Total", analytics.total],
              ["Applied", analytics.applied],
              ["Interview", analytics.interview],
              ["Offer", analytics.offer],
              ["Applied Today", analytics.applied_today],
            ].map(([label, val]) => (
              <div key={String(label)} className="saas-card p-4 text-center">
                <div className="text-xs text-[#94A3B8]">{label}</div>
                <div className="mt-1 text-xl font-semibold text-[#F8FAFC]">{val}</div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleCreate} className="saas-card p-5 space-y-3.5">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Record Application</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="saas-input md:col-span-2"
            >
              {jobs.length === 0 ? (
                <option value="">Save a job in Job Analyzer first</option>
              ) : (
                jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.job_title || "Untitled"} — {j.company || j.job_url}
                  </option>
                ))
              )}
            </select>
            <select
              value={initialStatus}
              onChange={(e) => setInitialStatus(e.target.value as ApplicationStatus)}
              className="saas-input"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Confirmation Ref (optional)"
              value={confirmationRef}
              onChange={(e) => setConfirmationRef(e.target.value)}
              className="saas-input"
            />
          </div>
          <button type="submit" disabled={jobs.length === 0} className="saas-btn-primary">
            <PlusCircle className="h-4 w-4" />
            <span>Record Application</span>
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

        <section className="saas-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">
              Applications ({filteredApps.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter company or role..."
                  className="rounded-xl bg-[#101827] border border-slate-700/80 pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl bg-[#101827] border border-slate-700/80 px-3 py-1.5 text-xs text-[#F8FAFC]"
              >
                <option value="ALL">All Statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <div className="flex items-center gap-1.5 rounded-xl bg-[#101827] border border-slate-700/80 px-2.5 py-1.5 text-xs">
                <ArrowUpDown className="h-3.5 w-3.5 text-[#94A3B8]" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "date_desc" | "company_asc" | "status_asc")}
                  className="bg-transparent text-[#F8FAFC] focus:outline-none"
                >
                  <option value="date_desc" className="bg-[#101827]">Newest</option>
                  <option value="company_asc" className="bg-[#101827]">Company (A-Z)</option>
                  <option value="status_asc" className="bg-[#101827]">Status</option>
                </select>
              </div>
            </div>
          </div>

          {filteredApps.length === 0 ? (
            <p className="text-sm text-[#94A3B8] py-4 text-center">No matching applications found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-[#94A3B8]">
                    <th className="pb-3 font-medium">Company</th>
                    <th className="pb-3 font-medium">Position</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-[#1E293B]/40 transition">
                      <td className="py-3 pr-4 text-[#F8FAFC] font-medium">
                        {app.company || app.job_url || "—"}
                      </td>
                      <td className="py-3 pr-4 text-[#94A3B8]">
                        <div>{app.job_title || "Untitled Position"}</div>
                        {app.confirmation_ref && (
                          <div className="text-[11px] text-[#94A3B8]">Ref: {app.confirmation_ref}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#94A3B8]">
                        {new Date(app.submitted_at || app.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={app.status} />
                          <select
                            aria-label={`Change status for ${app.job_title || "application"}`}
                            value={app.status}
                            onChange={(e) => handleStatusChange(app.id, e.target.value as ApplicationStatus)}
                            className="rounded-lg bg-[#101827] border border-slate-700/80 px-2 py-1 text-xs text-[#F8FAFC]"
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(app.id)}
                          aria-label="Delete application"
                          className="rounded-lg p-2 text-[#94A3B8] hover:bg-red-500/15 hover:text-red-400 transition cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
