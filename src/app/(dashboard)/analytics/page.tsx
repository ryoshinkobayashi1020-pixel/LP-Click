"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useData } from "@/lib/data-context";
import {
  DOW_LABELS,
  byDayOfWeek,
  byHourOfDay,
  combineSeries,
  computePeriodStats,
  filterByLp,
  filterByLpIds,
  formatCvRate,
  groupByPeriod,
  type Granularity,
} from "@/lib/analytics";
import { periodKeyLabel } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { StatRow } from "@/components/StatCard";
import clsx from "clsx";

const GRANULARITY_OPTIONS: { value: Granularity; label: string; lastN: number }[] = [
  { value: "day", label: "日別", lastN: 30 },
  { value: "month", label: "月別", lastN: 12 },
  { value: "year", label: "年別", lastN: 5 },
];

export default function AnalyticsPage() {
  const { products, lps, accessLogs, clickLogs } = useData();
  const [selectedProduct, setSelectedProduct] = useState<string>("all");
  const [selectedLp, setSelectedLp] = useState<string>("all");
  const [granularity, setGranularity] = useState<Granularity>("day");

  const lpOptions = useMemo(
    () => (selectedProduct === "all" ? lps : lps.filter((lp) => lp.productId === selectedProduct)),
    [lps, selectedProduct]
  );

  function handleProductChange(productId: string) {
    setSelectedProduct(productId);
    setSelectedLp("all");
  }

  const productScopedAccess = useMemo(() => {
    if (selectedProduct === "all") return accessLogs;
    const ids = new Set(lps.filter((lp) => lp.productId === selectedProduct).map((lp) => lp.id));
    return filterByLpIds(accessLogs, ids);
  }, [accessLogs, lps, selectedProduct]);
  const productScopedClicks = useMemo(() => {
    if (selectedProduct === "all") return clickLogs;
    const ids = new Set(lps.filter((lp) => lp.productId === selectedProduct).map((lp) => lp.id));
    return filterByLpIds(clickLogs, ids);
  }, [clickLogs, lps, selectedProduct]);

  const filteredAccess = useMemo(
    () => filterByLp(productScopedAccess, selectedLp === "all" ? null : selectedLp),
    [productScopedAccess, selectedLp]
  );
  const filteredClicks = useMemo(
    () => filterByLp(productScopedClicks, selectedLp === "all" ? null : selectedLp),
    [productScopedClicks, selectedLp]
  );

  const accessStats = useMemo(() => computePeriodStats(filteredAccess), [filteredAccess]);
  const clickStats = useMemo(() => computePeriodStats(filteredClicks), [filteredClicks]);

  const hourData = useMemo(() => {
    const accessBuckets = byHourOfDay(filteredAccess);
    const clickBuckets = byHourOfDay(filteredClicks);
    return accessBuckets.map((v, h) => ({
      label: `${h}時`,
      access: v,
      click: clickBuckets[h],
    }));
  }, [filteredAccess, filteredClicks]);

  const dowData = useMemo(() => {
    const accessBuckets = byDayOfWeek(filteredAccess);
    const clickBuckets = byDayOfWeek(filteredClicks);
    return DOW_LABELS.map((label, i) => ({
      label: `${label}曜`,
      access: accessBuckets[i],
      click: clickBuckets[i],
    }));
  }, [filteredAccess, filteredClicks]);

  const periodOption = GRANULARITY_OPTIONS.find((g) => g.value === granularity)!;
  const periodData = useMemo(() => {
    const accessMap = groupByPeriod(filteredAccess, granularity);
    const clickMap = groupByPeriod(filteredClicks, granularity);
    return combineSeries(accessMap, clickMap, periodOption.lastN).map((row) => ({
      ...row,
      label: periodKeyLabel(row.key, granularity),
      cv: Number(row.cv.toFixed(1)),
    }));
  }, [filteredAccess, filteredClicks, granularity, periodOption.lastN]);

  return (
    <div className="space-y-6">
      <PageHeader title="分析" description="時間帯・曜日・期間別のアクセス傾向とCV率を確認できます。" />

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">対象プロダクト</span>
          <select
            value={selectedProduct}
            onChange={(e) => handleProductChange(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="all">全プロダクト</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">対象誘導</span>
          <select
            value={selectedLp}
            onChange={(e) => setSelectedLp(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="all">全誘導</option>
            {lpOptions.map((lp) => (
              <option key={lp.id} value={lp.id}>
                {lp.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <StatRow
        title="CV率（対象期間の累計）"
        stats={[
          { label: "今日", value: formatCvRate(clickStats.today, accessStats.today) },
          { label: "今週", value: formatCvRate(clickStats.week, accessStats.week) },
          { label: "今月", value: formatCvRate(clickStats.month, accessStats.month) },
          { label: "今年", value: formatCvRate(clickStats.year, accessStats.year) },
          { label: "累計", value: formatCvRate(clickStats.total, accessStats.total) },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="時間帯分析（0〜23時）">
          <ComposedChart data={hourData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} interval={1} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="access" name="アクセス数" fill="#059669" radius={[3, 3, 0, 0]} />
            <Bar dataKey="click" name="クリック数" fill="#0284c7" radius={[3, 3, 0, 0]} />
          </ComposedChart>
        </ChartCard>

        <ChartCard title="曜日分析">
          <ComposedChart data={dowData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="access" name="アクセス数" fill="#059669" radius={[3, 3, 0, 0]} />
            <Bar dataKey="click" name="クリック数" fill="#0284c7" radius={[3, 3, 0, 0]} />
          </ComposedChart>
        </ChartCard>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-700">期間別分析・CV率推移</h3>
          <div className="flex rounded-md border border-slate-200 overflow-hidden">
            {GRANULARITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setGranularity(opt.value)}
                className={clsx(
                  "px-3 py-1.5 text-xs font-medium",
                  granularity === opt.value ? "bg-emerald-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={periodData} margin={{ top: 4, right: 24, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis
                yAxisId="count"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <YAxis
                yAxisId="cv"
                orientation="right"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                unit="%"
              />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="count" dataKey="access" name="アクセス数" fill="#a7f3d0" radius={[3, 3, 0, 0]} />
              <Bar yAxisId="count" dataKey="click" name="クリック数" fill="#bae6fd" radius={[3, 3, 0, 0]} />
              <Line
                yAxisId="cv"
                type="monotone"
                dataKey="cv"
                name="CV率(%)"
                stroke="#dc2626"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">{title}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
