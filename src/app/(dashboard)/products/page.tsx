"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Plus, Search, Trash2 } from "lucide-react";
import { useData } from "@/lib/data-context";
import { buildProductRows, type ProductRow } from "@/lib/product-rows";
import { formatDateTime, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";

type SortKey = "name" | "lpCount" | "todayAccess" | "monthAccess" | "totalAccess" | "cv" | "lastAccess";

const COLUMNS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "name", label: "プロダクト名" },
  { key: "lpCount", label: "誘導数", align: "right" },
  { key: "todayAccess", label: "今日Access", align: "right" },
  { key: "monthAccess", label: "今月Access", align: "right" },
  { key: "totalAccess", label: "累計Access", align: "right" },
  { key: "cv", label: "CV率", align: "right" },
  { key: "lastAccess", label: "最終アクセス", align: "right" },
];

function sortValue(row: ProductRow, key: SortKey): string | number {
  switch (key) {
    case "name":
      return row.product.name;
    case "lpCount":
      return row.lpCount;
    case "todayAccess":
      return row.access.today;
    case "monthAccess":
      return row.access.month;
    case "totalAccess":
      return row.access.total;
    case "cv":
      return row.cv;
    case "lastAccess":
      return row.lastAccess ?? "";
  }
}

export default function ProductListPage() {
  const { products, lps, accessLogs, clickLogs, deleteProduct } = useData();
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("todayAccess");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const rows = useMemo(
    () => buildProductRows(products, lps, accessLogs, clickLogs),
    [products, lps, accessLogs, clickLogs]
  );

  const filteredSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? rows.filter((r) => r.product.name.toLowerCase().includes(q) || r.product.memo.toLowerCase().includes(q))
      : rows;
    return [...filtered].sort((a, b) => {
      const va = sortValue(a, sortKey);
      const vb = sortValue(b, sortKey);
      if (typeof va === "number" && typeof vb === "number") {
        return sortDir === "asc" ? va - vb : vb - va;
      }
      const sa = String(va);
      const sb = String(vb);
      return sortDir === "asc" ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });
  }, [rows, query, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`「${name}」を削除しますか？配下の誘導と計測データもすべて削除されます。この操作は取り消せません。`)) return;
    try {
      await deleteProduct(id);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "削除に失敗しました");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="プロダクト"
        description={`登録プロダクト数: ${products.length}件`}
        actions={
          <Link
            href="/products/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            <Plus size={16} />
            新規プロダクト作成
          </Link>
        }
      />

      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="プロダクト名・メモで検索"
          className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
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
                <tr key={row.product.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/products/${row.product.id}`}
                      className="font-medium text-slate-800 hover:text-emerald-700"
                    >
                      {row.product.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.lpCount)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.access.today)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.access.month)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatNumber(row.access.total)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{(row.cv * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3 text-right text-slate-500 text-xs">{formatDateTime(row.lastAccess)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleDelete(row.product.id, row.product.name)}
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
                    該当するプロダクトがありません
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
