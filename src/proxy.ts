import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// 認証不要な公開パス（ログイン・新規登録画面と計測用リダイレクトページ）
function isPublicPath(pathname: string) {
  if (pathname === "/login") return true;
  if (pathname === "/signup") return true;
  if (pathname.startsWith("/t/")) return true;
  if (pathname.startsWith("/go/")) return true;
  return false;
}

export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    // 本番ビルドで環境変数の設定漏れがあった場合は「開けっ放し」にせず、
    // 全ページを閉じるフェイルセーフにする（誰でも管理画面が見える事故を防ぐ）。
    if (process.env.NODE_ENV === "production") {
      return new NextResponse("Service Unavailable: Supabase is not configured.", { status: 503 });
    }
    // ローカル開発時のみ、認証チェックをスキップして画面のレイアウト確認を許可する。
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const { data } = await supabase.auth.getClaims();
  const isAuthed = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  if (!isAuthed && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (isAuthed && (pathname === "/login" || pathname === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
