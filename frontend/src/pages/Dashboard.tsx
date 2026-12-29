import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Database, Server, Lock, LogOut, Briefcase, ClipboardList } from "lucide-react";
import { lockVault } from "../crypto/vault";
import { api } from "../services/api";
import {
  deleteAccount,
  exportAccountData,
  fetchActiveSessions,
  fetchSecurityEvents,
  fetchSecurityStatus,
  logoutUser,
  revokeOtherSessions,
  type ActiveSession,
  type SecurityEvent,
  type SecurityStatus,
  type User,
} from "../services/auth";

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
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [secStatus, setSecStatus] = useState<SecurityStatus | null>(null);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [secNotice, setSecNotice] = useState<string | null>(null);

  useEffect(() => {
    api.get<HealthResponse>("/health").then((res) => setHealth(res.data)).catch(() => {});
    fetchSecurityEvents().then(setEvents).catch(() => {});
    fetchSecurityStatus().then(setSecStatus).catch(() => {});
    fetchActiveSessions().then(setSessions).catch(() => {});
  }, []);

  async function handleExportData() {
    const data = await exportAccountData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "applyshield-account-export.json";
    a.click();
    URL.revokeObjectURL(url);
    setSecNotice("Encrypted account export downloaded.");
  }

  async function handleRevokeOtherSessions() {
    const res = await revokeOtherSessions();
    const updated = await fetchActiveSessions();
    setSessions(updated);
    setSecNotice(`Revoked ${res.revoked_count} other session(s).`);
  }

  async function handleDeleteAccount() {
    if (!window.confirm("Permanently delete your ApplyShield account and all encrypted data?")) {
      return;
    }
    lockVault();
    await deleteAccount();
    onLogout();
  }

  async function handleLogout() {
    lockVault();
    await logoutUser();
    onLogout();
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 760, margin: "40px auto", padding: "0 20px" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <ShieldCheck size={32} color="#16a34a" />
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>ApplyShield Dashboard</h1>
            <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>Signed in as {user.email}</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link
            to="/applications"
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, background: "#0f172a", color: "#fff", textDecoration: "none", fontSize: 14 }}
          >
            <ClipboardList size={16} />
            <span>Tracker</span>
          </Link>
          <Link
            to="/jobs"
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, background: "#2563eb", color: "#fff", textDecoration: "none", fontSize: 14 }}
          >
            <Briefcase size={16} />
            <span>Job Analyzer</span>
          </Link>
          <Link
            to="/vault"
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, background: "#16a34a", color: "#fff", textDecoration: "none", fontSize: 14 }}
          >
            <Lock size={16} />
            <span>Open Vault</span>
          </Link>
          <button
            onClick={handleLogout}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <div style={{ display: "grid", gap: 12, marginBottom: 28 }}>
        <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 14, display: "flex", justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}><Server size={18} /> FastAPI Backend</span>
          <strong style={{ color: health?.status === "healthy" ? "#16a34a" : "#dc2626" }}>{health?.status ?? "checking..."}</strong>
        </div>
        <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 14, display: "flex", justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}><Database size={18} /> PostgreSQL Database</span>
          <strong style={{ color: health?.database === "connected" ? "#16a34a" : "#d97706" }}>{health?.database ?? "checking..."}</strong>
        </div>
        <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 14, display: "flex", justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}><Lock size={18} /> Authentication</span>
          <strong>Argon2id + HTTP-Only Session Cookie</strong>
        </div>
      </div>

      {secStatus && (
        <section style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 16, marginBottom: 20 }}>
          <h2 style={{ marginTop: 0, fontSize: 16 }}>Security Center</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
            <div><strong>Data Encryption:</strong> {secStatus.data_encryption}</div>
            <div><strong>Key Derivation:</strong> {secStatus.key_derivation}</div>
            <div><strong>Key Separation:</strong> {secStatus.key_separation}</div>
            <div><strong>Sensitive Logging:</strong> {secStatus.sensitive_data_logging}</div>
            <div><strong>Session Policy:</strong> {secStatus.session_cookie_policy}</div>
            <div><strong>Session Expiry:</strong> {secStatus.session_expiry_minutes} min</div>
          </div>
          <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 13, color: "#475569" }}>Active sessions: {sessions.length}</span>
            <button type="button" onClick={handleRevokeOtherSessions} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontSize: 12 }}>
              Revoke Other Sessions
            </button>
            <button type="button" onClick={handleExportData} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontSize: 12 }}>
              Export Account Data
            </button>
            <button type="button" onClick={handleDeleteAccount} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer", fontSize: 12 }}>
              Delete Account
            </button>
          </div>
          {secNotice && <p style={{ margin: "8px 0 0", fontSize: 12, color: "#166534" }}>{secNotice}</p>}
        </section>
      )}

      <section style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Recent Security Events</h2>
        {events.length === 0 ? (
          <p style={{ margin: 0, color: "#64748b", fontSize: 14 }}>No security events recorded yet.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, display: "grid", gap: 6 }}>
            {events.map((ev) => (
              <li key={ev.id}>
                <strong>{ev.event_type}</strong> — {new Date(ev.created_at).toLocaleString()}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
