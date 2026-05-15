import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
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
import type { Supplier } from '@/core/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProcurementPanel({ open, onOpenChange }: Props) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{t('procurement.title')}</span>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        <Tabs defaultValue={SUPPLIERS[0]?.id ?? ''} className="w-full">
          <TabsList className="flex h-auto flex-wrap justify-start gap-1">
            {SUPPLIERS.map((s) => {
              const city = findCity(s.cityId);
              return (
                <TabsTrigger key={s.id} value={s.id} className="text-xs">
                  {city?.name ?? s.cityId}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {SUPPLIERS.map((s) => (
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

function SupplierTab({ supplier }: { supplier: Supplier }) {
  const { t } = useTranslation();
  const cash = useGameStore((s) => s.cash);
  const placeOrder = useGameStore((s) => s.placePurchaseOrder);

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-brand-blue/10 bg-brand-cream/40 p-3">
        <div className="text-base font-semibold text-brand-blue">{supplier.name}</div>
        <div className="mt-1 flex flex-wrap gap-3 text-xs text-brand-blue/70">
          <span>{t('procurement.leadTime', { days: supplier.leadTimeDays })}</span>
          <span>
            {t('procurement.reliability', { percent: formatPercent(supplier.reliability) })}
          </span>
          <span>{t('procurement.minOrder', { qty: supplier.minOrderQuantity })}</span>
          <span>×{supplier.priceMultiplier.toFixed(2)}</span>
        </div>
      </div>
      <div className="grid max-h-[55vh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {supplier.productIds.map((pid) => (
          <ProductCard
            key={pid}
            productId={pid}
            supplier={supplier}
            cash={cash}
            onOrder={(qty) => placeOrder(supplier.id, pid, qty)}
          />
        ))}
      </div>
    </div>
  );
}

function ProductCard({
  productId,
  supplier,
  cash,
  onOrder,
}: {
  productId: string;
  supplier: Supplier;
  cash: number;
  onOrder: (qty: number) => { ok: boolean };
}) {
  const { t } = useTranslation();
  const product = useMemo(() => getProduct(productId), [productId]);
  const [qty, setQty] = useState(supplier.minOrderQuantity);

  if (!product) return null;
  const pricePerUnit = Math.round(product.basePrice * supplier.priceMultiplier);
  const totalCost = pricePerUnit * qty;
  const tons = ((product.kgPerUnit * qty) / 1000).toFixed(2);
  const pallets = (qty / product.unitsPerPallet).toFixed(2);
  const canAfford = cash >= totalCost;
  const meetsMin = qty >= supplier.minOrderQuantity;

  return (
    <Card className="p-3">
      <div className="flex items-start gap-2">
        <span className="text-2xl">{product.emoji}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-brand-blue">{product.name}</span>
            <Badge variant="outline" className={cn('text-[10px]', CAT_COLOR[product.category])}>
              {product.category}
            </Badge>
          </div>
          <div className="text-xs text-brand-blue/70">
            {formatMoney(product.basePrice)} × {supplier.priceMultiplier.toFixed(2)} ={' '}
            <span className="font-semibold text-brand-blue">{formatMoney(pricePerUnit)}</span>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="number"
          min={supplier.minOrderQuantity}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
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
    </Card>
  );
}
