export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const h = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const s = String(d.getSeconds()).padStart(2, "0");
  return `${y}/${mo}/${day} ${h}:${mi}:${s}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}/${mo}/${day}`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("ja-JP");
}

export function periodKeyLabel(key: string, granularity: "day" | "week" | "month" | "year"): string {
  if (granularity === "year") return `${key}年`;
  if (granularity === "month") {
    const [y, m] = key.split("-");
    return `${y}/${m}`;
  }
  if (granularity === "week") {
    const [y, m, d] = key.split("-").map(Number);
    const start = new Date(y, m - 1, d);
    const end = new Date(y, m - 1, d + 6);
    const fmt = (dt: Date) => `${dt.getMonth() + 1}/${dt.getDate()}`;
    return `${fmt(start)}〜${fmt(end)}`;
  }
  const [, m, d] = key.split("-");
  return `${m}/${d}`;
}
