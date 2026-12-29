interface StatusBadgeProps {
  status: string;
}

const BADGE_STYLES: Record<string, string> = {
  Draft: "bg-slate-700/50 text-slate-300 border-slate-600/60",
  Applied: "bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30",
  Interview: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  Offer: "bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30",
  Rejected: "bg-red-500/15 text-red-400 border-red-500/30",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const cls = BADGE_STYLES[status] ?? BADGE_STYLES.Draft;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {status}
    </span>
  );
}
