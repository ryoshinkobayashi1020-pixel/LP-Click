"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { getSupabasePublicClient } from "@/lib/supabase/public-client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// 誘導先クリック計測ページ: クリック日時を保存し、白画面を約0.1〜0.5秒表示後、
// 誘導先（公式LINE／アフィリエイト／その他アプリ）へ自動遷移する。
export default function DestinationClickMeasurementPage() {
  const params = useParams<{ id: string }>();
  const recorded = useRef(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;

    if (!isSupabaseConfigured()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- surface misconfiguration instead of crashing
      setNotFound(true);
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    async function run() {
      const supabase = getSupabasePublicClient();
      const { data: lp } = await supabase.from("lps").select("destination_url").eq("id", params.id).maybeSingle();

      if (!lp) {
        setNotFound(true);
        return;
      }

      await supabase.from("click_logs").insert({ lp_id: params.id });

      const delayMs = 100 + Math.random() * 400; // 0.1〜0.5秒
      timer = setTimeout(() => {
        window.location.replace(lp.destination_url);
      }, delayMs);
    }

    run();
    return () => clearTimeout(timer);
  }, [params.id]);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      {notFound && <p className="text-sm text-slate-400">無効な計測URLです。</p>}
    </div>
  );
}
