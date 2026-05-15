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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { Badge } from '@/ui/components/badge';
import { useGameStore, selectActiveWarehouse } from '@/store/gameStore';
import { getProduct } from '@/data/products';
import { formatMoney } from '@/lib/format';
import { calculateInventoryValue, calculateUsedPallets } from '@/core/inventory/inventory';
import { getTotalCapacity } from '@/core/warehouse/capacity';
import type { ProductCategory } from '@/core/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InventoryPanel({ open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const wh = useGameStore(selectActiveWarehouse);
  const [tab, setTab] = useState<'all' | ProductCategory>('all');

  const items = useMemo(() => {
    if (!wh) return [];
    return wh.inventory
      .map((i) => ({ item: i, product: getProduct(i.productId) }))
      .filter((x) => !!x.product)
      .filter((x) => tab === 'all' || x.product!.category === tab);
  }, [wh, tab]);

  if (!wh) return null;
  const used = calculateUsedPallets(wh);
  const total = getTotalCapacity(wh);
  const value = calculateInventoryValue(wh);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{t('inventory.title', { warehouse: wh.name })}</span>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-brand-blue/70">
          {t('inventory.summary', { used, total, value: formatMoney(value) })}
        </p>
        <Tabs value={tab} onValueChange={(v) => setTab(v as 'all' | ProductCategory)}>
          <TabsList>
            <TabsTrigger value="all">{t('inventory.all')}</TabsTrigger>
            <TabsTrigger value="A">A</TabsTrigger>
            <TabsTrigger value="B">B</TabsTrigger>
            <TabsTrigger value="C">C</TabsTrigger>
          </TabsList>
          <TabsContent value={tab} className="mt-4">
            {items.length === 0 ? (
              <p className="text-sm text-brand-blue/60">{t('inventory.empty')}</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-brand-blue/10">
                <table className="w-full text-sm">
                  <thead className="bg-brand-cream/60 text-[11px] uppercase tracking-wider text-brand-blue/70">
                    <tr>
                      <th className="px-3 py-2 text-left">{t('inventory.col.product')}</th>
                      <th className="px-3 py-2 text-right">{t('inventory.col.qty')}</th>
                      <th className="px-3 py-2 text-right">{t('inventory.col.pallets')}</th>
                      <th className="px-3 py-2 text-right">{t('inventory.col.avgPrice')}</th>
                      <th className="px-3 py-2 text-right">{t('inventory.col.value')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(({ item, product }) => {
                      if (!product) return null;
                      const palletsExact = (item.quantity / product.unitsPerPallet).toFixed(2);
                      const itemValue = item.quantity * item.averagePurchasePrice;
                      return (
                        <tr key={item.productId} className="border-t border-brand-blue/5">
                          <td className="px-3 py-2">
                            <span className="mr-1">{product.emoji}</span>
                            <span className="font-medium text-brand-blue">{product.name}</span>
                            <Badge variant="outline" className="ml-2 text-[10px]">
                              {product.category}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{item.quantity}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{palletsExact}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {formatMoney(item.averagePurchasePrice)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-semibold text-brand-blue">
                            {formatMoney(itemValue)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
