import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { useGameStore } from '@/store/gameStore';
import { getProduct } from '@/data/products';
import type { Alert } from '@/core/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenProcurement?: () => void;
}

export function AlertsPanel({ open, onOpenChange, onOpenProcurement }: Props) {
  const { t } = useTranslation();
  const alerts = useGameStore((s) => s.alerts);
  const warehouses = useGameStore((s) => s.warehouses);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-brand-red" />
            {t('alerts.title')}
          </DialogTitle>
        </DialogHeader>

        {alerts.length === 0 ? (
          <div className="rounded-lg bg-emerald-50 px-3 py-4 text-sm text-emerald-700">
            ✓ {t('alerts.empty')}
          </div>
        ) : (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {alerts.map((a) => (
              <AlertRow
                key={a.id}
                alert={a}
                warehouseName={
                  warehouses.find((w) => w.id === a.warehouseId)?.name ?? a.warehouseId ?? ''
                }
                onOpenProcurement={onOpenProcurement}
              />
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AlertRow({
  alert,
  warehouseName,
  onOpenProcurement,
}: {
  alert: Alert;
  warehouseName: string;
  onOpenProcurement?: () => void;
}) {
  const { t } = useTranslation();
  const product = alert.productId ? getProduct(alert.productId) : null;

  if (alert.kind === 'belowSS') {
    const deficit = (alert.recommendedSS ?? 0) - (alert.currentQty ?? 0);
    return (
      <li className="rounded-lg border border-brand-red/20 bg-brand-red/5 px-3 py-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-brand-blue">
              {product?.emoji} {product?.name ?? alert.productId}
              <Badge variant="outline" className="ml-2 text-[10px]">
                {warehouseName}
              </Badge>
            </div>
            <div className="text-xs text-brand-blue/70">
              {t('alerts.belowSS', {
                qty: alert.currentQty ?? 0,
                ss: alert.recommendedSS ?? 0,
                deficit: Math.max(0, deficit),
              })}
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onOpenProcurement?.()}
            className="shrink-0 text-xs"
          >
            {t('alerts.toProcurement')}
          </Button>
        </div>
      </li>
    );
  }

  // Other alert kinds — generic fallback.
  return (
    <li className="rounded-lg border border-brand-orange/20 bg-brand-orange/5 px-3 py-2 text-sm text-brand-blue/80">
      {alert.kind}
    </li>
  );
}
