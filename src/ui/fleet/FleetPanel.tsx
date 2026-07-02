import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { useGameStore } from '@/store/gameStore';
import { VEHICLE_CLASSES } from '@/data/vehicles';
import { formatMoney } from '@/lib/format';
import { countByType, getFleetValue, getFreeVehicleCount } from '@/core/fleet/fleet';
import type { TransportModeType } from '@/core/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TYPE_ORDER: TransportModeType[] = ['truck', 'rail', 'sea'];

export function FleetPanel({ open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const vehicles = useGameStore((s) => s.vehicles);
  const shipments = useGameStore((s) => s.shipments);
  const cash = useGameStore((s) => s.cash);
  const buy = useGameStore((s) => s.purchaseVehicle);
  const sell = useGameStore((s) => s.sellVehicle);
  const repair = useGameStore((s) => s.repairVehicle);

  const fleetValue = useMemo(() => getFleetValue(vehicles), [vehicles]);
  const freeByType = useMemo(() => {
    const map = new Map<TransportModeType, { total: number; free: number }>();
    for (const t of TYPE_ORDER) {
      map.set(t, {
        total: countByType(vehicles, t),
        free: getFreeVehicleCount({ vehicles, shipments }, t),
      });
    }
    return map;
  }, [vehicles, shipments]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('fleet.title')}</DialogTitle>
        </DialogHeader>

        <div className="rounded-lg bg-brand-cream/60 px-3 py-2 text-sm text-brand-blue/80">
          {t('fleet.summary', {
            count: vehicles.length,
            value: formatMoney(fleetValue),
          })}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {TYPE_ORDER.map((type) => {
            const def = VEHICLE_CLASSES[type];
            const stat = freeByType.get(type) ?? { total: 0, free: 0 };
            const canAfford = cash >= def.purchasePrice;
            return (
              <div
                key={type}
                className="rounded-lg border border-brand-blue/10 bg-white px-3 py-3 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{def.emoji}</span>
                    <span className="font-semibold text-brand-blue">
                      {t(`fleet.type.${type}`)}
                    </span>
                  </div>
                  <Badge variant="outline">
                    {stat.free}/{stat.total}
                  </Badge>
                </div>
                <div className="mt-2 text-xs text-brand-blue/70">
                  {t('fleet.capacity', { tons: def.capacityTons })}
                  <br />
                  {t('fleet.price', { price: formatMoney(def.purchasePrice) })}
                </div>
                <Button
                  size="sm"
                  className="mt-2 w-full"
                  disabled={!canAfford}
                  onClick={() => buy(type)}
                >
                  {t('fleet.buy')}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="mt-2">
          <h3 className="mb-2 text-sm font-semibold text-brand-blue/80">
            {t('fleet.list')}
          </h3>
          {vehicles.length === 0 ? (
            <p className="text-sm text-brand-blue/60">{t('fleet.empty')}</p>
          ) : (
            <div className="max-h-72 overflow-y-auto rounded-lg border border-brand-blue/10">
              <table className="w-full text-sm">
                <thead className="bg-brand-cream/60 text-[11px] uppercase tracking-wider text-brand-blue/70">
                  <tr>
                    <th className="px-3 py-2 text-left">{t('fleet.col.type')}</th>
                    <th className="px-3 py-2 text-right">{t('fleet.col.capacity')}</th>
                    <th className="px-3 py-2 text-right">{t('fleet.col.condition')}</th>
                    <th className="px-3 py-2 text-left">{t('fleet.col.status')}</th>
                    <th className="px-3 py-2 text-right">{t('fleet.col.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {vehicles.map((v) => {
                    const def = VEHICLE_CLASSES[v.type];
                    const refund = Math.round(v.purchasePrice * 0.6 * (v.conditionPct / 100));
                    const repairCost = Math.round(
                      v.purchasePrice * ((100 - v.conditionPct) / 100) * 0.4,
                    );
                    const condColor =
                      v.conditionPct >= 70
                        ? 'text-emerald-600'
                        : v.conditionPct >= 30
                          ? 'text-brand-orange'
                          : 'text-brand-red';
                    return (
                      <tr key={v.id} className="border-t border-brand-blue/5">
                        <td className="px-3 py-2 font-medium text-brand-blue">
                          {def.emoji} {t(`fleet.type.${v.type}`)}{' '}
                          <span className="text-brand-blue/40">#{v.id.slice(0, 4)}</span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {v.capacityTons} т
                        </td>
                        <td className={`px-3 py-2 text-right tabular-nums ${condColor}`}>
                          {v.conditionPct}%
                        </td>
                        <td className="px-3 py-2 text-brand-blue/80">
                          {t(`fleet.status.${v.status}`)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-brand-blue hover:bg-brand-blue/10"
                              onClick={() => repair(v.id)}
                              disabled={v.status === 'enroute' || v.conditionPct >= 100}
                              title={t('fleet.repairTooltip', { cost: formatMoney(repairCost) })}
                            >
                              {t('fleet.repair')}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-brand-orange hover:bg-brand-orange/10"
                              onClick={() => sell(v.id)}
                              disabled={v.status === 'enroute'}
                              title={t('fleet.sellTooltip', { refund: formatMoney(refund) })}
                            >
                              {t('fleet.sell')}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
