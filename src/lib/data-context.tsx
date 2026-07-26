"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/config";
import type { Database } from "./supabase/database.types";
import type {
  AccessLog,
  ClickLog,
  DestinationUrl,
  DestinationUrlLog,
  LP,
  LPInput,
  Product,
  ProductInput,
  RouteUrlInput,
  SourceUrl,
  SourceUrlLog,
  Waypoint,
  WaypointInput,
  WaypointLog,
} from "./types";

type DataContextValue = {
  ready: boolean;
  products: Product[];
  lps: LP[];
  accessLogs: AccessLog[];
  clickLogs: ClickLog[];
  waypoints: Waypoint[];
  waypointLogs: WaypointLog[];
  sourceUrls: SourceUrl[];
  destinationUrls: DestinationUrl[];
  sourceUrlLogs: SourceUrlLog[];
  destinationUrlLogs: DestinationUrlLog[];
  getProduct: (id: string) => Product | undefined;
  createProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, input: ProductInput) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  getLp: (id: string) => LP | undefined;
  getWaypointsForLp: (lpId: string) => Waypoint[];
  getSourceUrlsForLp: (lpId: string) => SourceUrl[];
  getDestinationUrlsForLp: (lpId: string) => DestinationUrl[];
  createLp: (input: LPInput) => Promise<LP>;
  updateLp: (id: string, input: LPInput) => Promise<void>;
  deleteLp: (id: string) => Promise<void>;
};

const DataContext = createContext<DataContextValue | null>(null);

