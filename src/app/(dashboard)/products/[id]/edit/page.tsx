"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useData } from "@/lib/data-context";
import type { ProductInput } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { ProductForm } from "@/components/ProductForm";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { getProduct, updateProduct } = useData();
  const product = getProduct(params.id);
  const [error, setError] = useState<string | null>(null);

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

  async function handleSubmit(input: ProductInput) {
    setError(null);
    try {
      await updateProduct(params.id, input);
      router.push(`/products/${params.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "更新に失敗しました");
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Link
        href={`/products/${params.id}`}
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={16} />
        プロダクト詳細に戻る
      </Link>
      <PageHeader title={`「${product.name}」を編集`} />
      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}
      <ProductForm
        initial={product}
        submitLabel="更新する"
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/products/${params.id}`)}
      />
    </div>
  );
}
