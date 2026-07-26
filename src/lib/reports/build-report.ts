import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { combineSeries, cvRate, groupByPeriod, type Granularity } from "@/lib/analytics";
import { periodKeyLabel } from "@/lib/format";

export type ReportPeriod = "weekly" | "monthly";

export type ReportRow = { key: string; label: string; access: number; click: number; cvRate: number };
export type ReportLpBreakdown = { lpId: string; lpName: string; access: number; click: number; cvRate: number };

export type ReportData = {
  product: { id: string; name: string; category: string };
  period: ReportPeriod;
  rangeCount: number;
  rows: ReportRow[];
  lpBreakdown: ReportLpBreakdown[];
  generatedAt: string;
};

export type ReportError = { status: number; message: string };

const PERIOD_CONFIG: Record<ReportPeriod, { granularity: Granularity; defaultCount: number; maxCount: number }> = {
  weekly: { granularity: "week", defaultCount: 12, maxCount: 52 },
  monthly: { granularity: "month", defaultCount: 12, maxCount: 36 },
};

function computeSinceDate(period: ReportPeriod, count: number, now: Date): Date {
  if (period === "weekly") {
    const d = new Date(now);
    d.setDate(d.getDate() - count * 7);
    return d;
  }
  return new Date(now.getFullYear(), now.getMonth() - count, 1);
}

export function resolveReportPeriod(value: string | null): ReportPeriod {
  return value === "monthly" ? "monthly" : "weekly";
}

export function resolveReportCount(period: ReportPeriod, requested: string | null): number {
  const config = PERIOD_CONFIG[period];
  const requestedCount = Number(requested);
  if (Number.isFinite(requestedCount) && requestedCount > 0) {
    return Math.min(Math.floor(requestedCount), config.maxCount);
  }
  return config.defaultCount;
}

// プロダクトの週次・月次レポートデータを集計する。認証済みユーザーのSupabaseクライアントを
// 渡すことで、RLSにより自社のデータのみが対象になる。/api/reports と /api/reports/.../pdf の
// 両方から共有される。
export async function buildReportData(
  supabase: SupabaseClient<Database>,
  productId: string,
  period: ReportPeriod,
  count: number
): Promise<ReportData | ReportError> {
  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, name, category")
    .eq("id", productId)
    .maybeSingle();
  if (productError || !product) {
    return { status: 404, message: "プロダクトが見つかりません。" };
  }

  const config = PERIOD_CONFIG[period];
  const now = new Date();
  const since = computeSinceDate(period, count, now).toISOString();

  const { data: lpRows, error: lpsError } = await supabase.from("lps").select("id, name").eq("product_id", productId);
  if (lpsError) {
    return { status: 500, message: lpsError.message };
  }
  const lpList = lpRows ?? [];
  const lpIds = lpList.map((lp) => lp.id);

  let accessLogs: { lpId: string; timestamp: string }[] = [];
  let clickLogs: { lpId: string; timestamp: string }[] = [];

  if (lpIds.length > 0) {
    const [accessRes, clickRes, sourceUrlsRes, destinationUrlsRes] = await Promise.all([
      supabase.from("access_logs").select("lp_id, occurred_at").in("lp_id", lpIds).gte("occurred_at", since),
      supabase.from("click_logs").select("lp_id, occurred_at").in("lp_id", lpIds).gte("occurred_at", since),
      supabase.from("source_urls").select("id, lp_id").in("lp_id", lpIds),
      supabase.from("destination_urls").select("id, lp_id").in("lp_id", lpIds),
    ]);

    accessLogs = (accessRes.data ?? []).map((r) => ({ lpId: r.lp_id, timestamp: r.occurred_at }));
    clickLogs = (clickRes.data ?? []).map((r) => ({ lpId: r.lp_id, timestamp: r.occurred_at }));

    const sourceUrlList = sourceUrlsRes.error ? [] : (sourceUrlsRes.data ?? []);
    const destinationUrlList = destinationUrlsRes.error ? [] : (destinationUrlsRes.data ?? []);
    const sourceIdToLp = new Map(sourceUrlList.map((r) => [r.id, r.lp_id]));
    const destinationIdToLp = new Map(destinationUrlList.map((r) => [r.id, r.lp_id]));
    const sourceUrlIds = sourceUrlList.map((r) => r.id);
    const destinationUrlIds = destinationUrlList.map((r) => r.id);

    const [sourceLogsRes, destinationLogsRes] = await Promise.all([
      sourceUrlIds.length > 0
        ? supabase.from("source_url_logs").select("source_url_id, occurred_at").in("source_url_id", sourceUrlIds).gte("occurred_at", since)
        : Promise.resolve({ data: [], error: null }),
      destinationUrlIds.length > 0
        ? supabase.from("destination_url_logs").select("destination_url_id, occurred_at").in("destination_url_id", destinationUrlIds).gte("occurred_at", since)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (!sourceLogsRes.error) {
      for (const row of sourceLogsRes.data ?? []) {
        const lpId = sourceIdToLp.get(row.source_url_id);
        if (lpId) accessLogs.push({ lpId, timestamp: row.occurred_at });
      }
    }
    if (!destinationLogsRes.error) {
      for (const row of destinationLogsRes.data ?? []) {
        const lpId = destinationIdToLp.get(row.destination_url_id);
        if (lpId) clickLogs.push({ lpId, timestamp: row.occurred_at });
      }
    }
  }

  const accessMap = groupByPeriod(accessLogs, config.granularity);
  const clickMap = groupByPeriod(clickLogs, config.granularity);
  const rows: ReportRow[] = combineSeries(accessMap, clickMap, count).map((row) => ({
    key: row.key,
    label: periodKeyLabel(row.key, config.granularity),
    access: row.access,
    click: row.click,
    cvRate: Number(row.cv.toFixed(1)),
  }));

  const lpBreakdown: ReportLpBreakdown[] = lpList
    .map((lp) => {
      const access = accessLogs.filter((l) => l.lpId === lp.id).length;
      const click = clickLogs.filter((l) => l.lpId === lp.id).length;
      return { lpId: lp.id, lpName: lp.name, access, click, cvRate: Number((cvRate(click, access) * 100).toFixed(1)) };
    })
    .sort((a, b) => b.access - a.access);

  return {
    product: { id: product.id, name: product.name, category: product.category },
    period,
    rangeCount: count,
    rows,
    lpBreakdown,
    generatedAt: now.toISOString(),
  };
}

export function isReportError(value: ReportData | ReportError): value is ReportError {
  return "status" in value;
}
