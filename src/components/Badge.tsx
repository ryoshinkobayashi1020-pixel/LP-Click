import clsx from "clsx";
import { DESTINATION_TYPE_LABELS, type DestinationType } from "@/lib/types";

export function Badge({
  children,
  tone = "slate",
}: {
  children: React.ReactNode;
  tone?: "slate" | "emerald" | "amber" | "sky" | "violet";
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        tone === "slate" && "bg-slate-100 text-slate-600",
        tone === "emerald" && "bg-emerald-100 text-emerald-700",
        tone === "amber" && "bg-amber-100 text-amber-700",
        tone === "sky" && "bg-sky-100 text-sky-700",
        tone === "violet" && "bg-violet-100 text-violet-700"
      )}
    >
      {children}
    </span>
  );
}

export function PublishedBadge({ published }: { published: boolean }) {
  return published ? <Badge tone="emerald">公開中</Badge> : <Badge tone="amber">非公開</Badge>;
}

const DESTINATION_TYPE_TONE: Record<DestinationType, "emerald" | "violet" | "sky"> = {
  line: "emerald",
  affiliate: "violet",
  other: "sky",
};

export function DestinationTypeBadge({ type }: { type: DestinationType }) {
  return <Badge tone={DESTINATION_TYPE_TONE[type]}>{DESTINATION_TYPE_LABELS[type]}</Badge>;
}
