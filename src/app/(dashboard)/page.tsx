"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useData } from "@/lib/data-context";
import { computePeriodStats, combineSeries, filterByLpIds, formatCvRate, groupByPeriod } from "@/lib/analytics";
import { buildProductRows } from "@/lib/product-rows";
import { formatNumber, periodKeyLabel } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { StatRow } from "@/components/StatCard";

export default function DashboardPage() {
  const { products, lps, accessLogs, clickLogs } = useData();
  const [selectedProduct, setSelectedProduct] = useState<string>("all");

  const scopedLps = useMemo(
    () => (selectedProduct === "all" ? lps : lps.filter((lp) => lp.productId === selectedProduct)),
    [lps, selectedProduct]
  );
  const scopedLpIds = useMemo(() => new Set(scopedLps.map((lp) => lp.id)), [scopedLps]);

  const scopedAccess = useMemo(
    () => (selectedProduct === "all" ? accessLogs : filterByLpIds(accessLogs, scopedLpIds)),
    [accessLogs, selectedProduct, scopedLpIds]
  );
  const scopedClicks = useMemo(
    () => (selectedProduct === "all" ? clickLogs : filterByLpIds(clickLogs, scopedLpIds)),
    [clickLogs, selectedProduct, scopedLpIds]
  );

  const accessStats = useMemo(() => computePeriodStats(scopedAccess), [scopedAccess]);
  const clickStats = useMemo(() => computePeriodStats(scopedClicks), [scopedClicks]);

  const trend = useMemo(() => {
    const accessMap = groupByPeriod(scopedAccess, "day");
    const clickMap = groupByPeriod(scopedClicks, "day");
    return combineSeries(accessMap, clickMap, 30).map((row) => ({
      ...row,
      label: periodKeyLabel(row.key, "day"),
    }));
  }, [scopedAccess, scopedClicks]);

  const lpRanking = useMemo(() => {
    return scopedLps
      .map((lp) => {
        const lpAccess = scopedAccess.filter((a) => a.lpId === lp.id);
        const lpClicks = scopedClicks.filter((c) => c.lpId === lp.id);
        const stats = computePeriodStats(lpAccess);
        const clickStatsForLp = computePeriodStats(lpClicks);
        return { lp, stats, clickStatsForLp };
      })
      .sort((a, b) => b.stats.today - a.stats.today)
      .slice(0, 5);
  }, [scopedLps, scopedAccess, scopedClicks]);

  const productRanking = useMemo(
    () =>
      buildProductRows(products, lps, accessLogs, clickLogs)
        .sort((a, b) => b.access.today - a.access.today)
        .slice(0, 5),
    [products, lps, accessLogs, clickLogs]
  );

  const selectedProductName = products.find((p) => p.id === selectedProduct)?.name;

  return (
    <div className="space-y-6">
      <PageHeader
        title="ダッシュボード"
        description={
          selectedProduct === "all"
            ? "全プロダクト・全誘導の計測データを集計表示します。"
            : `「${selectedProductName ?? ""}」の計測データを集計表示します。`
        }
      />

      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-slate-500">対象プロダクト</span>
        <select
          value={selectedProduct}
          onChange={(e) => setSelectedProduct(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="all">全プロダクト</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
        </select>
        {selectedProduct !== "all" && (
          <Link href={`/products/${selectedProduct}`} className="text-xs font-medium text-emerald-700 hover:underline">
            プロダクト詳細を見る
          </Link>
        )}
      </div>

      <div className="space-y-4">
        <StatRow
          title="アクセス数"
          stats={[
            { label: "今日", value: formatNumber(accessStats.today) },
            { label: "今週", value: formatNumber(accessStats.week) },
            { label: "今月", value: formatNumber(accessStats.month) },
            { label: "今年", value: formatNumber(accessStats.year) },
            { label: "累計", value: formatNumber(accessStats.total) },
          ]}
        />
        <StatRow
          title="クリック数"
          stats={[
            { label: "今日", value: formatNumber(clickStats.today) },
            { label: "今週", value: formatNumber(clickStats.week) },
            { label: "今月", value: formatNumber(clickStats.month) },
            { label: "今年", value: formatNumber(clickStats.year) },
            { label: "累計", value: formatNumber(clickStats.total) },
          ]}
        />
        <StatRow
          title="CV率（クリック / アクセス）"
          stats={[
            { label: "今日", value: formatCvRate(clickStats.today, accessStats.today) },
            { label: "今週", value: formatCvRate(clickStats.week, accessStats.week) },
            { label: "今月", value: formatCvRate(clickStats.month, accessStats.month) },
            { label: "今年", value: formatCvRate(clickStats.year, accessStats.year) },
            { label: "累計", value: formatCvRate(clickStats.total, accessStats.total) },
          ]}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">直近30日間の推移</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 4, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="accessFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="clickFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" }}
                labelStyle={{ fontWeight: 600 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area
                type="monotone"
                dataKey="access"
                name="アクセス数"
                stroke="#059669"
                fill="url(#accessFill)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="click"
                name="クリック数"
                stroke="#0284c7"
                fill="url(#clickFill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={selectedProduct === "all" ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
        {selectedProduct === "all" && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700">本日アクセスの多いプロダクト</h3>
              <Link href="/products" className="text-xs font-medium text-emerald-700 hover:underline">
                すべて見る
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                    <th className="px-4 py-2 font-medium">プロダクト名</th>
                    <th className="px-4 py-2 font-medium text-right">今日アクセス</th>
                    <th className="px-4 py-2 font-medium text-right">今日クリック</th>
                    <th className="px-4 py-2 font-medium text-right">CV率</th>
                  </tr>
                </thead>
                <tbody>
                  {productRanking.map((row) => (
                    <tr key={row.product.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/products/${row.product.id}`}
                          className="font-medium text-slate-800 hover:text-emerald-700"
                        >
                          {row.product.name}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(row.access.today)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(row.click.today)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {formatCvRate(row.click.today, row.access.today)}
                      </td>
                    </tr>
                  ))}
                  {productRanking.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                        プロダクトが登録されていません
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">
              本日アクセスの多い誘導{selectedProduct !== "all" && "（このプロダクト内）"}
            </h3>
            <Link href="/lps" className="text-xs font-medium text-emerald-700 hover:underline">
              すべて見る
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="px-4 py-2 font-medium">誘導名</th>
                  <th className="px-4 py-2 font-medium text-right">今日アクセス</th>
                  <th className="px-4 py-2 font-medium text-right">今日クリック</th>
                  <th className="px-4 py-2 font-medium text-right">CV率</th>
                </tr>
              </thead>
              <tbody>
                {lpRanking.map(({ lp, stats, clickStatsForLp }) => (
                  <tr key={lp.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <Link href={`/lps/${lp.id}`} className="font-medium text-slate-800 hover:text-emerald-700">
                        {lp.name}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(stats.today)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(clickStatsForLp.today)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatCvRate(clickStatsForLp.today, stats.today)}
                    </td>
                  </tr>
                ))}
                {lpRanking.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                      誘導が登録されていません
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
