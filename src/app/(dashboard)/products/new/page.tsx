"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useData } from "@/lib/data-context";
import type { ProductInput } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { ProductForm } from "@/components/ProductForm";

export default function NewProductPage() {
  const router = useRouter();
  const { createProduct } = useData();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(input: ProductInput) {
    setError(null);
    try {
      const product = await createProduct(input);
      router.push(`/products/${product.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "作成に失敗しました");
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Link href="/products" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} />
        プロダクト一覧に戻る
      </Link>
      <PageHeader title="新規プロダクト作成" description="プロダクト単位で誘導をまとめて管理・比較できます。" />
      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}
      <ProductForm submitLabel="作成する" onSubmit={handleSubmit} onCancel={() => router.push("/products")} />
    </div>
  );
}
