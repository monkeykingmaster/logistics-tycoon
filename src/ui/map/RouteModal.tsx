import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameStore } from '@/store/gameStore';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { findRouteById } from '@/data/routes';
import { findCity } from '@/data/cities';
import { TRANSPORT_ICONS, TRANSPORT_MODES } from '@/data/transportModes';
import {
  calculateShipmentCost,
  calculateShipmentDuration,
} from '@/core/routing/shipments';
import { formatMoney, formatPercent } from '@/lib/format';
import type { TransportModeType } from '@/core/types';

export function RouteModal() {
  const { t } = useTranslation();
  const routeId = useGameStore((s) => s.selectedRouteId);
  const close = useGameStore((s) => s.closeRouteModal);
  const dispatchShipment = useGameStore((s) => s.dispatchShipment);

  const route = useMemo(() => (routeId ? findRouteById(routeId) : undefined), [routeId]);

  const [tons, setTons] = useState(10);
  const [mode, setMode] = useState<TransportModeType>('truck');

  if (!route) return null;
  const from = findCity(route.fromCityId);
  const to = findCity(route.toCityId);
  if (!from || !to) return null;

  // Ensure selected mode is valid for this route
  const availableMode = route.availableModes.includes(mode)
    ? mode
    : route.availableModes[0] ?? null;

  const cost = availableMode ? calculateShipmentCost(route, availableMode, tons) : 0;
  const duration = availableMode ? calculateShipmentDuration(route, availableMode) : 0;

  const handleDispatch = () => {
    if (!availableMode) return;
    const res = dispatchShipment({
      routeId: route.id,
      mode: availableMode,
      cargoTons: tons,
      description: `${from.name} → ${to.name}`,
    });
    if (res.ok) close();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('route.title', { from: from.name, to: to.name })}</DialogTitle>
          <DialogDescription>
            {t('route.distance', { km: route.distanceKm.toLocaleString('ru-RU') })}
          </DialogDescription>
        </DialogHeader>

        {route.availableModes.length === 0 ? (
          <div className="rounded-md border border-brand-red/30 bg-brand-red/5 p-3 text-sm text-brand-red">
            {t('route.noModes')}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-brand-blue/10">
              <table className="w-full text-sm">
                <thead className="bg-brand-cream/60 text-[11px] uppercase tracking-wider text-brand-blue/70">
                  <tr>
                    <th className="px-3 py-2 text-left">{t('route.mode')}</th>
                    <th className="px-3 py-2 text-right">{t('route.speed')}</th>
                    <th className="px-3 py-2 text-right">{t('route.costPerTon')}</th>
                    <th className="px-3 py-2 text-right">{t('route.capacity')}</th>
                    <th className="px-3 py-2 text-right">{t('route.duration')}</th>
                    <th className="px-3 py-2 text-right">{t('route.reliability')}</th>
                  </tr>
                </thead>
                <tbody className="text-brand-blue">
                  {route.availableModes.map((m) => {
                    const cfg = TRANSPORT_MODES[m];
                    const hours = calculateShipmentDuration(route, m);
                    return (
                      <tr key={m} className="border-t border-brand-blue/5">
                        <td className="px-3 py-2 font-medium">
                          {TRANSPORT_ICONS[m]} {t(`transport.${m}`)}
                        </td>
                        <td className="px-3 py-2 text-right">{cfg.speed} км/ч</td>
                        <td className="px-3 py-2 text-right">{cfg.costPerKmTon}</td>
                        <td className="px-3 py-2 text-right">{cfg.capacityTons} т</td>
                        <td className="px-3 py-2 text-right">{hours} ч</td>
                        <td className="px-3 py-2 text-right">{formatPercent(cfg.reliability)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 space-y-3 rounded-lg border border-brand-blue/10 bg-brand-cream/40 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue/70">
                {t('route.calculator')}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-brand-blue/70">{t('route.tonsInput')}</span>
                  <input
                    type="number"
                    min={1}
                    max={availableMode ? TRANSPORT_MODES[availableMode].capacityTons : 200}
                    value={tons}
                    onChange={(e) => setTons(Math.max(1, Number(e.target.value) || 1))}
                    className="rounded-md border border-brand-blue/20 bg-white px-3 py-2 font-medium text-brand-blue focus:border-brand-orange focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-brand-blue/70">{t('route.selectMode')}</span>
                  <select
                    value={availableMode ?? ''}
                    onChange={(e) => setMode(e.target.value as TransportModeType)}
                    className="rounded-md border border-brand-blue/20 bg-white px-3 py-2 font-medium text-brand-blue focus:border-brand-orange focus:outline-none"
                  >
                    {route.availableModes.map((m) => (
                      <option key={m} value={m}>
                        {TRANSPORT_ICONS[m]} {t(`transport.${m}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <Badge variant="secondary" className="text-sm">
                {t('route.calculatedTotal', { cost: formatMoney(cost), hours: duration })}
              </Badge>
            </div>
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {t('common.cancel')}
          </Button>
          {route.availableModes.length > 0 && (
            <Button onClick={handleDispatch}>{t('route.dispatchCargo')}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
