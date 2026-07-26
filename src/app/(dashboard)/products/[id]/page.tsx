"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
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
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useData } from "@/lib/data-context";
import { computePeriodStats, combineSeries, filterByLpIds, formatCvRate, groupByPeriod } from "@/lib/analytics";
import { buildLpRows } from "@/lib/lp-rows";
import { formatDateTime, formatNumber, periodKeyLabel } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { StatRow } from "@/components/StatCard";
import { DestinationTypeBadge, PublishedBadge } from "@/components/Badge";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { getProduct, lps, accessLogs, clickLogs, deleteProduct } = useData();
  const product = getProduct(params.id);

  const productLps = useMemo(() => lps.filter((lp) => lp.productId === params.id), [lps, params.id]);
  const productLpIds = useMemo(() => new Set(productLps.map((lp) => lp.id)), [productLps]);

  const productAccess = useMemo(() => filterByLpIds(accessLogs, productLpIds), [accessLogs, productLpIds]);
  const productClicks = useMemo(() => filterByLpIds(clickLogs, productLpIds), [clickLogs, productLpIds]);

  const accessStats = useMemo(() => computePeriodStats(productAccess), [productAccess]);
  const clickStats = useMemo(() => computePeriodStats(productClicks), [productClicks]);

  const trend = useMemo(() => {
    const accessMap = groupByPeriod(productAccess, "day");
    const clickMap = groupByPeriod(productClicks, "day");
    return combineSeries(accessMap, clickMap, 30).map((row) => ({
      ...row,
      label: periodKeyLabel(row.key, "day"),
    }));
  }, [productAccess, productClicks]);

  const lpRows = useMemo(
    () =>
      buildLpRows(productLps, productAccess, productClicks).sort(
        (a, b) => b.access.today - a.access.today || b.cv - a.cv
      ),
    [productLps, productAccess, productClicks]
  );

  if (!product) {
    return (
      <div className="space-y-4">
        <Link href="/products" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft size={16} />
          プロダクト一覧に戻る
        </Link>
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-400">
          指定されたプロダクトが見つかりません。
        </div>
      </div>
    );
  }

  async function handleDelete() {
    if (!product) return;
    if (!window.confirm(`「${product.name}」を削除しますか？配下の誘導と計測データもすべて削除されます。この操作は取り消せません。`))
      return;
    try {
      await deleteProduct(product.id);
      router.push("/products");
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "削除に失敗しました");
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/products" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} />
        プロダクト一覧に戻る
      </Link>

      <PageHeader
        title={product.name}
        description={`作成日: ${formatDateTime(product.createdAt)} ／ 更新日: ${formatDateTime(product.updatedAt)} ／ 誘導数: ${productLps.length}件`}
        actions={
          <>
            <Link
              href={`/products/${product.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Pencil size={16} />
              編集
            </Link>
            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <Trash2 size={16} />
              削除
            </button>
          </>
        }
      />

      {product.memo && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">メモ</p>
          <p className="mt-1 text-sm text-slate-700">{product.memo}</p>
        </div>
      )}

      <div className="space-y-4">
        <StatRow
          title="アクセス数（プロダクト全体）"
          stats={[
            { label: "今日", value: formatNumber(accessStats.today) },
            { label: "今週", value: formatNumber(accessStats.week) },
            { label: "今月", value: formatNumber(accessStats.month) },
            { label: "今年", value: formatNumber(accessStats.year) },
            { label: "累計", value: formatNumber(accessStats.total) },
          ]}
        />
        <StatRow
          title="クリック数（プロダクト全体）"
          stats={[
            { label: "今日", value: formatNumber(clickStats.today) },
            { label: "今週", value: formatNumber(clickStats.week) },
            { label: "今月", value: formatNumber(clickStats.month) },
            { label: "今年", value: formatNumber(clickStats.year) },
            { label: "累計", value: formatNumber(clickStats.total) },
          ]}
        />
        <StatRow
          title="CV率（プロダクト全体）"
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
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 4, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="productAccessFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="productClickFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#e2e8f0" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="access" name="アクセス数" stroke="#059669" fill="url(#productAccessFill)" strokeWidth={2} />
              <Area type="monotone" dataKey="click" name="クリック数" stroke="#0284c7" fill="url(#productClickFill)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700">誘導別パフォーマンス（本日アクセス順）</h3>
          <Link
            href={`/lps/new?product=${product.id}`}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700"
          >
            <Plus size={14} />
            このプロダクトに誘導を追加
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm whitespace-nowrap">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                <th className="px-4 py-2 font-medium">誘導名</th>
                <th className="px-4 py-2 font-medium">遷移先</th>
                <th className="px-4 py-2 font-medium text-right">今日Access</th>
                <th className="px-4 py-2 font-medium text-right">累計Access</th>
                <th className="px-4 py-2 font-medium text-right">今日Click</th>
                <th className="px-4 py-2 font-medium text-right">累計Click</th>
                <th className="px-4 py-2 font-medium text-right">CV率</th>
              </tr>
            </thead>
            <tbody>
              {lpRows.map((row) => (
                <tr key={row.lp.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <Link href={`/lps/${row.lp.id}`} className="font-medium text-slate-800 hover:text-emerald-700">
                      {row.lp.name}
                    </Link>
                    <div className="mt-1">
                      <PublishedBadge published={row.lp.published} />
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <DestinationTypeBadge type={row.lp.destinationType} />
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(row.access.today)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(row.access.total)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(row.click.today)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(row.click.total)}</td>
                  <td className="px-4 py-2.5 text-right font-medium tabular-nums">{(row.cv * 100).toFixed(1)}%</td>
                </tr>
              ))}
              {lpRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    このプロダクトにはまだ誘導が登録されていません
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
