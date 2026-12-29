import { type ReactNode, useState } from "react";
import type { User } from "../../services/auth";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

interface AppShellProps {
  title: string;
  user: User;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({ title, user, onLogout, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#101827] text-[#F8FAFC]">
      <Sidebar
        user={user}
        onLogout={onLogout}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex flex-1 flex-col min-w-0">
        <Header
          title={title}
          user={user}
          onLogout={onLogout}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
