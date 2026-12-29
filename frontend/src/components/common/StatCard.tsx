import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  accent?: "blue" | "green" | "slate";
}

export function StatCard({ label, value, sublabel, icon: Icon, accent = "blue" }: StatCardProps) {
  const iconColors = {
    blue: "bg-[#3B82F6]/15 text-[#3B82F6] border-[#3B82F6]/30",
    green: "bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30",
    slate: "bg-slate-700/40 text-[#94A3B8] border-slate-700/60",
  };

  return (
    <div className="saas-card p-5 flex items-start justify-between gap-4 hover:border-slate-700 transition">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[#94A3B8]">{label}</p>
        <p className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">{value}</p>
        {sublabel && <p className="text-xs text-[#94A3B8]">{sublabel}</p>}
      </div>
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconColors[accent]}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}
