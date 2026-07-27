"use client";

import { useState } from "react";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import {
  AD_PLATFORM_LABELS,
  DESTINATION_TYPE_LABELS,
  type AdPlatform,
  type DestinationType,
  type LP,
  type LPInput,
  type Product,
  type RouteUrlInput,
  type SourceUrl,
  type DestinationUrl,
  type Waypoint,
  type WaypointInput,
} from "@/lib/types";
import { destinationMeasurementPath, destinationUrlMeasurementPath, toAbsoluteUrl, waypointMeasurementPath } from "@/lib/urls";

const DESTINATION_TYPES: DestinationType[] = ["line", "affiliate", "other"];
const AD_PLATFORMS: AdPlatform[] = ["tiktok", "instagram", "facebook", "google", "other"];

const DESTINATION_URL_PLACEHOLDER: Record<DestinationType, string> = {
  line: "https://line.me/R/ti/p/@example",
  affiliate: "https://affiliate.example.com/track/xxxx",
  other: "https://example.com/download",
};

export function LpForm({
  initial,
  initialWaypoints,
  initialSourceUrls,
  initialDestinationUrls,
  products,
  defaultProductId,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial?: LP;
  initialWaypoints?: Waypoint[];
  initialSourceUrls?: SourceUrl[];
  initialDestinationUrls?: DestinationUrl[];
  products: Product[];
  defaultProductId?: string;
  onSubmit: (input: LPInput) => void;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [productId, setProductId] = useState(initial?.productId ?? defaultProductId ?? products[0]?.id ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [memo, setMemo] = useState(initial?.memo ?? "");
  const [adPlatform, setAdPlatform] = useState<AdPlatform>(initial?.adPlatform ?? "instagram");
  const [adPlatformOther, setAdPlatformOther] = useState(initial?.adPlatformOther ?? "");
  const [sourceUrls, setSourceUrls] = useState<RouteUrlInput[]>(
    initialSourceUrls?.length
      ? initialSourceUrls.slice().sort((a, b) => a.position - b.position).map(({ label, url }) => ({ label, url }))
      : [{ label: "メインLP", url: initial?.lpUrl ?? "" }]
  );
  const [waypoints, setWaypoints] = useState<WaypointInput[]>(
    (initialWaypoints ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((w) => ({ label: w.label, url: w.url }))
  );
  const [destinationType, setDestinationType] = useState<DestinationType>(initial?.destinationType ?? "line");
  const [destinationUrls, setDestinationUrls] = useState<RouteUrlInput[]>(
    initialDestinationUrls?.length
      ? initialDestinationUrls.slice().sort((a, b) => a.position - b.position).map(({ label, url }) => ({ label, url }))
      : [{ label: DESTINATION_TYPE_LABELS[initial?.destinationType ?? "line"], url: initial?.destinationUrl ?? "" }]
  );
  const [published, setPublished] = useState(initial?.published ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function addWaypoint() {
    setWaypoints((prev) => [...prev, { label: "", url: "" }]);
  }

  function removeWaypoint(index: number) {
    setWaypoints((prev) => prev.filter((_, i) => i !== index));
  }

  function updateWaypoint(index: number, field: keyof WaypointInput, value: string) {
    setWaypoints((prev) => prev.map((w, i) => (i === index ? { ...w, [field]: value } : w)));
  }

  // 経由地点index番目の「次のステップ」の計測URLを返す（次の経由地点、なければ誘導先）。
  // 保存済み（実IDがある）経由地点・誘導先のみを対象にするため、保存後の編集画面でのみ使える。
  const sortedInitialWaypoints = (initialWaypoints ?? []).slice().sort((a, b) => a.position - b.position);
  const sortedInitialDestinationUrls = (initialDestinationUrls ?? []).slice().sort((a, b) => a.position - b.position);
  function nextStepUrlFor(index: number): string | null {
    const nextWaypoint = sortedInitialWaypoints[index + 1];
    if (nextWaypoint) return toAbsoluteUrl(waypointMeasurementPath(nextWaypoint.id));
    const firstDestination = sortedInitialDestinationUrls[0];
    if (firstDestination) return toAbsoluteUrl(destinationUrlMeasurementPath(firstDestination.id));
    if (initial?.id) return toAbsoluteUrl(destinationMeasurementPath(initial.id));
    return null;
  }

  function updateRouteUrl(
    setter: React.Dispatch<React.SetStateAction<RouteUrlInput[]>>,
    index: number,
    field: keyof RouteUrlInput,
    value: string
  ) {
    setter((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!productId) next.productId = "プロダクトを選択してください";
    if (!name.trim()) next.name = "誘導名を入力してください";
    if (adPlatform === "other" && !adPlatformOther.trim()) next.adPlatformOther = "広告媒体名を入力してください";
    if (sourceUrls.some((item) => !item.url.trim())) next.sourceUrls = "すべての誘導元URLを入力してください";
    if (destinationUrls.some((item) => !item.url.trim())) next.destinationUrls = "すべての誘導先URLを入力してください";
    if (waypoints.some((w) => !w.url.trim())) next.waypoints = "経由地点のURLを入力するか、その行を削除してください";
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
      lpUrl: sourceUrls[0].url.trim(),
      destinationType,
      destinationUrl: destinationUrls[0].url.trim(),
      adPlatform,
      adPlatformOther: adPlatform === "other" ? adPlatformOther.trim() : "",
      published,
      sourceUrls: sourceUrls.map((item) => ({ label: item.label.trim(), url: item.url.trim() })),
      waypoints: waypoints.map((w) => ({ label: w.label.trim(), url: w.url.trim() })),
      destinationUrls: destinationUrls.map((item) => ({ label: item.label.trim(), url: item.url.trim() })),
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
        <span className="block text-sm font-medium text-slate-700 mb-1.5">広告媒体</span>
        <div className="flex flex-wrap gap-2">
          {AD_PLATFORMS.map((platform) => (
            <button
              key={platform}
              type="button"
              onClick={() => setAdPlatform(platform)}
              className={`flex-1 min-w-[110px] rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                adPlatform === platform
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {AD_PLATFORM_LABELS[platform]}
            </button>
          ))}
        </div>
        {adPlatform === "other" && (
          <div className="mt-2">
            <input
              value={adPlatformOther}
              onChange={(e) => setAdPlatformOther(e.target.value)}
              placeholder="例）YouTube広告、X広告、LINE広告"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            {errors.adPlatformOther && <p className="mt-1 text-xs text-red-600">{errors.adPlatformOther}</p>}
          </div>
        )}
      </div>

      <RouteUrlFields
        title="誘導元URL（LP）"
        description="広告やSNSから最初に開くLPを複数登録できます。URLごとに個別のアクセス計測URLが発行されます。"
        items={sourceUrls}
        addLabel="誘導元を追加"
        urlPlaceholder="https://example.com/lp/summer"
        onAdd={() => setSourceUrls((prev) => [...prev, { label: "", url: "" }])}
        onRemove={(index) => setSourceUrls((prev) => prev.filter((_, i) => i !== index))}
        onUpdate={(index, field, value) => updateRouteUrl(setSourceUrls, index, field, value)}
        error={errors.sourceUrls}
        startNumber={1}
        stepType="誘導元"
      />

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="block text-sm font-medium text-slate-700">経由地点（任意）</span>
          <button
            type="button"
            onClick={addWaypoint}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
          >
            <Plus size={14} />
            追加
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-2">
          誘導元URLと誘導先URLの間に複数の経由地点がある場合、順番に追加してください。各経由地点にも計測URLが自動発行されます。
          「URL」には次のステップの計測URLを設定すると、経由1→経由2→…→誘導先の順に計測しながら遷移する流れを作れます
          （保存後、「次へ」ボタンで自動設定できます）。
        </p>
        {waypoints.length > 0 && (
          <div className="space-y-2">
            {waypoints.map((w, i) => {
              const nextStepUrl = i < sortedInitialWaypoints.length ? nextStepUrlFor(i) : null;
              return (
              <div key={i} className="relative flex items-start gap-2 rounded-md border border-slate-200 p-2.5">
                <div className="w-20 shrink-0">
                  <span className="block text-sm font-bold text-emerald-700">
                    {sourceUrls.length + i + 1}つ目
                  </span>
                  <span className="mt-0.5 block text-[11px] font-medium text-slate-400">経由地点</span>
                </div>
                <div className="flex-1 space-y-1.5">
                  <input
                    value={w.label}
                    onChange={(e) => updateWaypoint(i, "label", e.target.value)}
                    placeholder={`経由地点${i + 1}の名前（任意）`}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      value={w.url}
                      onChange={(e) => updateWaypoint(i, "url", e.target.value)}
                      type="url"
                      placeholder="https://example.com/step"
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    {nextStepUrl && (
                      <button
                        type="button"
                        onClick={() => updateWaypoint(i, "url", nextStepUrl)}
                        title="次のステップの計測URLを自動設定"
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <ArrowRight size={12} />
                        次へ
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeWaypoint(i)}
                  title="この経由地点を削除"
                  className="mt-1 shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              );
            })}
          </div>
        )}
        {errors.waypoints && <p className="mt-1 text-xs text-red-600">{errors.waypoints}</p>}
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-700 mb-1.5">誘導先の種類</span>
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

      <RouteUrlFields
        title={`誘導先URL（${DESTINATION_TYPE_LABELS[destinationType]}）`}
        description="公式LINEやアフィリエイトなどの誘導先を複数登録できます。URLごとに個別のクリック計測URLが発行されます。"
        items={destinationUrls}
        addLabel="誘導先を追加"
        urlPlaceholder={DESTINATION_URL_PLACEHOLDER[destinationType]}
        onAdd={() => setDestinationUrls((prev) => [...prev, { label: "", url: "" }])}
        onRemove={(index) => setDestinationUrls((prev) => prev.filter((_, i) => i !== index))}
        onUpdate={(index, field, value) => updateRouteUrl(setDestinationUrls, index, field, value)}
        error={errors.destinationUrls}
        startNumber={sourceUrls.length + waypoints.length + 1}
        stepType="誘導先"
      />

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

function RouteUrlFields({
  title,
  description,
  items,
  addLabel,
  urlPlaceholder,
  onAdd,
  onRemove,
  onUpdate,
  error,
  startNumber,
  stepType,
}: {
  title: string;
  description: string;
  items: RouteUrlInput[];
  addLabel: string;
  urlPlaceholder: string;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onUpdate: (index: number, field: keyof RouteUrlInput, value: string) => void;
  error?: string;
  startNumber: number;
  stepType: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">{title} <span className="text-red-500">*</span></span>
        <button type="button" onClick={onAdd} className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline">
          <Plus size={14} />{addLabel}
        </button>
      </div>
      <p className="mb-2 text-xs text-slate-500">{description}</p>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={index} className="relative flex items-start gap-2 rounded-md border border-slate-200 p-2.5">
            <div className="w-20 shrink-0">
              <span className="block text-sm font-bold text-emerald-700">{startNumber + index}つ目</span>
              <span className="mt-0.5 block text-[11px] font-medium text-slate-400">{stepType}</span>
            </div>
            <div className="flex-1 space-y-1.5">
              <input value={item.label} onChange={(e) => onUpdate(index, "label", e.target.value)} placeholder="名前（任意）" className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
              <input type="url" value={item.url} onChange={(e) => onUpdate(index, "url", e.target.value)} placeholder={urlPlaceholder} className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
            </div>
            <button type="button" disabled={items.length === 1} onClick={() => onRemove(index)} title="このURLを削除" className="mt-1 shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