function mapProduct(row: Database["public"]["Tables"]["products"]["Row"]): Product {
  return {
    id: row.id,
    name: row.name,
    memo: row.memo,
    category: row.category ?? "lead_gen",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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
    adPlatform: row.ad_platform ?? "instagram",
    adPlatformOther: row.ad_platform_other ?? "",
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

function mapWaypoint(row: Database["public"]["Tables"]["waypoints"]["Row"]): Waypoint {
  return {
    id: row.id,
    lpId: row.lp_id,
    position: row.position,
    label: row.label,
    url: row.url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapWaypointLog(row: Database["public"]["Tables"]["waypoint_logs"]["Row"]): WaypointLog {
  return { id: row.id, waypointId: row.waypoint_id, timestamp: row.occurred_at };
}

function mapSourceUrl(row: Database["public"]["Tables"]["source_urls"]["Row"]): SourceUrl {
  return { id: row.id, lpId: row.lp_id, position: row.position, label: row.label, url: row.url, createdAt: row.created_at, updatedAt: row.updated_at };
}

function mapDestinationUrl(row: Database["public"]["Tables"]["destination_urls"]["Row"]): DestinationUrl {
  return { id: row.id, lpId: row.lp_id, position: row.position, label: row.label, url: row.url, createdAt: row.created_at, updatedAt: row.updated_at };
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [lps, setLps] = useState<LP[]>([]);
  const [accessLogs, setAccessLogs] = useState<AccessLog[]>([]);
  const [clickLogs, setClickLogs] = useState<ClickLog[]>([]);
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [waypointLogs, setWaypointLogs] = useState<WaypointLog[]>([]);
  const [sourceUrls, setSourceUrls] = useState<SourceUrl[]>([]);
  const [destinationUrls, setDestinationUrls] = useState<DestinationUrl[]>([]);
  const [sourceUrlLogs, setSourceUrlLogs] = useState<SourceUrlLog[]>([]);
  const [destinationUrlLogs, setDestinationUrlLogs] = useState<DestinationUrlLog[]>([]);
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
      const [productsRes, lpsRes, accessRes, clickRes, waypointsRes, waypointLogsRes, sourcesRes, destinationsRes, sourceLogsRes, destinationLogsRes] = await Promise.all([
        supabase.from("products").select("*").order("created_at", { ascending: false }),
        supabase.from("lps").select("*").order("created_at", { ascending: false }),
        supabase.from("access_logs").select("*"),
        supabase.from("click_logs").select("*"),
        supabase.from("waypoints").select("*").order("position", { ascending: true }),
        supabase.from("waypoint_logs").select("*"),
        supabase.from("source_urls").select("*").order("position", { ascending: true }),
        supabase.from("destination_urls").select("*").order("position", { ascending: true }),
        supabase.from("source_url_logs").select("*"),
        supabase.from("destination_url_logs").select("*"),
      ]);

      if (cancelled) return;

      const firstError = productsRes.error ?? lpsRes.error ?? accessRes.error ?? clickRes.error;
      if (firstError) {
        setError(firstError.message);
        setReady(true);
        return;
      }

      const optionalSchemaError =
        waypointsRes.error ?? waypointLogsRes.error ?? sourcesRes.error ?? destinationsRes.error ??
        sourceLogsRes.error ?? destinationLogsRes.error;
      if (optionalSchemaError) {
        setConfigWarning(
          "複数URL機能のSupabaseテーブルが未反映です。画面は確認できますが、複数URLを保存する前に supabase/schema.sql をSQL Editorで実行してください。"
        );
      }

      setProducts((productsRes.data ?? []).map(mapProduct));
      setLps((lpsRes.data ?? []).map(mapLp));
      const loadedSources = sourcesRes.error ? [] : (sourcesRes.data ?? []).map(mapSourceUrl);
      const loadedDestinations = destinationsRes.error ? [] : (destinationsRes.data ?? []).map(mapDestinationUrl);
      const sourceById = new Map(loadedSources.map((item) => [item.id, item]));
      const destinationById = new Map(loadedDestinations.map((item) => [item.id, item]));
      setAccessLogs([
        ...(accessRes.data ?? []).map(mapLog),
        ...(sourceLogsRes.error ? [] : sourceLogsRes.data ?? []).flatMap((row) => {
          const source = sourceById.get(row.source_url_id);
          return source ? [{ id: row.id, lpId: source.lpId, timestamp: row.occurred_at }] : [];
        }),
      ]);
      setClickLogs([
        ...(clickRes.data ?? []).map(mapLog),
        ...(destinationLogsRes.error ? [] : destinationLogsRes.data ?? []).flatMap((row) => {
          const destination = destinationById.get(row.destination_url_id);
          return destination ? [{ id: row.id, lpId: destination.lpId, timestamp: row.occurred_at }] : [];
        }),
      ]);
      setWaypoints(waypointsRes.error ? [] : (waypointsRes.data ?? []).map(mapWaypoint));
      setWaypointLogs(waypointLogsRes.error ? [] : (waypointLogsRes.data ?? []).map(mapWaypointLog));
      setSourceUrls(loadedSources);
      setDestinationUrls(loadedDestinations);
      setSourceUrlLogs((sourceLogsRes.error ? [] : sourceLogsRes.data ?? []).map((row) => ({ id: row.id, sourceUrlId: row.source_url_id, timestamp: row.occurred_at })));
      setDestinationUrlLogs((destinationLogsRes.error ? [] : destinationLogsRes.data ?? []).map((row) => ({ id: row.id, destinationUrlId: row.destination_url_id, timestamp: row.occurred_at })));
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
      .insert({ name: input.name, memo: input.memo, category: input.category })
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
      .update({ name: input.name, memo: input.memo, category: input.category })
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
      setWaypoints((prevWaypoints) => {
        const removedWaypointIds = new Set(
          prevWaypoints.filter((w) => removedLpIds.has(w.lpId)).map((w) => w.id)
        );
        setWaypointLogs((prev) => prev.filter((wl) => !removedWaypointIds.has(wl.waypointId)));
        return prevWaypoints.filter((w) => !removedLpIds.has(w.lpId));
      });
      return prevLps.filter((l) => l.productId !== id);
    });
  }, []);

  const getLp = useCallback((id: string) => lps.find((l) => l.id === id), [lps]);

  const getWaypointsForLp = useCallback(
    (lpId: string) => waypoints.filter((w) => w.lpId === lpId).sort((a, b) => a.position - b.position),
    [waypoints]
  );
  const getSourceUrlsForLp = useCallback(
    (lpId: string) => sourceUrls.filter((item) => item.lpId === lpId).sort((a, b) => a.position - b.position),
    [sourceUrls]
  );
  const getDestinationUrlsForLp = useCallback(
    (lpId: string) => destinationUrls.filter((item) => item.lpId === lpId).sort((a, b) => a.position - b.position),
    [destinationUrls]
  );

  const syncRouteUrls = useCallback(async (
    lpId: string,
    kind: "source_urls" | "destination_urls",
    existing: Array<SourceUrl | DestinationUrl>,
    next: RouteUrlInput[]
  ) => {
    const supabase = getSupabaseBrowserClient();
    const sortedExisting = [...existing].sort((a, b) => a.position - b.position);
    const operations: PromiseLike<unknown>[] = [];
    for (let index = 0; index < Math.max(sortedExisting.length, next.length); index++) {
      const current = sortedExisting[index];
      const replacement = next[index];
      if (current && replacement) {
        operations.push(supabase.from(kind).update({ label: replacement.label, url: replacement.url }).eq("id", current.id));
      } else if (current) {
        operations.push(supabase.from(kind).delete().eq("id", current.id));
      } else if (replacement) {
        operations.push(supabase.from(kind).insert({ lp_id: lpId, position: index + 1, label: replacement.label, url: replacement.url }));
      }
    }
    await Promise.all(operations);
    const { data, error } = await supabase.from(kind).select("*").eq("lp_id", lpId).order("position");
    if (error) throw new Error(error.message);
    return data ?? [];
  }, []);

  // 経由地点リストをDBへ同期する（同じ位置のものは更新してログを保持し、
  // はみ出た分だけ削除・追加する）
  const syncWaypoints = useCallback(async (lpId: string, existing: Waypoint[], next: WaypointInput[]) => {
    const supabase = getSupabaseBrowserClient();
    const sortedExisting = [...existing].sort((a, b) => a.position - b.position);
    const ops: PromiseLike<unknown>[] = [];

    for (let i = 0; i < Math.max(sortedExisting.length, next.length); i++) {
      const position = i + 1;
      const existingRow = sortedExisting[i];
      const nextRow = next[i];

      if (existingRow && nextRow) {
        ops.push(
          supabase
            .from("waypoints")
            .update({ label: nextRow.label, url: nextRow.url })
            .eq("id", existingRow.id)
        );
      } else if (existingRow && !nextRow) {
        ops.push(supabase.from("waypoints").delete().eq("id", existingRow.id));
      } else if (!existingRow && nextRow) {
        ops.push(
          supabase.from("waypoints").insert({ lp_id: lpId, position, label: nextRow.label, url: nextRow.url })
        );
      }
    }

    await Promise.all(ops);

    const { data, error } = await supabase.from("waypoints").select("*").eq("lp_id", lpId).order("position");
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapWaypoint);
  }, []);

  const createLp = useCallback(
    async (input: LPInput) => {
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
          ad_platform: input.adPlatform,
          ad_platform_other: input.adPlatformOther,
          published: input.published,
        })
        .select()
        .single();
      if (error || !data) throw new Error(error?.message ?? "誘導の作成に失敗しました");
      const lp = mapLp(data);
      setLps((prev) => [lp, ...prev]);

      if (input.waypoints.length > 0) {
        const created = await syncWaypoints(lp.id, [], input.waypoints);
        setWaypoints((prev) => [...prev, ...created]);
      }
      const [createdSources, createdDestinations] = await Promise.all([
        syncRouteUrls(lp.id, "source_urls", [], input.sourceUrls),
        syncRouteUrls(lp.id, "destination_urls", [], input.destinationUrls),
      ]);
      setSourceUrls((prev) => [...prev, ...createdSources.map(mapSourceUrl)]);
      setDestinationUrls((prev) => [...prev, ...createdDestinations.map(mapDestinationUrl)]);

      return lp;
    },
    [syncRouteUrls, syncWaypoints]
  );

  const updateLp = useCallback(
    async (id: string, input: LPInput) => {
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
          ad_platform: input.adPlatform,
          ad_platform_other: input.adPlatformOther,
          published: input.published,
        })
        .eq("id", id)
        .select()
        .single();
      if (error || !data) throw new Error(error?.message ?? "誘導の更新に失敗しました");
      const lp = mapLp(data);
      setLps((prev) => prev.map((l) => (l.id === id ? lp : l)));

      const existingWaypoints = waypoints.filter((w) => w.lpId === id);
      const syncedWaypoints = await syncWaypoints(id, existingWaypoints, input.waypoints);
      setWaypoints((prev) => [...prev.filter((w) => w.lpId !== id), ...syncedWaypoints]);
      const [syncedSources, syncedDestinations] = await Promise.all([
        syncRouteUrls(id, "source_urls", sourceUrls.filter((item) => item.lpId === id), input.sourceUrls),
        syncRouteUrls(id, "destination_urls", destinationUrls.filter((item) => item.lpId === id), input.destinationUrls),
      ]);
      setSourceUrls((prev) => [...prev.filter((item) => item.lpId !== id), ...syncedSources.map(mapSourceUrl)]);
      setDestinationUrls((prev) => [...prev.filter((item) => item.lpId !== id), ...syncedDestinations.map(mapDestinationUrl)]);
    },
    [destinationUrls, sourceUrls, syncRouteUrls, syncWaypoints, waypoints]
  );

  const deleteLp = useCallback(async (id: string) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("lps").delete().eq("id", id);
    if (error) throw new Error(error.message);
    setLps((prev) => prev.filter((l) => l.id !== id));
    setAccessLogs((prev) => prev.filter((a) => a.lpId !== id));
    setClickLogs((prev) => prev.filter((c) => c.lpId !== id));
    setWaypoints((prev) => {
      const removedWaypointIds = new Set(prev.filter((w) => w.lpId === id).map((w) => w.id));
      setWaypointLogs((prevLogs) => prevLogs.filter((wl) => !removedWaypointIds.has(wl.waypointId)));
      return prev.filter((w) => w.lpId !== id);
    });
    setSourceUrls((prev) => prev.filter((item) => item.lpId !== id));
    setDestinationUrls((prev) => prev.filter((item) => item.lpId !== id));
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      ready,
      products,
      lps,
      accessLogs,
      clickLogs,
      waypoints,
      waypointLogs,
      sourceUrls,
      destinationUrls,
      sourceUrlLogs,
      destinationUrlLogs,
      getProduct,
      createProduct,
      updateProduct,
      deleteProduct,
      getLp,
      getWaypointsForLp,
      getSourceUrlsForLp,
      getDestinationUrlsForLp,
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
      waypoints,
      waypointLogs,
      sourceUrls,
      destinationUrls,
      sourceUrlLogs,
      destinationUrlLogs,
      getProduct,
      createProduct,
      updateProduct,
      deleteProduct,
      getLp,
      getWaypointsForLp,
      getSourceUrlsForLp,
      getDestinationUrlsForLp,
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
