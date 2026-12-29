import { useEffect, useState } from "react";
import { Download, ShieldCheck, Trash2, UserCheck } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { lockVault } from "../crypto/vault";
import {
  type ActiveSession,
  deleteAccount,
  exportAccountData,
  fetchActiveSessions,
  fetchSecurityEvents,
  fetchSecurityStatus,
  revokeOtherSessions,
  type SecurityEvent,
  type SecurityStatus,
  type User,
} from "../services/auth";

interface SettingsProps {
  user: User;
  onLogout: () => void;
}

export function Settings({ user, onLogout }: SettingsProps) {
  const [secStatus, setSecStatus] = useState<SecurityStatus | null>(null);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchSecurityStatus().then(setSecStatus).catch(() => {});
    fetchActiveSessions().then(setSessions).catch(() => {});
    fetchSecurityEvents().then(setEvents).catch(() => {});
  }, []);

  async function handleExport() {
    const data = await exportAccountData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "applyshield-account-export.json";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Account export downloaded (vault contents remain encrypted).");
  }

  async function handleRevokeOthers() {
    const res = await revokeOtherSessions();
    const updated = await fetchActiveSessions();
    setSessions(updated);
    setNotice(`Revoked ${res.revoked_count} other session(s).`);
  }

  async function handleDelete() {
    if (!window.confirm("Permanently delete your ApplyShield account and all encrypted data?")) {
      return;
    }
    lockVault();
    await deleteAccount();
    onLogout();
  }

  return (
    <AppShell title="Settings" user={user} onLogout={onLogout}>
      <div className="space-y-6">
        {notice && (
          <div className="rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E]">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Account Info */}
          <section className="saas-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#3B82F6]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">Account Profile</h2>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-[#94A3B8]">Email</span>
                <span className="text-[#F8FAFC] font-medium">{user.email}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-[#94A3B8]">Account ID</span>
                <span className="text-xs font-mono text-[#94A3B8]">{user.id}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#94A3B8]">Member Since</span>
                <span className="text-[#F8FAFC]">{new Date(user.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </section>

          {/* Security Posture */}
          <section className="saas-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">Security Configuration</h2>
            </div>
            {secStatus && (
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-[#94A3B8]">Data Encryption</span>
                  <span className="text-[#F8FAFC]">{secStatus.data_encryption}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-[#94A3B8]">Key Derivation</span>
                  <span className="text-[#F8FAFC]">{secStatus.key_derivation}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-800">
                  <span className="text-[#94A3B8]">Session Cookie</span>
                  <span className="text-[#F8FAFC]">{secStatus.session_cookie_policy}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#94A3B8]">Sensitive Logging</span>
                  <span className="text-[#22C55E] font-medium">{secStatus.sensitive_data_logging}</span>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Session Management & Data Controls */}
        <section className="saas-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">Active Sessions ({sessions.length})</h2>
              <p className="text-xs text-[#94A3B8]">Manage active browser sessions and account data</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleRevokeOthers} className="saas-btn-secondary text-xs py-2">
                Revoke Other Sessions
              </button>
              <button type="button" onClick={handleExport} className="saas-btn-secondary text-xs py-2">
                <Download className="h-3.5 w-3.5" />
                <span>Export Data</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 px-3 py-2 text-xs font-medium text-red-400 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Account</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-800/80 text-xs">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2.5">
                <span className="text-[#F8FAFC]">
                  Session {s.id.slice(0, 8)} {s.is_current && <strong className="text-[#22C55E]">(Current)</strong>}
                </span>
                <span className="text-[#94A3B8]">
                  Expires {new Date(s.expires_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Audit Log */}
        <section className="saas-card p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Security Audit Log</h2>
          {events.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No audit events recorded.</p>
          ) : (
            <div className="divide-y divide-slate-800/80 text-xs">
              {events.slice(0, 12).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-[#F8FAFC]">{ev.event_type}</span>
                  <span className="text-[#94A3B8]">{new Date(ev.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
