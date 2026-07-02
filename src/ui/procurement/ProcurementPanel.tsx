import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Button } from '@/ui/components/button';
import { Card } from '@/ui/components/card';
import { Badge } from '@/ui/components/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { SUPPLIERS } from '@/data/suppliers';
import { getProduct } from '@/data/products';
import { findCity } from '@/data/cities';
import { useGameStore } from '@/store/gameStore';
import { formatMoney, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { calculateEOQ, estimateEOQInputsForProduct } from '@/core/economy/eoq';
import { countByRole } from '@/core/employees/employees';
import { computeABCMap, type ABC } from '@/core/economy/abcxyz';
import { getPriceMultiplier, getSupplierLeadTimeBonus, getSupplierReliabilityPenalty } from '@/core/events/eventEffects';
import { getUnlockedSupplierIds, monthsElapsed } from '@/core/unlocks/unlocks';
import type { ActiveEffect, Product, Supplier } from '@/core/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProcurementPanel({ open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const unlockedIds = useGameStore(getUnlockedSupplierIds);
  const monthsIn = useGameStore(monthsElapsed);
  const visibleSuppliers = unlockedIds
    ? SUPPLIERS.filter((s) => unlockedIds.includes(s.id))
    : SUPPLIERS;
  const hidden = SUPPLIERS.length - visibleSuppliers.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t('procurement.title')}</DialogTitle>
        </DialogHeader>
        {hidden > 0 && (
          <div className="rounded-md border border-brand-blue/15 bg-brand-blue/5 px-3 py-2 text-xs text-brand-blue/80">
            🔒 {t('procurement.lockedHint', { count: hidden, month: monthsIn + 1 })}
          </div>
        )}
        <Tabs defaultValue={visibleSuppliers[0]?.id ?? ''} className="w-full">
          <TabsList className="flex h-auto flex-wrap justify-start gap-1">
            {visibleSuppliers.map((s) => {
              const city = findCity(s.cityId);
              return (
                <TabsTrigger key={s.id} value={s.id} className="text-xs">
                  {city?.name ?? s.cityId}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {visibleSuppliers.map((s) => (
            <TabsContent key={s.id} value={s.id} className="mt-4">
              <SupplierTab supplier={s} />
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

const CAT_COLOR: Record<string, string> = {
  A: 'bg-brand-red/15 text-brand-red border-brand-red/30',
  B: 'bg-brand-orange/15 text-brand-orange border-brand-orange/30',
  C: 'bg-brand-blue/15 text-brand-blue border-brand-blue/30',
};

const ABC_RANK: Record<ABC, number> = { A: 0, B: 1, C: 2 };

function SupplierTab({ supplier }: { supplier: Supplier }) {
  const { t } = useTranslation();
  const cash = useGameStore((s) => s.cash);
  const placeOrder = useGameStore((s) => s.placePurchaseOrder);
  const hasAnalyst = useGameStore((s) => countByRole(s.employees, 'analyst') > 0);
  const abcMap = useGameStore((s) => computeABCMap(s));
  const activeEffects = useGameStore((s) => s.activeEffects);
  const contractNeeds = useGameStore((s) => {
    const out = new Map<string, number>();
    for (const c of s.salesContracts) {
      if (c.status !== 'accepted') continue;
      out.set(c.productId, (out.get(c.productId) ?? 0) + c.quantity);
    }
    return out;
  });

  const effectsAffectingSupplier = useMemo(() => {
    const out: Array<{ effect: ActiveEffect; label: string }> = [];
    for (const e of activeEffects) {
      if (e.type === 'supplier_delay' && e.target.ids?.includes(supplier.id)) {
        out.push({ effect: e, label: t('procurement.effect.delay', { days: e.magnitude }) });
      } else if (e.type === 'reliability_drop' && e.target.ids?.includes(supplier.id)) {
        out.push({ effect: e, label: t('procurement.effect.reliability', { pct: Math.round(e.magnitude * 100) }) });
      } else if (e.type === 'price_increase' && e.target.type === 'all') {
        out.push({ effect: e, label: t('procurement.effect.priceAll', { pct: Math.round(e.magnitude * 100) }) });
      } else if (e.type === 'price_increase' && e.target.type === 'supplier' && e.target.ids?.includes(supplier.id)) {
        out.push({ effect: e, label: t('procurement.effect.priceSupplier', { pct: Math.round(e.magnitude * 100) }) });
      }
    }
    return out;
  }, [activeEffects, supplier.id, t]);

  const leadTimeBonus = useMemo(() => getSupplierLeadTimeBonus(activeEffects, supplier.id), [activeEffects, supplier.id]);
  const reliabilityPenalty = useMemo(() => getSupplierReliabilityPenalty(activeEffects, supplier.id), [activeEffects, supplier.id]);
  const effectiveLeadTime = supplier.leadTimeDays + leadTimeBonus;
  const effectiveReliability = Math.max(0.2, supplier.reliability - reliabilityPenalty);

  // Sort A → B → C. Real Pareto class wins over the predefined category.
  const sortedIds = useMemo(() => {
    return [...supplier.productIds].sort((a, b) => {
      const pa = getProduct(a);
      const pb = getProduct(b);
      const ca: ABC = abcMap.get(a) ?? ((pa?.category as ABC | undefined) ?? 'C');
      const cb: ABC = abcMap.get(b) ?? ((pb?.category as ABC | undefined) ?? 'C');
      return ABC_RANK[ca] - ABC_RANK[cb];
    });
  }, [supplier.productIds, abcMap]);

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-brand-blue/10 bg-brand-cream/40 p-3">
        <div className="text-base font-semibold text-brand-blue">{supplier.name}</div>
        <div className="mt-1 flex flex-wrap gap-3 text-xs text-brand-blue/70">
          <span className={leadTimeBonus > 0 ? 'text-brand-red' : ''}>
            {t('procurement.leadTime', { days: effectiveLeadTime })}
            {leadTimeBonus > 0 && ` (+${leadTimeBonus})`}
          </span>
          <span className={reliabilityPenalty > 0 ? 'text-brand-red' : ''}>
            {t('procurement.reliability', { percent: formatPercent(effectiveReliability) })}
            {reliabilityPenalty > 0 && ` (−${Math.round(reliabilityPenalty * 100)}%)`}
          </span>
          <span>{t('procurement.minOrder', { qty: supplier.minOrderQuantity })}</span>
          <span>×{supplier.priceMultiplier.toFixed(2)}</span>
        </div>
        {effectsAffectingSupplier.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {effectsAffectingSupplier.map(({ effect, label }) => (
              <Badge key={effect.id} className="bg-brand-red/15 text-brand-red text-[10px]">
                {effect.sourceEmoji} {label}
              </Badge>
            ))}
          </div>
        )}
      </div>
      <div className="grid max-h-[55vh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {sortedIds.map((pid) => {
          const product = getProduct(pid);
          const abc: ABC = abcMap.get(pid) ?? ((product?.category as ABC | undefined) ?? 'C');
          const contractQty = contractNeeds.get(pid) ?? 0;
          return (
            <ProductCard
              key={pid}
              productId={pid}
              supplier={supplier}
              cash={cash}
              showEOQHint={hasAnalyst}
              abcOverride={abc}
              isPriority={abc === 'A'}
              contractNeed={contractQty}
              onOrder={(qty) => placeOrder(supplier.id, pid, qty)}
            />
          );
        })}
      </div>
    </div>
  );
}

function useEOQRecommendation(productId: string, supplierId: string, enabled: boolean): number | null {
  return useGameStore((s) => {
    if (!enabled) return null;
    const product = getProduct(productId) as Product | undefined;
    const supplier = SUPPLIERS.find((x) => x.id === supplierId);
    if (!product || !supplier) return null;
    const inputs = estimateEOQInputsForProduct(s, product, supplier, s.activeWarehouseId);
    return calculateEOQ(inputs).optimalQuantity;
  });
}

function ProductCard({
  productId,
  supplier,
  cash,
  showEOQHint,
  abcOverride,
  isPriority,
  contractNeed,
  onOrder,
}: {
  productId: string;
  supplier: Supplier;
  cash: number;
  showEOQHint: boolean;
  abcOverride?: ABC;
  isPriority?: boolean;
  contractNeed?: number;
  onOrder: (qty: number) => { ok: boolean };
}) {
  const { t } = useTranslation();
  const product = useMemo(() => getProduct(productId), [productId]);
  // Track the qty as a raw string so the user can clear / retype freely.
  // We only coerce to a number when we need the value (display, ordering).
  const [qtyText, setQtyText] = useState(String(supplier.minOrderQuantity));
  const qty = Math.max(0, Number(qtyText) || 0);
  const eoqQ = useEOQRecommendation(productId, supplier.id, showEOQHint);
  const activeEffects = useGameStore((s) => s.activeEffects);

  const eventMult = useMemo(
    () => (product ? getPriceMultiplier(activeEffects, product, supplier) : 1),
    [activeEffects, product, supplier],
  );

  if (!product) return null;
  const basePrice = product.basePrice;
  const baseAfterSupplier = Math.round(basePrice * supplier.priceMultiplier);
  const pricePerUnit = Math.round(basePrice * supplier.priceMultiplier * eventMult);
  const totalCost = pricePerUnit * qty;
  const tons = ((product.kgPerUnit * qty) / 1000).toFixed(2);
  const pallets = (qty / product.unitsPerPallet).toFixed(2);
  const canAfford = cash >= totalCost;
  const meetsMin = qty >= supplier.minOrderQuantity;

  const displayCat = abcOverride ?? (product.category as ABC);
  const hasContractNeed = (contractNeed ?? 0) > 0;
  return (
    <Card
      className={cn(
        'p-3',
        hasContractNeed && 'ring-2 ring-brand-green/50 border-brand-green/50 bg-brand-green/5',
        !hasContractNeed && isPriority && 'ring-1 ring-brand-red/30 border-brand-red/30',
      )}
    >
      <div className="flex items-start gap-2">
        <span className="text-2xl">{product.emoji}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-brand-blue">{product.name}</span>
            <div className="flex flex-wrap items-center gap-1">
              {hasContractNeed && (
                <Badge className="bg-brand-green/15 text-brand-green text-[10px]">
                  📋 {t('procurement.contractNeed', { qty: contractNeed })}
                </Badge>
              )}
              {isPriority && !hasContractNeed && (
                <Badge className="bg-brand-red/15 text-brand-red text-[10px]">
                  ⚡ {t('procurement.priority')}
                </Badge>
              )}
              <Badge variant="outline" className={cn('text-[10px]', CAT_COLOR[displayCat])}>
                {displayCat}
              </Badge>
            </div>
          </div>
          <div className="text-xs text-brand-blue/70">
            {formatMoney(basePrice)} × {supplier.priceMultiplier.toFixed(2)}
            {eventMult !== 1 && (
              <span className="text-brand-red"> × {eventMult.toFixed(2)}</span>
            )}{' '}
            ={' '}
            <span
              className={cn(
                'font-semibold',
                eventMult > 1 ? 'text-brand-red' : 'text-brand-blue',
              )}
            >
              {formatMoney(pricePerUnit)}
            </span>
            {eventMult !== 1 && baseAfterSupplier !== pricePerUnit && (
              <span className="ml-1 text-[10px] text-brand-blue/50 line-through">
                {formatMoney(baseAfterSupplier)}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="number"
          min={supplier.minOrderQuantity}
          value={qtyText}
          onChange={(e) => setQtyText(e.target.value)}
          onBlur={() => {
            if (qtyText.trim() === '' || qty < 1) {
              setQtyText(String(supplier.minOrderQuantity));
            }
          }}
          className="w-24 rounded-md border border-brand-blue/20 bg-white px-2 py-1 text-sm focus:border-brand-orange focus:outline-none"
        />
        <Button
          size="sm"
          disabled={!canAfford || !meetsMin}
          onClick={() => onOrder(qty)}
          className="flex-1"
        >
          {t('procurement.order')} {formatMoney(totalCost)}
        </Button>
      </div>
      <div className="mt-1 text-[11px] text-brand-blue/60">
        {tons} т • {pallets} паллет
      </div>
      {showEOQHint && eoqQ !== null && (
        <button
          type="button"
          onClick={() => setQtyText(String(eoqQ))}
          className="mt-1 w-full rounded-md bg-brand-blue/5 px-2 py-1 text-left text-[11px] text-brand-blue/80 hover:bg-brand-blue/10"
        >
          📊 {t('procurement.eoqHint', { qty: eoqQ })}
        </button>
      )}
    </Card>
  );
}
