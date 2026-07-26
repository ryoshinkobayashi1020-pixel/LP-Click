import path from "node:path";
import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer";
import type { ReportData } from "@/lib/reports/build-report";
import { PRODUCT_CATEGORY_LABELS, type ProductCategory } from "@/lib/types";

let fontRegistered = false;
function ensureFontRegistered() {
  if (fontRegistered) return;
  Font.register({
    family: "NotoSansJP",
    fonts: [
      { src: path.join(process.cwd(), "public/fonts/NotoSansJP-Regular.ttf"), fontWeight: "normal" },
      { src: path.join(process.cwd(), "public/fonts/NotoSansJP-Bold.ttf"), fontWeight: "bold" },
    ],
  });
  fontRegistered = true;
}

const styles = StyleSheet.create({
  page: { padding: 32, fontFamily: "NotoSansJP", fontSize: 10, color: "#1e293b" },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 4 },
  subtitle: { fontSize: 10, color: "#64748b", marginBottom: 16 },
  sectionTitle: { fontSize: 12, fontWeight: "bold", marginTop: 16, marginBottom: 6, color: "#047857" },
  paragraph: { marginBottom: 6 },
  paragraphLine: { fontSize: 10, lineHeight: 1.6 },
  table: { marginTop: 8, borderWidth: 1, borderColor: "#e2e8f0" },
  tr: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e2e8f0" },
  thRow: { flexDirection: "row", backgroundColor: "#f1f5f9" },
  th: { flex: 1, padding: 6, fontSize: 9, fontWeight: "bold" },
  thRight: { flex: 1, padding: 6, fontSize: 9, fontWeight: "bold", textAlign: "right" },
  td: { flex: 1, padding: 6, fontSize: 9 },
  tdRight: { flex: 1, padding: 6, fontSize: 9, textAlign: "right" },
  emptyCell: { flex: 1, padding: 10, fontSize: 9, color: "#94a3b8", textAlign: "center" },
  footer: { position: "absolute", bottom: 20, left: 32, right: 32, fontSize: 8, color: "#94a3b8", textAlign: "center" },
});

// react-pdfの改行エンジンは分かち書きしない日本語の文を1つの巨大な「単語」として扱い、
// 折り返しが必要になると（hyphenationCallbackを無効化しても）強制的に「-」付きで
// 分断してしまう。ライブラリ側の折り返し判断に任せず、文字数ベースであらかじめ改行位置を
// 決めて1行ごとに個別のTextとして描画することで、ライブラリ内での分断（＝ハイフン挿入）
// が発生しないようにする。
function wrapCjkLines(text: string, maxCharsPerLine: number): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  for (let i = 0; i < chars.length; i += maxCharsPerLine) {
    lines.push(chars.slice(i, i + maxCharsPerLine).join(""));
  }
  return lines.length > 0 ? lines : [""];
}

const PARAGRAPH_MAX_CHARS = 48;
const CELL_MAX_CHARS = 10;

function parseNarrative(text: string): { heading: string; paragraphs: string[] }[] {
  const blocks = text
    .split(/\n(?=##\s)/)
    .map((b) => b.trim())
    .filter(Boolean);
  return blocks.map((block) => {
    const [firstLine, ...rest] = block.split("\n");
    const heading = firstLine.replace(/^##\s*/, "").trim();
    const body = rest.join("\n").trim();
    const paragraphs = body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    return { heading, paragraphs: paragraphs.length > 0 ? paragraphs : [body] };
  });
}

const PERIOD_LABEL = { weekly: "週次", monthly: "月次" } as const;

export function ReportPdfDocument({
  report,
  category,
  narrative,
}: {
  report: ReportData;
  category: ProductCategory;
  narrative: string;
}) {
  ensureFontRegistered();

  const sections = parseNarrative(narrative);
  const generatedDate = new Date(report.generatedAt);
  const generatedLabel = `${generatedDate.getFullYear()}/${String(generatedDate.getMonth() + 1).padStart(2, "0")}/${String(
    generatedDate.getDate()
  ).padStart(2, "0")}`;
  const periodLabel = PERIOD_LABEL[report.period];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>
          {report.product.name} {periodLabel}レポート
        </Text>
        <Text style={styles.subtitle}>
          種別: {PRODUCT_CATEGORY_LABELS[category]} ／ 作成日: {generatedLabel}
        </Text>

        {sections.map((section, i) => (
          <View key={i}>
            <Text style={styles.sectionTitle}>{section.heading}</Text>
            {section.paragraphs.map((p, j) => (
              <View key={j} style={styles.paragraph}>
                {wrapCjkLines(p, PARAGRAPH_MAX_CHARS).map((line, k) => (
                  <Text key={k} style={styles.paragraphLine}>
                    {line}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        ))}

        <Text style={styles.sectionTitle}>{periodLabel}データ</Text>
        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={styles.th}>期間</Text>
            <Text style={styles.thRight}>アクセス数</Text>
            <Text style={styles.thRight}>クリック数</Text>
            <Text style={styles.thRight}>CV率</Text>
          </View>
          {report.rows.map((row) => (
            <View style={styles.tr} key={row.key}>
              <Text style={styles.td}>{row.label}</Text>
              <Text style={styles.tdRight}>{row.access.toLocaleString("ja-JP")}</Text>
              <Text style={styles.tdRight}>{row.click.toLocaleString("ja-JP")}</Text>
              <Text style={styles.tdRight}>{row.cvRate}%</Text>
            </View>
          ))}
          {report.rows.length === 0 && (
            <View style={styles.tr}>
              <Text style={styles.emptyCell}>該当期間のデータがありません</Text>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>誘導別内訳（対象期間の累計）</Text>
        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={styles.th}>誘導名</Text>
            <Text style={styles.thRight}>アクセス数</Text>
            <Text style={styles.thRight}>クリック数</Text>
            <Text style={styles.thRight}>CV率</Text>
          </View>
          {report.lpBreakdown.map((lp) => (
            <View style={styles.tr} key={lp.lpId}>
              <View style={styles.td}>
                {wrapCjkLines(lp.lpName, CELL_MAX_CHARS).map((line, k) => (
                  <Text key={k}>{line}</Text>
                ))}
              </View>
              <Text style={styles.tdRight}>{lp.access.toLocaleString("ja-JP")}</Text>
              <Text style={styles.tdRight}>{lp.click.toLocaleString("ja-JP")}</Text>
              <Text style={styles.tdRight}>{lp.cvRate}%</Text>
            </View>
          ))}
          {report.lpBreakdown.length === 0 && (
            <View style={styles.tr}>
              <Text style={styles.emptyCell}>誘導がありません</Text>
            </View>
          )}
        </View>

        <Text style={styles.footer} fixed>
          Powered by LinkFlow
        </Text>
      </Page>
    </Document>
  );
}
