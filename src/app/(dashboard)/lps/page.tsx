"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Plus, QrCode, Search, Trash2 } from "lucide-react";
import { useData } from "@/lib/data-context";
import { buildLpRows, type LpRow } from "@/lib/lp-rows";
import { formatDateTime, formatNumber } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";
import { DESTINATION_TYPE_LABELS } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { DestinationTypeBadge, PublishedBadge } from "@/components/Badge";

type SortKey =
  | "name"
  | "product"
  | "todayAccess"
  | "monthAccess"
  | "totalAccess"
  | "todayClick"
  | "monthClick"
  | "totalClick"
  | "cv"
  | "lastAccess"
  | "lastClick";

const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "name", label: "誘導名" },
  { key: "product", label: "プロダクト" },
  { key: "todayAccess", label: "今日Access", align: "right" },
  { key: "monthAccess", label: "今月Access", align: "right" },
  { key: "totalAccess", label: "累計Access", align: "right" },
  { key: "todayClick", label: "今日Click", align: "right" },
  { key: "monthClick", label: "今月Click", align: "right" },
  { key: "totalClick", label: "累計Click", align: "right" },
  { key: "cv", label: "CV率", align: "right" },
  { key: "lastAccess", label: "最終アクセス", align: "right" },
  { key: "lastClick", label: "最終クリック", align: "right" },
];

function sortValue(row: LpRow, key: SortKey, productName: (id: string) => string): string | number {
  switch (key) {
    case "name":
      return row.lp.name;
    case "product":
      return productName(row.lp.productId);
    case "todayAccess":
      return row.access.today;
    case "monthAccess":
      return row.access.month;
    case "totalAccess":
      return row.access.total;
    case "todayClick":
      return row.click.today;
    case "monthClick":
      return row.click.month;
    case "totalClick":
      return row.click.total;
    case "cv":
      return row.cv;
    case "lastAccess":
      return row.lastAccess ?? "";
    case "lastClick":
      return row.lastClick ?? "";
  }
}

export default function LpListPage() {
  const { products, lps, accessLogs, clickLogs, deleteLp } = useData();
  const [query, setQuery] = useState("");
  const [productFilter, setProductFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("todayAccess");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const productName = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p.name]));
    return (id: string) => map.get(id) ?? "—";
  }, [products]);

  const rows = useMemo(() => buildLpRows(lps, accessLogs, clickLogs), [lps, accessLogs, clickLogs]);

  const filteredSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    let filtered = productFilter === "all" ? rows : rows.filter((r) => r.lp.productId === productFilter);
    if (q) {
      filtered = filtered.filter(
        (r) => r.lp.name.toLowerCase().includes(q) || r.lp.memo.toLowerCase().includes(q)
      );
    }
    const sorted = [...filtered].sort((a, b) => {
      const va = sortValue(a, sortKey, productName);
      const vb = sortValue(b, sortKey, productName);
      if (typeof va === "number" && typeof vb === "number") {
        return sortDir === "asc" ? va - vb : vb - va;
      }
      const sa = String(va);
      const sb = String(vb);
      return sortDir === "asc" ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });
    return sorted;
  }, [rows, query, productFilter, sortKey, sortDir, productName]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`「${name}」を削除しますか？この操作は取り消せません。`)) return;
    try {
      await deleteLp(id);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "削除に失敗しました");
    }
  }

  function handleExportCsv() {
    downloadCsv(
      `lp-list-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "誘導名",
        "プロダクト",
        "公開状態",
        "誘導先種別",
        "今日アクセス",
        "今月アクセス",
        "累計アクセス",
        "今日クリック",
        "今月クリック",
        "累計クリック",
        "CV率(%)",
        "最終アクセス",
        "最終クリック",
        "誘導元URL",
        "誘導先URL",
      ],
      filteredSorted.map((r) => [
        r.lp.name,
        productName(r.lp.productId),
        r.lp.published ? "公開中" : "非公開",
        DESTINATION_TYPE_LABELS[r.lp.destinationType],
        r.access.today,
        r.access.month,
        r.access.total,
        r.click.today,
        r.click.month,
        r.click.total,
        (r.cv * 100).toFixed(1),
        formatDateTime(r.lastAccess),
        formatDateTime(r.lastClick),
        r.lp.lpUrl,
        r.lp.destinationUrl,
      ])
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="誘導一覧"
        description={`登録誘導数: ${lps.length}件`}
        actions={
          <>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download size={16} />
              CSV出力
            </button>
            <Link
              href="/lps/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              <Plus size={16} />
              新規誘導作成
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative max-w-sm flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="誘導名・メモで検索"
            className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <select
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="all">全プロダクト</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm whitespace-nowrap">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-100 bg-slate-50">
                {COLUMNS.map((col) => (
                  <th key={col.key} className={col.align === "right" ? "text-right" : "text-left"}>
                    <button
                      onClick={() => toggleSort(col.key)}
                      className={`flex items-center gap-1 px-4 py-2.5 font-medium hover:text-slate-800 w-full ${
                        col.align === "right" ? "justify-end" : "justify-start"
                      }`}
                    >
                      {col.label}
                      {sortKey === col.key ? (
                        sortDir === "asc" ? (
                          <ArrowUp size={12} />
                        ) : (
                          <ArrowDown size={12} />
                        )
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300" />
                      )}
                    </button>
                  </th>
                ))}
                <th className="px-4 py-2.5 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredSorted.map((row) => (
                <tr key={row.lp.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/lps/${row.lp.id}`} className="font-medium text-slate-800 hover:text-emerald-700">
                      {row.lp.name}
                    </Link>
                    <div className="mt-1 flex items-center gap-1.5">
                      <DestinationTypeBadge type={row.lp.destinationType} />
                      <PublishedBadge published={row.lp.published} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/products/${row.lp.productId}`}
                      className="text-slate-600 hover:text-emerald-700 hover:underline"
                    >
                      {productName(row.lp.productId)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.access.today)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.access.month)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.access.total)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.click.today)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.click.month)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.click.total)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{(row.cv * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3 text-right text-slate-500 text-xs">{formatDateTime(row.lastAccess)}</td>
                  <td className="px-4 py-3 text-right text-slate-500 text-xs">{formatDateTime(row.lastClick)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/lps/${row.lp.id}#qr`}
                        title="QRコード"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      >
                        <QrCode size={16} />
                      </Link>
                      <button
                        onClick={() => handleDelete(row.lp.id, row.lp.name)}
                        title="削除"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSorted.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-4 py-10 text-center text-slate-400">
                    該当する誘導がありません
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
