import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ClipboardList, PlusCircle, Trash2 } from "lucide-react";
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
import { listJobs, type SavedJob } from "../services/jobsApi";

const STATUS_OPTIONS: ApplicationStatus[] = ["Draft", "Applied", "Interview", "Offer", "Rejected"];

export function Applications() {
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [analytics, setAnalytics] = useState<ApplicationAnalytics | null>(null);
  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [initialStatus, setInitialStatus] = useState<ApplicationStatus>("Applied");
  const [confirmationRef, setConfirmationRef] = useState("");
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
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 860, margin: "40px auto", padding: "0 20px" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <ClipboardList size={28} color="#0f172a" />
          <h1 style={{ margin: 0, fontSize: 22 }}>Application Tracker</h1>
        </div>
        <Link
          to="/dashboard"
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", textDecoration: "none", color: "#0f172a" }}
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
      </header>

      {analytics && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10, marginBottom: 24 }}>
          {[
            ["Total", analytics.total],
            ["Applied", analytics.applied],
            ["Interview", analytics.interview],
            ["Offer", analytics.offer],
            ["Today", analytics.applied_today],
          ].map(([label, val]) => (
            <div key={String(label)} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, textAlign: "center" }}>
              <div style={{ fontSize: 12, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{val}</div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleCreate} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 16, display: "grid", gap: 10, marginBottom: 24 }}>
        <strong style={{ fontSize: 15 }}>Record New Application</strong>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10 }}>
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }}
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
            style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }}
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
            style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }}
          />
        </div>
        <button
          type="submit"
          disabled={jobs.length === 0}
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px 14px", borderRadius: 6, border: "none", background: "#0f172a", color: "#fff", cursor: "pointer" }}
        >
          <PlusCircle size={16} /> Record Application
        </button>
      </form>

      {error && <p style={{ padding: 10, borderRadius: 6, background: "#fee2e2", color: "#991b1b", fontSize: 14 }}>{error}</p>}
      {statusMsg && <p style={{ padding: 10, borderRadius: 6, background: "#dcfce7", color: "#166534", fontSize: 14 }}>{statusMsg}</p>}

      <section style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Tracked Applications ({apps.length})</h2>
        {apps.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14, color: "#64748b" }}>No applications tracked yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {apps.map((app) => (
              <div key={app.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 12, border: "1px solid #e2e8f0", borderRadius: 8 }}>
                <div>
                  <strong style={{ fontSize: 15 }}>{app.job_title || "Untitled Position"}</strong>
                  <div style={{ fontSize: 13, color: "#64748b" }}>
                    {app.company || app.job_url}
                    {app.confirmation_ref ? ` • Ref: ${app.confirmation_ref}` : ""}
                    {app.submitted_at ? ` • Submitted: ${new Date(app.submitted_at).toLocaleDateString()}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app.id, e.target.value as ApplicationStatus)}
                    style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(app.id)}
                    style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
