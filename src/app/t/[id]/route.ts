import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicClient } from "@/lib/supabase/public-client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// LPアクセス計測ページ: アクセス日時を保存後、LPへ即座にリダイレクトする。
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) {
    return new NextResponse("Supabaseが未設定です。", { status: 503 });
  }

  const { id } = await params;
  const supabase = getSupabasePublicClient();

  const { data: lp } = await supabase.from("lps").select("lp_url").eq("id", id).maybeSingle();

  if (!lp) {
    return new NextResponse("無効な計測URLです。", { status: 404 });
  }

  await supabase.from("access_logs").insert({ lp_id: id });

  return NextResponse.redirect(lp.lp_url, { status: 307 });
}
