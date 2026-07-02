import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameStore, selectActiveWarehouse } from '@/store/gameStore';
import {
  getDockCount,
  getZoneCounts,
} from '@/core/warehouse/capacity';
import { OBJECT_SPECS } from '@/data/warehouseObjects';
import { PRODUCTS, getProduct } from '@/data/products';
import { SUPPLIERS } from '@/data/suppliers';
import { getUnlockedSupplierIds } from '@/core/unlocks/unlocks';
import {
  calculateSafetyStock,
  estimateDailyDemandStdDev,
} from '@/core/economy/safetyStock';

interface DeficitRow {
  productId: string;
  name: string;
  emoji: string;
  stock: number;
  target: number;
}

interface Props {
  onOpenProcurement?: () => void;
}

/**
 * Always-visible mini-legend that explains what racks, docks and zones do
 * AND prompts the player with a top-3 stockpile list ("buy this now or you
 * won't fulfill upcoming contracts").
 */
export function WarehouseLegend({ onOpenProcurement }: Props) {
  const { t } = useTranslation();
  const wh = useGameStore(selectActiveWarehouse);
  const state = useGameStore((s) => s);

  const deficits = useMemo<DeficitRow[]>(() => {
    if (!wh) return [];
    const unlocked = getUnlockedSupplierIds(state);
    const allowedProducts = unlocked === null
      ? null
      : new Set(SUPPLIERS.filter((s) => unlocked.includes(s.id)).flatMap((s) => s.productIds));

    const stockByProduct = new Map<string, number>();
    for (const w of state.warehouses) {
      for (const item of w.inventory) {
        stockByProduct.set(item.productId, (stockByProduct.get(item.productId) ?? 0) + item.quantity);
      }
    }
    const contractedByProduct = new Map<string, number>();
    for (const c of state.salesContracts) {
      // Count both accepted (must fulfill) and available (player may accept).
      // Showing the deficit BEFORE acceptance is the whole point of this panel.
      if (c.status !== 'accepted' && c.status !== 'available') continue;
      contractedByProduct.set(c.productId, (contractedByProduct.get(c.productId) ?? 0) + c.quantity);
    }
    const targetByProduct = new Map<string, number>();
    for (const product of PRODUCTS) {
      if (allowedProducts && !allowedProducts.has(product.id)) continue;
      const sigma = estimateDailyDemandStdDev(state, product, 30);
      const mu =
        state.salesHistory
          .filter((s) => s.productId === product.id)
          .reduce((a, s) => a + s.quantity, 0) / 30;
      const ss = sigma > 0 ? calculateSafetyStock(95, sigma, 7).safetyStock : 0;
      const projected = Math.round(mu * 7 + ss);
      const contracted = contractedByProduct.get(product.id) ?? 0;
      const target = Math.max(projected, contracted);
      if (target > 0) targetByProduct.set(product.id, target);
    }
    for (const [pid, qty] of contractedByProduct) {
      if (!targetByProduct.has(pid)) targetByProduct.set(pid, qty);
    }
    const rows: DeficitRow[] = [];
    for (const [pid, target] of targetByProduct) {
      const product = getProduct(pid);
      if (!product) continue;
      const stock = stockByProduct.get(pid) ?? 0;
      const deficit = target - stock;
      if (deficit <= 0) continue;
      rows.push({ productId: pid, name: product.name, emoji: product.emoji, stock, target });
    }
    rows.sort((a, b) => b.target - b.stock - (a.target - a.stock));
    return rows.slice(0, 3);
  }, [wh, state]);

  if (!wh) return null;

  const racks = wh.objects.filter((o) => o.type === 'rack').length;
  const rackCapacity = OBJECT_SPECS.rack.capacity;
  const docks = getDockCount(wh);
  const zones = getZoneCounts(wh);

  return (
    <aside
      data-tutorial="warehouse-legend"
      className="pointer-events-auto fixed bottom-4 left-4 z-20 max-w-[300px] rounded-2xl border border-brand-blue/10 bg-white/90 px-3 py-2 text-[11px] leading-snug text-brand-blue/80 shadow-md backdrop-blur-md"
    >
      {/* Stockpile prompt — most actionable, so it sits at the top */}
      <div className="mb-2 rounded-md border border-brand-orange/30 bg-brand-orange/5 px-2 py-1.5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-orange">
            📊 {t('forecaster.title')}
          </span>
          {deficits.length > 0 && onOpenProcurement && (
            <button
              type="button"
              onClick={onOpenProcurement}
              className="rounded-md bg-brand-orange px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-brand-orange/90"
            >
              {t('forecaster.toProcurement')}
            </button>
          )}
        </div>
        {deficits.length === 0 ? (
          <p className="text-[11px] text-brand-green">✅ {t('forecaster.empty')}</p>
        ) : (
          <ul className="space-y-0.5">
            {deficits.map((r) => (
              <li key={r.productId} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate">
                  {r.emoji} <span className="font-semibold text-brand-blue">{r.name}</span>
                </span>
                <span className="shrink-0 tabular-nums text-brand-red">
                  {t('forecaster.deficit', { stock: r.stock, target: r.target })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Mechanic legend — what each warehouse element does */}
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-brand-blue/60">
        {t('legend.title')}
      </div>
      <ul className="space-y-1">
        <li>
          <span className="font-semibold text-brand-blue">📦 {t('legend.rack')}</span>{' '}
          {t('legend.rackHint', { count: racks, total: racks * rackCapacity })}
        </li>
        <li>
          <span className="font-semibold text-brand-blue">🚛 {t('legend.dock')}</span>{' '}
          {t('legend.dockHint', { count: docks })}
        </li>
        <li>
          <span className="font-semibold text-brand-blue">🎨 {t('legend.zones')}</span>{' '}
          {t('legend.zonesHint')}
          <div className="mt-0.5 flex gap-1 text-[10px]">
            <span className="rounded-sm bg-brand-red/15 px-1 text-brand-red">
              A: {zones.A}
            </span>
            <span className="rounded-sm bg-amber-200/60 px-1 text-amber-700">
              B: {zones.B}
            </span>
            <span className="rounded-sm bg-brand-blue/15 px-1 text-brand-blue">
              C: {zones.C}
            </span>
          </div>
        </li>
      </ul>
    </aside>
  );
}
