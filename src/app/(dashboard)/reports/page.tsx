"use client";

import { useEffect, useState } from "react";
import { Download, Sparkles } from "lucide-react";
import clsx from "clsx";
import { useData } from "@/lib/data-context";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";

type ReportPeriod = "weekly" | "monthly";

type ReportRow = { key: string; label: string; access: number; click: number; cvRate: number };
type ReportLpBreakdown = { lpId: string; lpName: string; access: number; click: number; cvRate: number };
type ReportPayload = {
  product: { id: string; name: string; category: string };
  period: ReportPeriod;
  rangeCount: number;
  rows: ReportRow[];
  lpBreakdown: ReportLpBreakdown[];
  generatedAt: string;
};

const PERIOD_OPTIONS: { value: ReportPeriod; label: string }[] = [
  { value: "weekly", label: "週次" },
  { value: "monthly", label: "月次" },
];

export default function ReportsPage() {
  const { products } = useData();
  const [selectedProductId, setSelectedProductId] = useState("");
  const [period, setPeriod] = useState<ReportPeriod>("weekly");
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productId = selectedProductId || products[0]?.id || "";

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kicks off a data fetch keyed on productId/period
    setLoading(true);
    setError(null);
    fetch(`/api/reports/${productId}?period=${period}`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error ?? "レポートの取得に失敗しました");
        }
        return res.json() as Promise<ReportPayload>;
      })
      .then((data) => {
        if (!cancelled) setReport(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "レポートの取得に失敗しました");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productId, period]);

  return (
    <div className="space-y-6">
      <PageHeader title="レポート" description="プロダクトごとの週次・月次レポートを確認し、CSVでダウンロードできます。" />

      {products.length === 0 ? (
        <p className="text-sm text-slate-500">先にプロダクトを作成してください。</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">対象プロダクト</span>
              <select
                value={productId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex rounded-md border border-slate-200 overflow-hidden">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setPeriod(opt.value)}
                  className={clsx(
                    "px-3 py-1.5 text-xs font-medium",
                    period === opt.value ? "bg-emerald-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {productId && (
              <div className="ml-auto flex items-center gap-2">
                <a
                  href={`/api/reports/${productId}?period=${period}&format=csv`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <Download size={14} strokeWidth={2} />
                  CSVダウンロード
                </a>
                <a
                  href={`/api/reports/${productId}/pdf?period=${period}`}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <Sparkles size={14} strokeWidth={2} />
                  お客様向けPDFレポート作成
                </a>
              </div>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {loading && !report && <p className="text-sm text-slate-400">読み込み中…</p>}

          {report && (
            <>
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                  <h3 className="text-sm font-semibold text-slate-700">
                    {report.product.name} — {period === "weekly" ? "週次" : "月次"}レポート
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-500 border-b border-slate-100 bg-slate-50">
                        <th className="px-4 py-2.5 font-medium">期間</th>
                        <th className="px-4 py-2.5 font-medium text-right">アクセス数</th>
                        <th className="px-4 py-2.5 font-medium text-right">クリック数</th>
                        <th className="px-4 py-2.5 font-medium text-right">CV率</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.rows.map((row) => (
                        <tr key={row.key} className="border-b border-slate-50 last:border-0">
                          <td className="px-4 py-3 text-slate-700">{row.label}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.access)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.click)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{row.cvRate}%</td>
                        </tr>
                      ))}
                      {report.rows.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                            該当期間のデータがありません
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                  <h3 className="text-sm font-semibold text-slate-700">誘導別内訳（対象期間の累計）</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-500 border-b border-slate-100 bg-slate-50">
                        <th className="px-4 py-2.5 font-medium">誘導名</th>
                        <th className="px-4 py-2.5 font-medium text-right">アクセス数</th>
                        <th className="px-4 py-2.5 font-medium text-right">クリック数</th>
                        <th className="px-4 py-2.5 font-medium text-right">CV率</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.lpBreakdown.map((lp) => (
                        <tr key={lp.lpId} className="border-b border-slate-50 last:border-0">
                          <td className="px-4 py-3 text-slate-700">{lp.lpName}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatNumber(lp.access)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatNumber(lp.click)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{lp.cvRate}%</td>
                        </tr>
                      ))}
                      {report.lpBreakdown.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                            誘導がありません
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
