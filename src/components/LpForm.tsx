"use client";

import { useState } from "react";
import { DESTINATION_TYPE_LABELS, type DestinationType, type LP, type LPInput, type Product } from "@/lib/types";

const DESTINATION_TYPES: DestinationType[] = ["line", "affiliate", "other"];

const DESTINATION_URL_PLACEHOLDER: Record<DestinationType, string> = {
  line: "https://line.me/R/ti/p/@example",
  affiliate: "https://affiliate.example.com/track/xxxx",
  other: "https://example.com/download",
};

export function LpForm({
  initial,
  products,
  defaultProductId,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial?: LP;
  products: Product[];
  defaultProductId?: string;
  onSubmit: (input: LPInput) => void;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [productId, setProductId] = useState(initial?.productId ?? defaultProductId ?? products[0]?.id ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [memo, setMemo] = useState(initial?.memo ?? "");
  const [lpUrl, setLpUrl] = useState(initial?.lpUrl ?? "");
  const [destinationType, setDestinationType] = useState<DestinationType>(initial?.destinationType ?? "line");
  const [destinationUrl, setDestinationUrl] = useState(initial?.destinationUrl ?? "");
  const [published, setPublished] = useState(initial?.published ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!productId) next.productId = "プロダクトを選択してください";
    if (!name.trim()) next.name = "誘導名を入力してください";
    if (!lpUrl.trim()) next.lpUrl = "誘導元URLを入力してください";
    if (!destinationUrl.trim()) next.destinationUrl = "誘導先URLを入力してください";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      productId,
      name: name.trim(),
      memo: memo.trim(),
      lpUrl: lpUrl.trim(),
      destinationType,
      destinationUrl: destinationUrl.trim(),
      published,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
      <div>
        <label htmlFor="productId" className="block text-sm font-medium text-slate-700 mb-1.5">
          プロダクト <span className="text-red-500">*</span>
        </label>
        <select
          id="productId"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="" disabled>
            選択してください
          </option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
        </select>
        {errors.productId && <p className="mt-1 text-xs text-red-600">{errors.productId}</p>}
        {products.length === 0 && (
          <p className="mt-1 text-xs text-amber-600">先にプロダクトを作成してください。</p>
        )}
      </div>

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1.5">
          誘導名 <span className="text-red-500">*</span>
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例）夏季キャンペーン"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
      </div>

      <div>
        <label htmlFor="memo" className="block text-sm font-medium text-slate-700 mb-1.5">
          メモ
        </label>
        <textarea
          id="memo"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          rows={3}
          placeholder="流入経路や施策の補足など"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      <div>
        <label htmlFor="lpUrl" className="block text-sm font-medium text-slate-700 mb-1.5">
          誘導元URL（LP） <span className="text-red-500">*</span>
        </label>
        <input
          id="lpUrl"
          type="url"
          value={lpUrl}
          onChange={(e) => setLpUrl(e.target.value)}
          placeholder="https://example.com/lp/summer"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        {errors.lpUrl && <p className="mt-1 text-xs text-red-600">{errors.lpUrl}</p>}
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-700 mb-1.5">遷移先の種類</span>
        <div className="flex gap-2">
          {DESTINATION_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setDestinationType(type)}
              className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                destinationType === type
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {DESTINATION_TYPE_LABELS[type]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="destinationUrl" className="block text-sm font-medium text-slate-700 mb-1.5">
          誘導先URL（{DESTINATION_TYPE_LABELS[destinationType]}） <span className="text-red-500">*</span>
        </label>
        <input
          id="destinationUrl"
          type="url"
          value={destinationUrl}
          onChange={(e) => setDestinationUrl(e.target.value)}
          placeholder={DESTINATION_URL_PLACEHOLDER[destinationType]}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        {errors.destinationUrl && <p className="mt-1 text-xs text-red-600">{errors.destinationUrl}</p>}
      </div>

      <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2.5">
        <div>
          <p className="text-sm font-medium text-slate-700">公開状態</p>
          <p className="text-xs text-slate-500">非公開にすると計測URLへのアクセスは記録されますが一覧上で区別されます</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={published}
          onClick={() => setPublished((p) => !p)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
            published ? "bg-emerald-600" : "bg-slate-300"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              published ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {initial && (
        <p className="text-xs text-slate-400">計測URL・誘導先クリック計測URLは作成時に自動生成され、変更できません。</p>
      )}

      <div className="flex items-center gap-2 pt-2">
        <button
          type="submit"
          disabled={products.length === 0}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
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
