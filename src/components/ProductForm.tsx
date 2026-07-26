"use client";

import { useState } from "react";
import { PRODUCT_CATEGORY_LABELS, type Product, type ProductCategory, type ProductInput } from "@/lib/types";

const PRODUCT_CATEGORIES: ProductCategory[] = ["recruitment", "lead_gen", "install"];

export function ProductForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial?: Product;
  onSubmit: (input: ProductInput) => void;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [memo, setMemo] = useState(initial?.memo ?? "");
  const [category, setCategory] = useState<ProductCategory>(initial?.category ?? "lead_gen");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("プロダクト名を入力してください");
      return;
    }
    setError(null);
    onSubmit({ name: name.trim(), memo: memo.trim(), category });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
      <div>
        <label htmlFor="productName" className="block text-sm font-medium text-slate-700 mb-1.5">
          プロダクト名 <span className="text-red-500">*</span>
        </label>
        <input
          id="productName"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例）商品A"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>

      <div>
        <label htmlFor="productMemo" className="block text-sm font-medium text-slate-700 mb-1.5">
          メモ
        </label>
        <textarea
          id="productMemo"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          rows={3}
          placeholder="プロダクトの概要など"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-700 mb-1.5">
          プロダクトの種別 <span className="text-red-500">*</span>
        </span>
        <div className="flex gap-2">
          {PRODUCT_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                category === c
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {PRODUCT_CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <button
          type="submit"
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          キャンセル
        </button>
      </div>
    </form>
  );
}
