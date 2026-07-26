import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { buildCsv } from "@/lib/csv";
import { buildReportData, isReportError, resolveReportCount, resolveReportPeriod } from "@/lib/reports/build-report";

// プロダクトごとの週次・月次レポートAPI。認証済みユーザーのセッションを使うため、
// RLSにより自社のデータのみが返る。
export async function GET(request: NextRequest, { params }: { params: Promise<{ productId: string }> }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabaseが未設定です。" }, { status: 503 });
  }

  const { productId } = await params;
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "認証が必要です。" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const period = resolveReportPeriod(searchParams.get("period"));
  const format = searchParams.get("format") === "csv" ? "csv" : "json";
  const count = resolveReportCount(period, searchParams.get("count"));

  const report = await buildReportData(supabase, productId, period, count);
  if (isReportError(report)) {
    return NextResponse.json({ error: report.message }, { status: report.status });
  }

  if (format === "csv") {
    const header = ["期間", "アクセス数", "クリック数", "CV率(%)"];
    const csvRows = report.rows.map((r) => [r.label, r.access, r.click, r.cvRate]);
    const csv = buildCsv(header, csvRows);
    const datePart = report.generatedAt.slice(0, 10);
    const filename = `report_${period}_${datePart}.csv`;
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}"`,
      },
    });
  }

  return NextResponse.json(report);
}
