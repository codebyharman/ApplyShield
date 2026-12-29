import {
  Bot,
  Briefcase,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import type { User } from "../../services/auth";

interface SidebarProps {
  user: User;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard },
  { label: "Job Analyzer", to: "/jobs", icon: Briefcase },
  { label: "Resume Matcher", to: "/matcher", icon: Sparkles },
  { label: "Application Tracker", to: "/applications", icon: ClipboardList },
  { label: "AI Assistant", to: "/assistant", icon: Bot },
  { label: "My Resume", to: "/resumes", icon: FileText },
  { label: "Secure Vault", to: "/vault", icon: Lock },
  { label: "Settings", to: "/settings", icon: Settings },
];

export function Sidebar({ user, onLogout, mobileOpen, onCloseMobile }: SidebarProps) {
  const initials = user.email.slice(0, 2).toUpperCase();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0D1422] border-r border-slate-800/80 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
          <NavLink to="/dashboard" className="flex items-center gap-2.5 text-[#F8FAFC] no-underline" onClick={onCloseMobile}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30">
              <ShieldCheck className="h-5 w-5 text-[#3B82F6]" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-[#F8FAFC]">ApplyShield</div>
              <div className="text-[11px] text-[#94A3B8]">Zero-Knowledge AI</div>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F8FAFC] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Main Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-[#3B82F6]/15 text-[#F8FAFC] border border-[#3B82F6]/30"
                    : "text-[#94A3B8] hover:bg-[#172235] hover:text-[#F8FAFC] border border-transparent"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800/80 p-3.5">
          <div className="flex items-center gap-3 rounded-xl bg-[#172235] p-3 border border-slate-800/80">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6]/20 text-xs font-semibold text-[#3B82F6]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-[#F8FAFC]">{user.email}</div>
              <div className="text-[11px] text-[#22C55E]">Encrypted Account</div>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <NavLink
              to="/settings"
              onClick={onCloseMobile}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-[#172235] hover:bg-[#1E293B] py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Account</span>
            </NavLink>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-[#172235] hover:bg-red-500/15 py-2 text-xs font-medium text-[#94A3B8] hover:text-red-400 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
