import type { GameState, Product } from '@/core/types';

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
