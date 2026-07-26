import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicClient } from "@/lib/supabase/public-client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) return new NextResponse("Supabaseが未設定です。", { status: 503 });
  const { id } = await params;
  const supabase = getSupabasePublicClient();
  const { data } = await supabase.from("destination_urls").select("url").eq("id", id).maybeSingle();
  if (!data) return new NextResponse("無効な計測URLです。", { status: 404 });
  await supabase.from("destination_url_logs").insert({ destination_url_id: id });
  return NextResponse.redirect(data.url, { status: 307 });
}
