"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/config";
import type { Database } from "./supabase/database.types";
import type { AccessLog, ClickLog, LP, LPInput, Product, ProductInput } from "./types";

type DataContextValue = {
  ready: boolean;
  products: Product[];
  lps: LP[];
  accessLogs: AccessLog[];
  clickLogs: ClickLog[];
  getProduct: (id: string) => Product | undefined;
  createProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, input: ProductInput) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  getLp: (id: string) => LP | undefined;
  createLp: (input: LPInput) => Promise<LP>;
  updateLp: (id: string, input: LPInput) => Promise<void>;
  deleteLp: (id: string) => Promise<void>;
};

const DataContext = createContext<DataContextValue | null>(null);

function mapProduct(row: Database["public"]["Tables"]["products"]["Row"]): Product {
  return { id: row.id, name: row.name, memo: row.memo, createdAt: row.created_at, updatedAt: row.updated_at };
}

function mapLp(row: Database["public"]["Tables"]["lps"]["Row"]): LP {
  return {
    id: row.id,
    productId: row.product_id,
    name: row.name,
    memo: row.memo,
    lpUrl: row.lp_url,
    destinationType: row.destination_type,
    destinationUrl: row.destination_url,
    published: row.published,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLog(
  row: Database["public"]["Tables"]["access_logs"]["Row"] | Database["public"]["Tables"]["click_logs"]["Row"]
): AccessLog {
  return { id: row.id, lpId: row.lp_id, timestamp: row.occurred_at };
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [lps, setLps] = useState<LP[]>([]);
  const [accessLogs, setAccessLogs] = useState<AccessLog[]>([]);
  const [clickLogs, setClickLogs] = useState<ClickLog[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configWarning, setConfigWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- surface misconfiguration instead of crashing
      setConfigWarning(
        "Supabaseが未設定です。.env.local に NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_ANON_KEY を設定してください。（現在は空のデータで画面のみ表示しています）"
      );
      setReady(true);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    let cancelled = false;

    async function load() {
      const [productsRes, lpsRes, accessRes, clickRes] = await Promise.all([
        supabase.from("products").select("*").order("created_at", { ascending: false }),
        supabase.from("lps").select("*").order("created_at", { ascending: false }),
        supabase.from("access_logs").select("*"),
        supabase.from("click_logs").select("*"),
      ]);

      if (cancelled) return;

      const firstError = productsRes.error ?? lpsRes.error ?? accessRes.error ?? clickRes.error;
      if (firstError) {
        setError(firstError.message);
        setReady(true);
        return;
      }

      setProducts((productsRes.data ?? []).map(mapProduct));
      setLps((lpsRes.data ?? []).map(mapLp));
      setAccessLogs((accessRes.data ?? []).map(mapLog));
      setClickLogs((clickRes.data ?? []).map(mapLog));
      setReady(true);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const getProduct = useCallback((id: string) => products.find((p) => p.id === id), [products]);

  const createProduct = useCallback(async (input: ProductInput) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("products")
      .insert({ name: input.name, memo: input.memo })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "プロダクトの作成に失敗しました");
    const product = mapProduct(data);
    setProducts((prev) => [product, ...prev]);
    return product;
  }, []);

  const updateProduct = useCallback(async (id: string, input: ProductInput) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("products")
      .update({ name: input.name, memo: input.memo })
      .eq("id", id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "プロダクトの更新に失敗しました");
    const product = mapProduct(data);
    setProducts((prev) => prev.map((p) => (p.id === id ? product : p)));
  }, []);

  const deleteProduct = useCallback(async (id: string) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw new Error(error.message);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setLps((prevLps) => {
      const removedLpIds = new Set(prevLps.filter((l) => l.productId === id).map((l) => l.id));
      setAccessLogs((prev) => prev.filter((a) => !removedLpIds.has(a.lpId)));
      setClickLogs((prev) => prev.filter((c) => !removedLpIds.has(c.lpId)));
      return prevLps.filter((l) => l.productId !== id);
    });
  }, []);

  const getLp = useCallback((id: string) => lps.find((l) => l.id === id), [lps]);

  const createLp = useCallback(async (input: LPInput) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("lps")
      .insert({
        product_id: input.productId,
        name: input.name,
        memo: input.memo,
        lp_url: input.lpUrl,
        destination_type: input.destinationType,
        destination_url: input.destinationUrl,
        published: input.published,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "LPの作成に失敗しました");
    const lp = mapLp(data);
    setLps((prev) => [lp, ...prev]);
    return lp;
  }, []);

  const updateLp = useCallback(async (id: string, input: LPInput) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("lps")
      .update({
        product_id: input.productId,
        name: input.name,
        memo: input.memo,
        lp_url: input.lpUrl,
        destination_type: input.destinationType,
        destination_url: input.destinationUrl,
        published: input.published,
      })
      .eq("id", id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? "LPの更新に失敗しました");
    const lp = mapLp(data);
    setLps((prev) => prev.map((l) => (l.id === id ? lp : l)));
  }, []);

  const deleteLp = useCallback(async (id: string) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("lps").delete().eq("id", id);
    if (error) throw new Error(error.message);
    setLps((prev) => prev.filter((l) => l.id !== id));
    setAccessLogs((prev) => prev.filter((a) => a.lpId !== id));
    setClickLogs((prev) => prev.filter((c) => c.lpId !== id));
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      ready,
      products,
      lps,
      accessLogs,
      clickLogs,
      getProduct,
      createProduct,
      updateProduct,
      deleteProduct,
      getLp,
      createLp,
      updateLp,
      deleteLp,
    }),
    [
      ready,
      products,
      lps,
      accessLogs,
      clickLogs,
      getProduct,
      createProduct,
      updateProduct,
      deleteProduct,
      getLp,
      createLp,
      updateLp,
      deleteLp,
    ]
  );

  if (!ready) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">読み込み中…</div>;
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 px-4 text-center text-sm text-red-500">
        <p>データの取得に失敗しました。</p>
        <p className="text-slate-400">{error}</p>
      </div>
    );
  }

  return (
    <DataContext.Provider value={value}>
      {configWarning && (
        <p className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-700">
          {configWarning}
        </p>
      )}
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
