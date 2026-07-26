import { createElement } from "react";
import { NextResponse, type NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { buildReportData, isReportError, resolveReportCount, resolveReportPeriod } from "@/lib/reports/build-report";
import { generateReportNarrative } from "@/lib/gemini";
import { ReportPdfDocument } from "@/lib/reports/ReportPdfDocument";
import type { ProductCategory } from "@/lib/types";

export const runtime = "nodejs";

// お客様送付用のPDFレポートを生成する。集計データに加え、プロダクト種別（求人/集客/インストール）に
// 応じた解説文をGemini APIで生成し、PDFに差し込んで返す。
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
  const count = resolveReportCount(period, searchParams.get("count"));

  const report = await buildReportData(supabase, productId, period, count);
  if (isReportError(report)) {
    return NextResponse.json({ error: report.message }, { status: report.status });
  }

  const category = (report.product.category as ProductCategory) || "lead_gen";
  const narrative = await generateReportNarrative(report, category);

  // ReportPdfDocument はカスタムコンポーネントのため、renderToBuffer が要求する
  // ReactElement<DocumentProps> とは型上一致しないが、実体は <Document> を返す。
  const pdfElement = createElement(ReportPdfDocument, { report, category, narrative }) as Parameters<
    typeof renderToBuffer
  >[0];
  const pdfBuffer = await renderToBuffer(pdfElement);

  const filename = `report_${period}_${report.generatedAt.slice(0, 10)}.pdf`;
  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}"`,
    },
  });
}
