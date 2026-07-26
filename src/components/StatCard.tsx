import type { LucideIcon } from "lucide-react";
import clsx from "clsx";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: "default" | "emerald" | "sky";
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-start justify-between">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
      </div>
      {Icon && (
        <div
          className={clsx(
            "rounded-lg p-2",
            tone === "emerald" && "bg-emerald-50 text-emerald-600",
            tone === "sky" && "bg-sky-50 text-sky-600",
            tone === "default" && "bg-slate-100 text-slate-500"
          )}
        >
          <Icon size={18} strokeWidth={2} />
        </div>
      )}
    </div>
  );
}

export function StatRow({
  title,
  stats,
}: {
  title: string;
  stats: { label: string; value: string }[];
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
        <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
      </div>
      <div className="grid grid-cols-5 divide-x divide-slate-100">
        {stats.map((s) => (
          <div key={s.label} className="px-3 py-3 text-center">
            <p className="text-[11px] text-slate-500">{s.label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
