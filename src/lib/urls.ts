// 公開の計測用リダイレクトエンドポイント:
// 広告・SNS・QR → [accessMeasurementPath] → LP → [destinationMeasurementPath] → 公式LINE/アフィリエイト/その他アプリ
export function accessMeasurementPath(lpId: string) {
  return `/t/${lpId}`;
}

export function destinationMeasurementPath(lpId: string) {
  return `/go/${lpId}`;
}

export function toAbsoluteUrl(path: string) {
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}
