import { computePeriodStats, cvRate, filterByLp, lastTimestamp } from "./analytics";
import type { AccessLog, ClickLog, LP } from "./types";

export type LpRow = {
  lp: LP;
  access: ReturnType<typeof computePeriodStats>;
  click: ReturnType<typeof computePeriodStats>;
  cv: number;
  lastAccess: string | null;
  lastClick: string | null;
};

export function buildLpRows(lps: LP[], accessLogs: AccessLog[], clickLogs: ClickLog[]): LpRow[] {
  return lps.map((lp) => {
    const lpAccess = filterByLp(accessLogs, lp.id);
    const lpClicks = filterByLp(clickLogs, lp.id);
    const access = computePeriodStats(lpAccess);
    const click = computePeriodStats(lpClicks);
    return {
      lp,
      access,
      click,
      cv: cvRate(click.total, access.total),
      lastAccess: lastTimestamp(lpAccess),
      lastClick: lastTimestamp(lpClicks),
    };
  });
}
