import { nanoid } from 'nanoid';
import type { Alert, GameState, Product } from '@/core/types';
import { getProduct } from '@/data/products';

export const Z_VALUES: Record<number, number> = {
  85: 1.04,
  90: 1.28,
  95: 1.65,
  97: 1.88,
  99: 2.33,
};

export interface SafetyStockResult {
  safetyStock: number;
  serviceLevel: number;
  zValue: number;
  demandStdDev: number;
  leadTimeDays: number;
  workingSteps: string[];
}

export function calculateSafetyStock(
  serviceLevelPercent: number,
  demandStdDev: number,
  leadTimeDays: number,
): SafetyStockResult {
  const Z = Z_VALUES[serviceLevelPercent] ?? 1.65;
  const sigma = Math.max(0, demandStdDev);
  const L = Math.max(0, leadTimeDays);
  const SS = Z * sigma * Math.sqrt(L);
  return {
    safetyStock: Math.ceil(SS),
    serviceLevel: serviceLevelPercent,
    zValue: Z,
    demandStdDev: sigma,
    leadTimeDays: L,
    workingSteps: [
      `Уровень сервиса = ${serviceLevelPercent}%`,
      `Z-значение для ${serviceLevelPercent}% = ${Z}`,
      `σ (std отклонение спроса) = ${sigma.toFixed(2)} ед/день`,
      `L (lead time) = ${L} дн`,
      `SS = Z · σ · √L = ${Z} · ${sigma.toFixed(2)} · √${L}`,
      `SS = ${Z} · ${sigma.toFixed(2)} · ${Math.sqrt(L).toFixed(2)}`,
      `SS ≈ ${Math.ceil(SS)} ед`,
    ],
  };
}

/**
 * Daily-demand std dev for a product, from salesHistory. Days with no sales
 * contribute 0 to the series — important to avoid overestimating σ when a
 * product is rarely sold.
 */
export function estimateDailyDemandStdDev(
  state: GameState,
  product: Product,
  daysBack = 30,
): number {
  const now = state.gameDate.getTime();
  const start = now - daysBack * 24 * 60 * 60 * 1000;
  const buckets = new Map<string, number>();
  for (let i = 0; i < daysBack; i++) {
    const d = new Date(start + i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, 0);
  }
  for (const s of state.salesHistory) {
    if (s.productId !== product.id) continue;
    const t = new Date(s.date).getTime();
    if (t < start || t > now) continue;
    const key = new Date(s.date).toISOString().slice(0, 10);
    buckets.set(key, (buckets.get(key) ?? 0) + s.quantity);
  }
  const values = [...buckets.values()];
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/** Assumed lead-time for the alert watchdog. Avg supplier leadTimeDays sits
 *  at 5–7 days; 7 errs on the conservative side so SS isn't undershot. */
const WATCHDOG_LEAD_DAYS = 7;
const WATCHDOG_SERVICE_LEVEL = 95;
/** Only flag products that were sold in the last N days — avoids alerting
 *  on dormant SKUs where SS would be 0 anyway. */
const ACTIVITY_WINDOW_DAYS = 30;

/**
 * Walk the active warehouse(s) and surface alerts for any SKU whose stock is
 * below its safety stock. Runs at most once a day from the store's tick.
 */
export function computeBelowSSAlerts(state: GameState, detectedAt: Date): Alert[] {
  const out: Alert[] = [];
  const nowMs = state.gameDate.getTime();
  const windowStart = nowMs - ACTIVITY_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const activeProductIds = new Set<string>();
  for (const s of state.salesHistory) {
    const t = new Date(s.date).getTime();
    if (t >= windowStart && t <= nowMs) activeProductIds.add(s.productId);
  }
  if (activeProductIds.size === 0) return out;

  for (const wh of state.warehouses) {
    for (const productId of activeProductIds) {
      const product: Product | undefined = getProduct(productId);
      if (!product) continue;
      const inventory = wh.inventory.find((i) => i.productId === productId);
      const currentQty = inventory?.quantity ?? 0;
      const sigma = estimateDailyDemandStdDev(state, product, ACTIVITY_WINDOW_DAYS);
      if (sigma <= 0) continue;
      const ss = calculateSafetyStock(WATCHDOG_SERVICE_LEVEL, sigma, WATCHDOG_LEAD_DAYS);
      if (ss.safetyStock <= 0) continue;
      if (currentQty < ss.safetyStock) {
        out.push({
          id: nanoid(8),
          kind: 'belowSS',
          detectedAt: detectedAt.toISOString(),
          productId,
          warehouseId: wh.id,
          currentQty,
          recommendedSS: ss.safetyStock,
        });
      }
    }
  }
  return out;
}
