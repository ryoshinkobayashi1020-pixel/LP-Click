"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useData } from "@/lib/data-context";
import type { LPInput } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { LpForm } from "@/components/LpForm";

function NewLpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultProductId = searchParams.get("product") ?? undefined;
  const { products, createLp } = useData();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(input: LPInput) {
    setError(null);
    try {
      const lp = await createLp(input);
      router.push(`/lps/${lp.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "作成に失敗しました");
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Link href="/lps" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} />
        誘導一覧に戻る
      </Link>
      <PageHeader title="新規誘導作成" description="プロダクトを選び、誘導名・誘導元URL・誘導先URLを登録すると計測URLとQRコードが自動生成されます。" />
      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}
      <LpForm
        products={products}
        defaultProductId={defaultProductId}
        submitLabel="作成する"
        onSubmit={handleSubmit}
        onCancel={() => router.push("/lps")}
      />
    </div>
  );
}

export default function NewLpPage() {
  return (
    <Suspense fallback={null}>
      <NewLpForm />
    </Suspense>
  );
}
