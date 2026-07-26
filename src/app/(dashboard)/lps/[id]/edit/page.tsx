"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useData } from "@/lib/data-context";
import type { LPInput } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { LpForm } from "@/components/LpForm";

export default function EditLpPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { products, getLp, getWaypointsForLp, getSourceUrlsForLp, getDestinationUrlsForLp, updateLp } = useData();
  const lp = getLp(params.id);
  const [error, setError] = useState<string | null>(null);

  if (!lp) {
    return (
      <div className="space-y-4">
        <Link href="/lps" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft size={16} />
          誘導一覧に戻る
        </Link>
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-400">
          指定された誘導が見つかりません。
        </div>
      </div>
    );
  }

  async function handleSubmit(input: LPInput) {
    setError(null);
    try {
      await updateLp(params.id, input);
      router.push(`/lps/${params.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "更新に失敗しました");
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Link
        href={`/lps/${params.id}`}
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={16} />
        誘導詳細に戻る
      </Link>
      <PageHeader title={`「${lp.name}」を編集`} />
      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}
      <LpForm
        initial={lp}
        initialWaypoints={getWaypointsForLp(lp.id)}
        initialSourceUrls={getSourceUrlsForLp(lp.id)}
        initialDestinationUrls={getDestinationUrlsForLp(lp.id)}
        products={products}
        submitLabel="更新する"
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/lps/${params.id}`)}
      />
    </div>
  );
}
