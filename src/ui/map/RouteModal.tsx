import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameStore, selectActiveWarehouse } from '@/store/gameStore';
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
import { getProduct } from '@/data/products';
import {
  calculateShipmentCost,
  calculateShipmentDuration,
} from '@/core/routing/shipments';
import {
  calculateCargoPallets,
  calculateCargoTons,
} from '@/core/inventory/inventory';
import { formatMoney, formatPercent } from '@/lib/format';
import type { CargoItem, TransportModeType } from '@/core/types';

export function RouteModal() {
  const { t } = useTranslation();
  const routeId = useGameStore((s) => s.selectedRouteId);
  const close = useGameStore((s) => s.closeRouteModal);
  const dispatchCargo = useGameStore((s) => s.dispatchCargoShipment);
  const wh = useGameStore(selectActiveWarehouse);

  const route = useMemo(() => (routeId ? findRouteById(routeId) : undefined), [routeId]);

  const [mode] = useState<TransportModeType>('truck');
  const [picks, setPicks] = useState<Record<string, number>>({});

  if (!route) return null;
  const from = findCity(route.fromCityId);
  const to = findCity(route.toCityId);
  if (!from || !to) return null;

  const availableMode = route.availableModes.includes(mode)
    ? mode
    : route.availableModes[0] ?? null;

  // Only inventory at the player's active warehouse can be shipped via this UI
  const whCity = wh?.city;
  const whIsOnRoute = whCity && (whCity === route.fromCityId || whCity === route.toCityId);
  const otherCity = whCity === route.fromCityId ? to : whCity === route.toCityId ? from : null;

  const cargo: CargoItem[] = Object.entries(picks)
    .filter(([, q]) => q > 0)
    .map(([productId, quantity]) => ({ productId, quantity }));
  const cargoTons = calculateCargoTons(cargo);
  const cargoPallets = calculateCargoPallets(cargo);
  const cost = availableMode ? calculateShipmentCost(route, availableMode, cargoTons) : 0;
  const duration = availableMode ? calculateShipmentDuration(route, availableMode) : 0;
  const modeCfg = availableMode ? TRANSPORT_MODES[availableMode] : null;
  const tooHeavy = modeCfg ? cargoTons > modeCfg.capacityTons : false;

  const handleDispatch = () => {
    if (!wh || !availableMode || cargo.length === 0) return;
    const res = dispatchCargo({
      routeId: route.id,
      mode: availableMode,
      cargo,
      fromWarehouseId: wh.id,
      description: cargoDescription(cargo),
    });
    if (res.ok) {
      setPicks({});
      close();
    }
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
                        <td className="px-3 py-2 text-right">{cfg.capacityTons} т</td>
                        <td className="px-3 py-2 text-right">{hours} ч</td>
                        <td className="px-3 py-2 text-right">{formatPercent(cfg.reliability)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {whIsOnRoute && wh && wh.inventory.length > 0 ? (
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue/70">
                  Груз со склада {wh.name}
                </div>
                <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                  {wh.inventory.map((inv) => {
                    const product = getProduct(inv.productId);
                    if (!product) return null;
                    const picked = picks[inv.productId] ?? 0;
                    return (
                      <div
                        key={inv.productId}
                        className="flex items-center gap-2 rounded-md border border-brand-blue/10 bg-white px-2 py-1.5"
                      >
                        <span className="text-lg">{product.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-brand-blue">
                            {product.name}
                          </div>
                          <div className="text-[10px] text-brand-blue/60">
                            на складе: {inv.quantity}
                          </div>
                        </div>
                        <input
                          type="number"
                          min={0}
                          max={inv.quantity}
                          value={picked}
                          onChange={(e) => {
                            const n = Math.max(0, Math.min(inv.quantity, Number(e.target.value) || 0));
                            setPicks((p) => ({ ...p, [inv.productId]: n }));
                          }}
                          className="w-20 rounded-md border border-brand-blue/20 bg-white px-2 py-1 text-sm focus:border-brand-orange focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">{cargoTons.toFixed(2)} т</Badge>
                  <Badge variant="secondary">{cargoPallets} паллет</Badge>
                  {availableMode && (
                    <Badge variant={tooHeavy ? 'destructive' : 'secondary'}>
                      {formatMoney(cost)} • {duration} ч
                    </Badge>
                  )}
                </div>
                <div className="text-[11px] text-brand-blue/60">
                  Маршрут: {wh.name} → {otherCity?.name}
                </div>
              </div>
            ) : (
              <p className="text-sm text-brand-blue/60">
                Чтобы отправить груз, нужен склад в одной из конечных точек маршрута,
                и в инвентаре должны быть товары.
              </p>
            )}
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {t('common.cancel')}
          </Button>
          {route.availableModes.length > 0 && whIsOnRoute && (
            <Button
              onClick={handleDispatch}
              disabled={cargo.length === 0 || tooHeavy}
            >
              {t('route.dispatchCargo')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function cargoDescription(cargo: CargoItem[]): string {
  if (cargo.length === 0) return '';
  if (cargo.length === 1) {
    const p = getProduct(cargo[0]!.productId);
    return `${p?.emoji ?? ''} ${p?.name ?? cargo[0]!.productId} × ${cargo[0]!.quantity}`;
  }
  return `Сборный груз × ${cargo.length}`;
}
