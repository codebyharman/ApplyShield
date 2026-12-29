import { type FormEvent, useEffect, useState } from "react";
import { Bell, ChevronDown, Lock, Menu, Plus, Search, Settings, LogOut, Unlock } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { isVaultUnlocked } from "../../crypto/vault";
import { fetchSecurityEvents, type SecurityEvent, type User } from "../../services/auth";

interface HeaderProps {
  title: string;
  user: User;
  onLogout: () => void;
  onOpenMobileMenu: () => void;
}

export function Header({ title, user, onLogout, onOpenMobileMenu }: HeaderProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [events, setEvents] = useState<SecurityEvent[]>([]);

  const displayName = user.email.split("@")[0];
  const vaultUnlocked = isVaultUnlocked();

  useEffect(() => {
    fetchSecurityEvents()
      .then((list) => setEvents(list.slice(0, 5)))
      .catch(() => {});
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/applications?q=${encodeURIComponent(q)}`);
    setSearchQuery("");
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#101827]/95 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-xl p-2 text-[#94A3B8] hover:bg-[#172235] hover:text-[#F8FAFC] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-base sm:text-lg font-semibold text-[#F8FAFC]">{title}</h1>
          <p className="hidden sm:block text-xs text-[#94A3B8]">
            Welcome back, <span className="text-[#F8FAFC]">{displayName}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <form onSubmit={handleSearch} className="hidden md:flex items-center relative w-56 lg:w-72">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tracked applications..."
            aria-label="Search tracked applications"
            className="w-full rounded-xl bg-[#172235] border border-slate-800 pl-9 pr-3 py-2 text-xs text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#3B82F6]"
          />
        </form>

        <Link to="/jobs" className="saas-btn-primary text-xs sm:text-sm py-2 px-3 sm:px-3.5">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Analyze New Job</span>
          <span className="sm:hidden">Analyze</span>
        </Link>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowProfileMenu(false);
            }}
            aria-label="Notifications"
            className="relative rounded-xl bg-[#172235] border border-slate-800 p-2 text-[#94A3B8] hover:text-[#F8FAFC] transition cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {events.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#3B82F6]" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-72 saas-card-elevated p-3 z-30">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700/60">
                <span className="text-xs font-semibold text-[#F8FAFC]">Recent Security Activity</span>
                <Link
                  to="/settings"
                  onClick={() => setShowNotifications(false)}
                  className="text-[11px] text-[#3B82F6] hover:underline"
                >
                  View all
                </Link>
              </div>
              {events.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-2">No recent events.</p>
              ) : (
                <ul className="space-y-2">
                  {events.map((ev) => (
                    <li key={ev.id} className="text-xs flex items-center justify-between gap-2">
                      <span className="font-medium text-[#F8FAFC] truncate">{ev.event_type}</span>
                      <span className="text-[11px] text-[#94A3B8] shrink-0">
                        {new Date(ev.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu((prev) => !prev);
              setShowNotifications(false);
            }}
            aria-label="Profile menu"
            className="flex items-center gap-2 rounded-xl bg-[#172235] border border-slate-800 px-2.5 py-1.5 text-xs text-[#F8FAFC] hover:bg-[#1E293B] transition cursor-pointer"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#3B82F6]/20 text-[11px] font-semibold text-[#3B82F6]">
              {user.email.slice(0, 2).toUpperCase()}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 saas-card-elevated p-2 z-30 space-y-1">
              <div className="px-2.5 py-2 border-b border-slate-700/60">
                <div className="truncate text-xs font-medium text-[#F8FAFC]">{user.email}</div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                  {vaultUnlocked ? (
                    <>
                      <Unlock className="h-3 w-3 text-[#22C55E]" />
                      <span className="text-[#22C55E]">Vault Unlocked</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3 text-[#94A3B8]" />
                      <span className="text-[#94A3B8]">Vault Locked</span>
                    </>
                  )}
                </div>
              </div>
              <Link
                to="/vault"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#F8FAFC] hover:bg-slate-700/50"
              >
                <Lock className="h-3.5 w-3.5 text-[#94A3B8]" />
                <span>Secure Vault</span>
              </Link>
              <Link
                to="/settings"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#F8FAFC] hover:bg-slate-700/50"
              >
                <Settings className="h-3.5 w-3.5 text-[#94A3B8]" />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-red-400 hover:bg-red-500/15 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
