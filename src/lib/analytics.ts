import type { AccessLog, ClickLog } from "./types";

export type PeriodStats = {
  today: number;
  week: number;
  month: number;
  year: number;
  total: number;
};

function startOfDay(d: Date) {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

function startOfWeek(d: Date) {
  // Week starts Monday
  const r = startOfDay(d);
  const day = r.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  r.setDate(r.getDate() + diff);
  return r;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function startOfYear(d: Date) {
  return new Date(d.getFullYear(), 0, 1);
}

export function computePeriodStats(
  logs: Array<{ timestamp: string }>,
  now: Date = new Date()
): PeriodStats {
  const dayStart = startOfDay(now).getTime();
  const weekStart = startOfWeek(now).getTime();
  const monthStart = startOfMonth(now).getTime();
  const yearStart = startOfYear(now).getTime();

  let today = 0;
  let week = 0;
  let month = 0;
  let year = 0;
  let total = 0;

  for (const log of logs) {
    const t = new Date(log.timestamp).getTime();
    total++;
    if (t >= yearStart) year++;
    if (t >= monthStart) month++;
    if (t >= weekStart) week++;
    if (t >= dayStart) today++;
  }

  return { today, week, month, year, total };
}

export function cvRate(clicks: number, accesses: number): number {
  if (accesses === 0) return 0;
  return clicks / accesses;
}

export function formatCvRate(clicks: number, accesses: number): string {
  return `${(cvRate(clicks, accesses) * 100).toFixed(1)}%`;
}

export function lastTimestamp(logs: Array<{ timestamp: string }>): string | null {
  if (logs.length === 0) return null;
  return logs.reduce((latest, l) => (l.timestamp > latest ? l.timestamp : latest), logs[0].timestamp);
}

export function byHourOfDay(logs: Array<{ timestamp: string }>): number[] {
  const buckets = new Array(24).fill(0);
  for (const log of logs) {
    const h = new Date(log.timestamp).getHours();
    buckets[h]++;
  }
  return buckets;
}

export const DOW_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

export function byDayOfWeek(logs: Array<{ timestamp: string }>): number[] {
  const buckets = new Array(7).fill(0);
  for (const log of logs) {
    const d = new Date(log.timestamp).getDay();
    buckets[d]++;
  }
  return buckets;
}

export type Granularity = "day" | "week" | "month" | "year";

export function groupByPeriod(
  logs: Array<{ timestamp: string }>,
  granularity: Granularity
): Map<string, number> {
  const map = new Map<string, number>();
  for (const log of logs) {
    const d = new Date(log.timestamp);
    let key: string;
    if (granularity === "week") {
      const w = startOfWeek(d);
      key = `${w.getFullYear()}-${String(w.getMonth() + 1).padStart(2, "0")}-${String(w.getDate()).padStart(2, "0")}`;
    } else if (granularity === "day") {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (granularity === "month") {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    } else {
      key = `${d.getFullYear()}`;
    }
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

export function combineSeries(
  accessMap: Map<string, number>,
  clickMap: Map<string, number>,
  lastN: number
): Array<{ key: string; access: number; click: number; cv: number }> {
  const keys = Array.from(new Set([...accessMap.keys(), ...clickMap.keys()])).sort();
  const trimmed = keys.slice(-lastN);
  return trimmed.map((key) => {
    const access = accessMap.get(key) ?? 0;
    const click = clickMap.get(key) ?? 0;
    return { key, access, click, cv: cvRate(click, access) * 100 };
  });
}

export function filterByLp<T extends { lpId: string }>(logs: T[], lpId: string | null): T[] {
  if (!lpId) return logs;
  return logs.filter((l) => l.lpId === lpId);
}

export function filterByLpIds<T extends { lpId: string }>(logs: T[], lpIds: Set<string> | null): T[] {
  if (!lpIds) return logs;
  return logs.filter((l) => lpIds.has(l.lpId));
}

export type { AccessLog, ClickLog };
