import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Bot,
  Briefcase,
  CalendarCheck,
  ClipboardList,
  Database,
  Lock,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { StatCard } from "../components/common/StatCard";
import { StatusBadge } from "../components/common/StatusBadge";
import { AppShell } from "../components/layout/AppShell";
import { isVaultUnlocked } from "../crypto/vault";
import { api } from "../services/api";
import {
  type ApplicationAnalytics,
  type ApplicationRecord,
  getApplicationAnalytics,
  listApplications,
} from "../services/applicationsApi";
import {
  fetchSecurityEvents,
  fetchSecurityStatus,
  type SecurityEvent,
  type SecurityStatus,
  type User,
} from "../services/auth";
import { listJobs, type SavedJob } from "../services/jobsApi";

interface HealthResponse {
  status: string;
  database: string;
}

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

export function Dashboard({ user, onLogout }: DashboardProps) {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [analytics, setAnalytics] = useState<ApplicationAnalytics | null>(null);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [secStatus, setSecStatus] = useState<SecurityStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get<HealthResponse>("/health").then((r) => setHealth(r.data)),
      listJobs().then(setJobs),
      getApplicationAnalytics().then(setAnalytics),
      listApplications().then(setApplications),
      fetchSecurityEvents().then(setEvents),
      fetchSecurityStatus().then(setSecStatus),
    ]).finally(() => setLoading(false));
  }, []);

  const avgMatchScore = useMemo(() => {
    const scores = events
      .filter((e) => e.event_type === "RESUME_MATCHED")
      .map((e) => Number(e.event_metadata?.overall_score))
      .filter((n) => Number.isFinite(n));
    if (scores.length === 0) return "—";
    const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    return `${avg.toFixed(1)}%`;
  }, [events]);

  const activityBuckets = useMemo(() => {
    const days: Array<{ label: string; iso: string; count: number }> = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: "short" });
      days.push({ label, iso, count: 0 });
    }
    for (const app of applications) {
      const dateStr = (app.submitted_at || app.created_at).slice(0, 10);
      const bucket = days.find((b) => b.iso === dateStr);
      if (bucket) bucket.count += 1;
    }
    const maxCount = Math.max(1, ...days.map((d) => d.count));
    return days.map((d) => ({ ...d, heightPct: Math.round((d.count / maxCount) * 100) }));
  }, [applications]);

  const statusDistribution = useMemo(() => {
    if (!analytics) return [];
    const total = Math.max(1, analytics.total);
    return [
      { label: "Draft", count: analytics.draft, color: "bg-slate-400" },
      { label: "Applied", count: analytics.applied, color: "bg-[#3B82F6]" },
      { label: "Interview", count: analytics.interview, color: "bg-amber-400" },
      { label: "Offer", count: analytics.offer, color: "bg-[#22C55E]" },
      { label: "Rejected", count: analytics.rejected, color: "bg-red-400" },
    ].map((item) => ({
      ...item,
      pct: analytics.total === 0 ? 0 : Math.round((item.count / total) * 100),
    }));
  }, [analytics]);

  const vaultUnlocked = isVaultUnlocked();

  return (
    <AppShell title="Overview" user={user} onLogout={onLogout}>
      <div className="space-y-6">
        {/* Top Metrics */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Jobs Analyzed"
            value={loading ? "..." : jobs.length}
            sublabel="Saved job descriptions"
            icon={Briefcase}
            accent="blue"
          />
          <StatCard
            label="Applications Tracked"
            value={loading ? "..." : (analytics?.total ?? 0)}
            sublabel={`${analytics?.applied_today ?? 0} submitted today`}
            icon={ClipboardList}
            accent="blue"
          />
          <StatCard
            label="Interviews"
            value={loading ? "..." : (analytics?.interview ?? 0)}
            sublabel={`${analytics?.offer ?? 0} offer(s) received`}
            icon={CalendarCheck}
            accent="green"
          />
          <StatCard
            label="Avg Resume Match"
            value={loading ? "..." : avgMatchScore}
            sublabel="Based on local match runs"
            icon={Sparkles}
            accent="green"
          />
        </section>

        {/* Charts Row */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Activity Chart */}
          <div className="saas-card p-5 lg:col-span-2 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[#F8FAFC]">Application Activity (Last 7 Days)</h2>
                <p className="text-xs text-[#94A3B8]">Daily tracked applications from your database</p>
              </div>
              <Link to="/applications" className="text-xs text-[#3B82F6] hover:underline flex items-center gap-1">
                <span>Tracker</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
              {activityBuckets.map((day) => (
                <div key={day.iso} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-medium text-[#94A3B8]">{day.count}</span>
                  <div className="w-full max-w-[38px] flex-1 flex items-end rounded-lg bg-[#101827] p-1">
                    <div
                      className="w-full rounded-md bg-[#3B82F6] transition-all duration-300"
                      style={{ height: `${day.count === 0 ? 6 : Math.max(14, day.heightPct)}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#94A3B8]">{day.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Status Distribution */}
          <div className="saas-card p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Status Distribution</h2>
              <p className="text-xs text-[#94A3B8]">Pipeline breakdown across all applications</p>
            </div>

            <div className="space-y-3">
              {statusDistribution.map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F8FAFC]">{item.label}</span>
                    <span className="text-[#94A3B8]">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#101827] overflow-hidden">
                    <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quick Actions + Security Status */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="saas-card p-5 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Quick Actions</h2>
              <span className="text-xs text-[#94A3B8]">Core ApplyShield workflows</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                to="/jobs"
                className="saas-card-elevated p-4 hover:border-[#3B82F6]/50 transition flex items-start gap-3"
              >
                <div className="rounded-xl bg-[#3B82F6]/15 p-2.5 text-[#3B82F6]">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-[#F8FAFC]">Analyze Job URL</div>
                  <p className="text-xs text-[#94A3B8] mt-0.5">Extract skills &amp; requirements safely</p>
                </div>
              </Link>

              <Link
                to="/matcher"
                className="saas-card-elevated p-4 hover:border-[#22C55E]/50 transition flex items-start gap-3"
              >
                <div className="rounded-xl bg-[#22C55E]/15 p-2.5 text-[#22C55E]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-[#F8FAFC]">Match Resume</div>
                  <p className="text-xs text-[#94A3B8] mt-0.5">Local PDF extraction &amp; skill scoring</p>
                </div>
              </Link>

              <Link
                to="/assistant"
                className="saas-card-elevated p-4 hover:border-[#3B82F6]/50 transition flex items-start gap-3"
              >
                <div className="rounded-xl bg-[#3B82F6]/15 p-2.5 text-[#3B82F6]">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-[#F8FAFC]">AI Answer Assistant</div>
                  <p className="text-xs text-[#94A3B8] mt-0.5">Profile-grounded editable drafts</p>
                </div>
              </Link>

              <Link
                to="/vault"
                className="saas-card-elevated p-4 hover:border-[#22C55E]/50 transition flex items-start gap-3"
              >
                <div className="rounded-xl bg-[#22C55E]/15 p-2.5 text-[#22C55E]">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-[#F8FAFC]">Secure Vault</div>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Status: {vaultUnlocked ? "Unlocked in memory" : "Locked"}
                  </p>
                </div>
              </Link>
            </div>
          </div>

          {/* Security Status */}
          <div className="saas-card p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
                <h2 className="text-sm font-semibold text-[#F8FAFC]">Security Status</h2>
              </div>
              <Link to="/settings" className="text-xs text-[#3B82F6] hover:underline">
                Manage
              </Link>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                <span className="flex items-center gap-2 text-[#94A3B8]">
                  <Server className="h-3.5 w-3.5" /> FastAPI Backend
                </span>
                <span className={health?.status === "healthy" ? "text-[#22C55E] font-medium" : "text-red-400"}>
                  {health?.status ?? "checking"}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                <span className="flex items-center gap-2 text-[#94A3B8]">
                  <Database className="h-3.5 w-3.5" /> PostgreSQL
                </span>
                <span className={health?.database === "connected" ? "text-[#22C55E] font-medium" : "text-amber-400"}>
                  {health?.database ?? "checking"}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                <span className="text-[#94A3B8]">Encryption</span>
                <span className="text-[#F8FAFC] font-medium">
                  {secStatus?.data_encryption ?? "AES-256-GCM"}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#94A3B8]">Sensitive Logging</span>
                <span className="text-[#22C55E] font-medium">
                  {secStatus?.sensitive_data_logging ?? "Disabled"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Applications Table */}
        <section className="saas-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Recent Applications</h2>
              <p className="text-xs text-[#94A3B8]">Latest records from your Application Tracker</p>
            </div>
            <Link to="/applications" className="text-xs text-[#3B82F6] hover:underline">
              View all applications
            </Link>
          </div>

          {applications.length === 0 ? (
            <div className="rounded-xl bg-[#101827] border border-slate-800/80 p-6 text-center">
              <p className="text-sm text-[#94A3B8]">No applications tracked yet.</p>
              <Link to="/jobs" className="mt-2 inline-block text-xs font-medium text-[#3B82F6] hover:underline">
                Analyze a job to get started
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-[#94A3B8]">
                    <th className="pb-3 font-medium">Position</th>
                    <th className="pb-3 font-medium">Company</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {applications.slice(0, 5).map((app) => (
                    <tr key={app.id} className="hover:bg-[#1E293B]/40 transition">
                      <td className="py-3 pr-4 font-medium text-[#F8FAFC]">
                        {app.job_title || "Untitled Position"}
                      </td>
                      <td className="py-3 pr-4 text-[#94A3B8]">{app.company || app.job_url || "—"}</td>
                      <td className="py-3 pr-4 text-xs text-[#94A3B8]">
                        {new Date(app.submitted_at || app.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={app.status} />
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
