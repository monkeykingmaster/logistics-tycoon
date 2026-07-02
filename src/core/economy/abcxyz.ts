import { getProduct } from '@/data/products';
import type { GameState, Product } from '@/core/types';

export type ABC = 'A' | 'B' | 'C';
export type XYZ = 'X' | 'Y' | 'Z';

export interface ABCXYZRow {
  product: Product;
  abc: ABC;
  xyz: XYZ;
  revenue: number;
  revenueShare: number;
  cv: number;
  quantity: number;
  salesCount: number;
}

export interface ABCXYZResult {
  productAnalysis: ABCXYZRow[];
  matrix: Record<string, Product[]>;
  dataPoints: number;
}

const MATRIX_KEYS = ['AX', 'AY', 'AZ', 'BX', 'BY', 'BZ', 'CX', 'CY', 'CZ'] as const;

export function performABCXYZ(state: GameState): ABCXYZResult {
  const byProduct = new Map<
    string,
    { revenue: number; qty: number; sales: number[] }
  >();
  for (const s of state.salesHistory) {
    const e = byProduct.get(s.productId) ?? { revenue: 0, qty: 0, sales: [] };
    e.revenue += s.revenue;
    e.qty += s.quantity;
    e.sales.push(s.quantity);
    byProduct.set(s.productId, e);
  }

  const sorted = [...byProduct.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
  const totalRev = sorted.reduce((s, [, v]) => s + v.revenue, 0) || 1;

  const abcClass = new Map<string, ABC>();
  let cumulative = 0;
  for (const [pid, v] of sorted) {
    cumulative += v.revenue / totalRev;
    abcClass.set(pid, cumulative <= 0.8 ? 'A' : cumulative <= 0.95 ? 'B' : 'C');
  }

  const xyzClass = new Map<string, XYZ>();
  for (const [pid, v] of byProduct) {
    if (v.sales.length < 3) {
      xyzClass.set(pid, 'Z');
      continue;
    }
    const mean = v.sales.reduce((s, x) => s + x, 0) / v.sales.length;
    const variance =
      v.sales.reduce((s, x) => s + (x - mean) ** 2, 0) / v.sales.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
    xyzClass.set(pid, cv < 0.1 ? 'X' : cv < 0.25 ? 'Y' : 'Z');
  }

  const matrix: Record<string, Product[]> = {};
  for (const k of MATRIX_KEYS) matrix[k] = [];

  const productAnalysis: ABCXYZRow[] = sorted
    .map(([pid, v]) => {
      const product = getProduct(pid);
      if (!product) return null;
      const abc = abcClass.get(pid) ?? 'C';
      const xyz = xyzClass.get(pid) ?? 'Z';
      const mean = v.sales.length > 0
        ? v.sales.reduce((s, x) => s + x, 0) / v.sales.length
        : 0;
      const cv = mean > 0 && v.sales.length >= 2
        ? Math.sqrt(
            v.sales.reduce((s, x) => s + (x - mean) ** 2, 0) / v.sales.length,
          ) / mean
        : 0;
      matrix[abc + xyz]!.push(product);
      return {
        product,
        abc,
        xyz,
        revenue: v.revenue,
        revenueShare: v.revenue / totalRev,
        cv,
        quantity: v.qty,
        salesCount: v.sales.length,
      } satisfies ABCXYZRow;
    })
    .filter((x): x is ABCXYZRow => x !== null);

  return { productAnalysis, matrix, dataPoints: state.salesHistory.length };
}

/** Lightweight ABC lookup. Falls back to the product's predefined category
 *  when there isn't enough sales history to compute a real Pareto split. */
export function computeABCMap(state: GameState): Map<string, ABC> {
  const out = new Map<string, ABC>();
  if (state.salesHistory.length < 5) return out;
  const byProduct = new Map<string, number>();
  for (const s of state.salesHistory) {
    byProduct.set(s.productId, (byProduct.get(s.productId) ?? 0) + s.revenue);
  }
  const sorted = [...byProduct.entries()].sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((sum, [, v]) => sum + v, 0) || 1;
  let cumulative = 0;
  for (const [pid, rev] of sorted) {
    cumulative += rev / total;
    out.set(pid, cumulative <= 0.8 ? 'A' : cumulative <= 0.95 ? 'B' : 'C');
  }
  return out;
}

/** Demo data: 30 days × all 30 products, random sales spread. */
export function buildDemoSalesHistory(currentDate: Date): Array<{
  date: string;
  productId: string;
  cityId: string;
  quantity: number;
  revenue: number;
  contractId: string;
}> {
  const productIds = [
    'smartphone', 'laptop', 'tablet', 'smartwatch', 'headphones',
    'router', 'monitor', 'ssd', 'camera', 'drawing-tablet',
    'kettle', 'multicooker', 'iron', 'hairdryer', 'toaster',
    'blender', 'microwave', 'vacuum', 'heater', 'humidifier',
    'buckwheat', 'rice', 'flour', 'sugar', 'salt',
    'oil', 'soap', 'shampoo', 'tp', 'detergent',
  ];
  const cities = ['spb', 'yekaterinburg', 'kazan', 'rostov', 'novosibirsk'];
  const records: Array<{
    date: string;
    productId: string;
    cityId: string;
    quantity: number;
    revenue: number;
    contractId: string;
  }> = [];
  let rngSeed = 42;
  function rand() {
    rngSeed = (rngSeed * 9301 + 49297) % 233280;
    return rngSeed / 233280;
  }
  for (let d = 0; d < 30; d++) {
    const date = new Date(currentDate);
    date.setDate(date.getDate() - (30 - d));
    // skip some days for some products to vary CV
    for (const pid of productIds) {
      const product = getProduct(pid);
      if (!product) continue;
      // probability of sale today depends on category (C sells more often)
      const pSale = product.category === 'C' ? 0.7 : product.category === 'B' ? 0.4 : 0.25;
      if (rand() > pSale) continue;
      // jitter ranges differ per category to feed CV thresholds
      const baseQty =
        product.category === 'C' ? 200 + rand() * 80 : product.category === 'B' ? 30 + rand() * 25 : 8 + rand() * 12;
      const qty = Math.max(1, Math.round(baseQty));
      const revenue = Math.round(product.baseSellPrice * qty * (0.9 + rand() * 0.25));
      const city = cities[Math.floor(rand() * cities.length)] ?? 'spb';
      records.push({
        date: date.toISOString(),
        productId: pid,
        cityId: city,
        quantity: qty,
        revenue,
        contractId: `demo-${d}-${pid}`,
      });
    }
  }
  return records;
}
