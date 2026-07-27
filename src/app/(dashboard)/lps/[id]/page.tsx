"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Copy, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useData } from "@/lib/data-context";
import { computePeriodStats, filterByLp, formatCvRate } from "@/lib/analytics";
import { formatDateTime, formatNumber } from "@/lib/format";
import {
  accessMeasurementPath,
  destinationMeasurementPath,
  destinationUrlMeasurementPath,
  sourceUrlMeasurementPath,
  toAbsoluteUrl,
  waypointMeasurementPath,
} from "@/lib/urls";
import { DESTINATION_TYPE_LABELS } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { DestinationTypeBadge, PublishedBadge } from "@/components/Badge";
import { StatRow } from "@/components/StatCard";

function CopyableUrl({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <code className="flex-1 truncate rounded-md bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700">
          {url}
        </code>
        <button
          onClick={() => {
            navigator.clipboard.writeText(url).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
          className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
          title="コピー"
        >
          <Copy size={14} />
        </button>
      </div>
      {copied && <p className="mt-0.5 text-[11px] text-emerald-600">コピーしました</p>}
    </div>
  );
}

function HistoryTable({
  title,
  timestamps,
}: {
  title: string;
  timestamps: string[];
}) {
  const [limit, setLimit] = useState(20);
  const sorted = useMemo(() => [...timestamps].sort((a, b) => (a < b ? 1 : -1)), [timestamps]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
        <span className="text-xs text-slate-400">{formatNumber(sorted.length)}件</span>
      </div>
      <div className="max-h-80 overflow-y-auto">
        <table className="w-full text-sm">
          <tbody>
            {sorted.slice(0, limit).map((ts, i) => (
              <tr key={`${ts}-${i}`} className="border-b border-slate-50 last:border-0">
                <td className="px-4 py-2 text-slate-500 w-12 tabular-nums">{i + 1}</td>
                <td className="px-4 py-2 tabular-nums text-slate-700">{formatDateTime(ts)}</td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td className="px-4 py-8 text-center text-slate-400">履歴がありません</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {sorted.length > limit && (
        <button
          onClick={() => setLimit((l) => l + 50)}
          className="w-full border-t border-slate-100 py-2 text-xs font-medium text-emerald-700 hover:bg-slate-50"
        >
          もっと見る
        </button>
      )}
    </div>
  );
}

export default function LpDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    getLp, getProduct, accessLogs, clickLogs, deleteLp,
    getSourceUrlsForLp, getDestinationUrlsForLp, getWaypointsForLp,
    sourceUrlLogs, destinationUrlLogs, waypointLogs,
  } = useData();
  const lp = getLp(params.id);
  const product = lp ? getProduct(lp.productId) : undefined;
  const sources = getSourceUrlsForLp(params.id);
  const destinations = getDestinationUrlsForLp(params.id);
  const waypoints = getWaypointsForLp(params.id);

  const lpAccess = useMemo(() => filterByLp(accessLogs, params.id), [accessLogs, params.id]);
  const lpClicks = useMemo(() => filterByLp(clickLogs, params.id), [clickLogs, params.id]);
  const accessStats = useMemo(() => computePeriodStats(lpAccess), [lpAccess]);
  const clickStats = useMemo(() => computePeriodStats(lpClicks), [lpClicks]);

  if (!lp) {
    return (
      <div className="space-y-4">
        <Link href="/lps" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft size={16} />
          誘導一覧に戻る
        </Link>
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-400">
          指定された誘導が見つかりません。削除された可能性があります。
        </div>
      </div>
    );
  }

  const accessUrl = toAbsoluteUrl(accessMeasurementPath(lp.id));
  const destinationTrackUrl = toAbsoluteUrl(destinationMeasurementPath(lp.id));

  async function handleDelete() {
    if (!lp) return;
    if (!window.confirm(`「${lp.name}」を削除しますか？この操作は取り消せません。`)) return;
    try {
      await deleteLp(lp.id);
      router.push("/lps");
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "削除に失敗しました");
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/lps" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} />
        誘導一覧に戻る
      </Link>

      <PageHeader
        title={lp.name}
        description={
          <>
            {product && (
              <>
                <Link href={`/products/${product.id}`} className="text-emerald-700 hover:underline">
                  {product.name}
                </Link>
                {" ／ "}
              </>
            )}
            作成日: {formatDateTime(lp.createdAt)} ／ 更新日: {formatDateTime(lp.updatedAt)}
          </>
        }
        actions={
          <>
            <a
              href={lp.lpUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink size={16} />
              誘導元を開く
            </a>
            <Link
              href={`/lps/${lp.id}/edit`}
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

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">基本情報</h3>
            <div className="flex items-center gap-2">
              <DestinationTypeBadge type={lp.destinationType} />
              <PublishedBadge published={lp.published} />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">メモ</p>
            <p className="mt-1 text-sm text-slate-700">{lp.memo || "—"}</p>
          </div>
          <CopyableUrl label="誘導元URL（LP）" url={lp.lpUrl} />
          <CopyableUrl label={`誘導先URL（${DESTINATION_TYPE_LABELS[lp.destinationType]}）`} url={lp.destinationUrl} />
          <CopyableUrl label="計測URL（広告・SNS・QR用）" url={accessUrl} />
          <CopyableUrl label="誘導先クリック計測URL（誘導元ページ内の誘導ボタン用）" url={destinationTrackUrl} />
        </div>

        <div id="qr" className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col items-center justify-center gap-3">
          <h3 className="text-sm font-semibold text-slate-700 self-start">計測URL QRコード</h3>
          <div className="rounded-lg border border-slate-100 p-3">
            <QRCodeSVG value={accessUrl} size={160} />
          </div>
          <p className="text-[11px] text-slate-400 text-center">
            広告・チラシ・店頭POPなどに設置してアクセスを計測します。
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-700">URL別の計測リンク</h3>
        <p className="mt-1 text-xs text-slate-500">各ページの設置場所に対応する計測URLを使用すると、URLごとの効果を確認できます。</p>
        <div className="mt-4 grid gap-5 lg:grid-cols-3">
          <RouteGroup
            title="誘導元URL"
            items={sources.map((item) => ({
              id: item.id,
              label: item.label || `誘導元 ${item.position}`,
              url: item.url,
              measurementUrl: toAbsoluteUrl(sourceUrlMeasurementPath(item.id)),
              timestamps: sourceUrlLogs.filter((log) => log.sourceUrlId === item.id).map((log) => log.timestamp),
            }))}
          />
          <RouteGroup
            title="経由地点"
            items={waypoints.map((item) => ({
              id: item.id,
              label: item.label || `経由地点 ${item.position}`,
              url: item.url,
              measurementUrl: toAbsoluteUrl(waypointMeasurementPath(item.id)),
              timestamps: waypointLogs.filter((log) => log.waypointId === item.id).map((log) => log.timestamp),
            }))}
          />
          <RouteGroup
            title="誘導先URL"
            items={destinations.map((item) => ({
              id: item.id,
              label: item.label || `誘導先 ${item.position}`,
              url: item.url,
              measurementUrl: toAbsoluteUrl(destinationUrlMeasurementPath(item.id)),
              timestamps: destinationUrlLogs.filter((log) => log.destinationUrlId === item.id).map((log) => log.timestamp),
            }))}
          />
        </div>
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
          title="CV率"
          stats={[
            { label: "今日", value: formatCvRate(clickStats.today, accessStats.today) },
            { label: "今週", value: formatCvRate(clickStats.week, accessStats.week) },
            { label: "今月", value: formatCvRate(clickStats.month, accessStats.month) },
            { label: "今年", value: formatCvRate(clickStats.year, accessStats.year) },
            { label: "累計", value: formatCvRate(clickStats.total, accessStats.total) },
          ]}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <HistoryTable title="アクセス履歴" timestamps={lpAccess.map((a) => a.timestamp)} />
        <HistoryTable title="クリック履歴" timestamps={lpClicks.map((c) => c.timestamp)} />
      </div>
    </div>
  );
}

function RouteGroup({
  title,
  items,
}: {
  title: string;
  items: Array<{ id: string; label: string; url: string; measurementUrl: string; timestamps: string[] }>;
}) {
  return (
    <section>
      <h4 className="mb-2 text-xs font-semibold text-slate-500">{title}（{items.length}件）</h4>
      <div className="space-y-3">
        {items.map((item) => {
          const stats = computePeriodStats(item.timestamps.map((timestamp) => ({ timestamp })));
          return (
            <div key={item.id} className="rounded-lg border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium text-slate-700">{item.label}</span>
                <span className="shrink-0 text-xs font-semibold text-emerald-700">累計 {formatNumber(stats.total)}件</span>
              </div>
              <a href={item.url} target="_blank" rel="noreferrer" className="block truncate text-xs text-slate-500 hover:underline">
                {item.url}
              </a>
              <div className="mt-2 grid grid-cols-5 gap-1 rounded-md bg-slate-50 py-1.5 text-center">
                {[
                  { label: "今日", value: stats.today },
                  { label: "今週", value: stats.week },
                  { label: "今月", value: stats.month },
                  { label: "今年", value: stats.year },
                  { label: "累計", value: stats.total },
                ].map((s) => (
                  <div key={s.label}>
                    <p className="text-[10px] text-slate-400">{s.label}</p>
                    <p className="text-xs font-semibold tabular-nums text-slate-700">{formatNumber(s.value)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-2">
                <CopyableUrl label="計測URL" url={item.measurementUrl} />
              </div>
            </div>
          );
        })}
        {items.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">未登録</p>
        )}
      </div>
    </section>
  );
}
