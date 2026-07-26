import { computePeriodStats, cvRate, filterByLpIds, lastTimestamp } from "./analytics";
import type { AccessLog, ClickLog, LP, Product } from "./types";

export type ProductRow = {
  product: Product;
  lpCount: number;
  access: ReturnType<typeof computePeriodStats>;
  click: ReturnType<typeof computePeriodStats>;
  cv: number;
  lastAccess: string | null;
  lastClick: string | null;
};

export function buildProductRows(
  products: Product[],
  lps: LP[],
  accessLogs: AccessLog[],
  clickLogs: ClickLog[]
): ProductRow[] {
  return products.map((product) => {
    const productLpIds = new Set(lps.filter((lp) => lp.productId === product.id).map((lp) => lp.id));
    const productAccess = filterByLpIds(accessLogs, productLpIds);
    const productClicks = filterByLpIds(clickLogs, productLpIds);
    const access = computePeriodStats(productAccess);
    const click = computePeriodStats(productClicks);
    return {
      product,
      lpCount: productLpIds.size,
      access,
      click,
      cv: cvRate(click.total, access.total),
      lastAccess: lastTimestamp(productAccess),
      lastClick: lastTimestamp(productClicks),
    };
  });
}
