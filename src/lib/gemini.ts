import { PRODUCT_CATEGORY_LABELS, type ProductCategory } from "@/lib/types";
import type { ReportData } from "@/lib/reports/build-report";

const GEMINI_MODEL = "gemini-3.1-flash-lite";

const CATEGORY_CONTEXT: Record<ProductCategory, string> = {
  recruitment:
    "このプロダクトは「求人」領域の施策です。アクセス数は求人ページ・LPへの流入数、クリック数は応募フォームやエントリーへの遷移数（=応募・エントリー行動）を表します。CV率は「応募率」に相当します。採用活動の観点から、応募率の増減が採用計画にどう影響するか、どの広告媒体・誘導が優れた応募獲得につながっているか、応募者体験の改善余地などを踏まえて解説してください。",
  lead_gen:
    "このプロダクトは「集客」領域の施策です。アクセス数は集客LPへの流入数、クリック数は問い合わせ・資料請求・LINE登録などのリード獲得行動を表します。CV率は「リード獲得率」に相当します。マーケティング施策の観点から、リード獲得率の増減が広告費対効果にどう影響するか、どの広告媒体・誘導が優れたリード獲得につながっているか、集客チャネル最適化の余地などを踏まえて解説してください。",
  install:
    "このプロダクトは「インストール」領域の施策です。アクセス数はアプリ紹介ページ・LPへの流入数、クリック数はアプリのインストール・ダウンロード行動を表します。CV率は「インストール率」に相当します。ユーザー獲得の観点から、インストール率の増減が広告費対効果（CPI）にどう影響するか、どの広告媒体・誘導が優れたインストール獲得につながっているか、ストア導線や訴求内容の改善余地などを踏まえて解説してください。",
};

const ACTION_LABEL: Record<ProductCategory, string> = {
  recruitment: "応募",
  lead_gen: "リード獲得",
  install: "インストール",
};

function buildPrompt(report: ReportData, category: ProductCategory): string {
  const periodLabel = report.period === "weekly" ? "週次" : "月次";
  const categoryLabel = PRODUCT_CATEGORY_LABELS[category];
  const rowsText =
    report.rows.map((r) => `- ${r.label}: アクセス${r.access}件 / クリック${r.click}件 / CV率${r.cvRate}%`).join("\n") ||
    "（データなし）";
  const lpText =
    report.lpBreakdown
      .map((lp) => `- ${lp.lpName}: アクセス${lp.access}件 / クリック${lp.click}件 / CV率${lp.cvRate}%`)
      .join("\n") || "（誘導データなし）";

  return `あなたはWebマーケティングの分析レポートを作成するアナリストです。
以下のデータをもとに、クライアント企業に送付する${periodLabel}レポート用の解説文を、丁寧な日本語のビジネス文章で作成してください。

【プロダクト情報】
プロダクト名: ${report.product.name}
種別: ${categoryLabel}
${CATEGORY_CONTEXT[category]}

【${periodLabel}データ（直近${report.rows.length}期間）】
${rowsText}

【誘導（LP）別の内訳（対象期間の累計）】
${lpText}

【出力要件】
- 数字の羅列ではなく、傾向や背景、示唆を含めた解説にすること
- 次の3つの見出しに分けて記述すること: 「概要」「${periodLabel}の推移について」「誘導別の傾向と今後の示唆」
- 各見出しの本文は2〜4文程度の段落とすること
- 断定しすぎず、データから読み取れる範囲で客観的に記述すること
- 見出しは「## 見出し」の形式で書くこと
- 全体で400〜600文字程度にまとめること`;
}

function buildFallbackNarrative(report: ReportData, category: ProductCategory): string {
  const periodLabel = report.period === "weekly" ? "週次" : "月次";
  const totalAccess = report.rows.reduce((sum, r) => sum + r.access, 0);
  const totalClick = report.rows.reduce((sum, r) => sum + r.click, 0);
  const avgCv = totalAccess > 0 ? ((totalClick / totalAccess) * 100).toFixed(1) : "0.0";
  const topLp = report.lpBreakdown[0];
  const action = ACTION_LABEL[category];

  const trendLine =
    report.rows.length > 0
      ? `期間ごとの詳細は下表の通りです。直近${report.rows.length}期間の推移から、アクセス数と${action}数のバランスをご確認いただけます。`
      : "対象期間内のデータがまだ蓄積されていないため、今後の計測結果にもとづいた分析を継続します。";

  const lpLine = topLp
    ? `最もアクセスが多かった誘導は「${topLp.lpName}」（アクセス${topLp.access}件・CV率${topLp.cvRate}%）でした。誘導ごとのCV率の差を踏まえ、成果の高い施策への予算配分をご検討ください。`
    : "対象期間中に発生した誘導データはありませんでした。";

  return [
    "## 概要",
    `対象期間における累計アクセス数は${totalAccess}件、累計${action}数は${totalClick}件、平均CV率は${avgCv}%でした。`,
    `## ${periodLabel}の推移について`,
    trendLine,
    "## 誘導別の傾向と今後の示唆",
    lpLine,
  ].join("\n\n");
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

// レポートデータをもとに、プロダクト種別（求人/集客/インストール）に応じた解説文をGemini APIで生成する。
// APIキー未設定・呼び出し失敗時は簡易テンプレート文にフォールバックし、PDF生成自体は止めない。
export async function generateReportNarrative(report: ReportData, category: ProductCategory): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return buildFallbackNarrative(report, category);
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt(report, category) }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
        }),
      }
    );
    if (!res.ok) {
      return buildFallbackNarrative(report, category);
    }
    const data = (await res.json()) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return text.trim() || buildFallbackNarrative(report, category);
  } catch {
    return buildFallbackNarrative(report, category);
  }
}
