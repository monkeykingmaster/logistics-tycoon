import { useState } from 'react';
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
import { findCity, CITIES } from '@/data/cities';
import { findRoute, routesFromCity } from '@/data/routes';
import { haversineDistance, calculateRoadDistance } from '@/core/routing/distance';
import { WAREHOUSE_PRESETS, type WarehousePreset } from '@/data/warehousePresets';
import { formatMoney } from '@/lib/format';

export function CityModal() {
  const { t } = useTranslation();
  const cityId = useGameStore((s) => s.selectedCityId);
  const close = useGameStore((s) => s.closeCityModal);
  const openRoute = useGameStore((s) => s.openRouteModal);
  const hasWarehouseHere = useGameStore((s) =>
    cityId ? s.warehouses.some((w) => w.city === cityId) : false,
  );
  const cash = useGameStore((s) => s.cash);
  const openWh = useGameStore((s) => s.openWarehouse);
  const [preset, setPreset] = useState<WarehousePreset>('medium');

  if (!cityId) return null;
  const city = findCity(cityId);
  if (!city) return null;

  const moscow = findCity('moscow')!;
  const distToMoscow =
    city.id === 'moscow'
      ? 0
      : Math.round(
          calculateRoadDistance(
            haversineDistance(moscow.lat, moscow.lon, city.lat, city.lon),
          ),
        );

  const riskBucket = city.riskLevel < 0.18 ? 'low' : city.riskLevel < 0.32 ? 'medium' : 'high';
  const fromHere = routesFromCity(city.id);

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            {city.name}
            {city.isPlayerHub && (
              <Badge variant="secondary" className="bg-brand-orange/15 text-brand-orange">
                {t('city.playerHub')}
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            {city.lat.toFixed(2)}°N, {city.lon.toFixed(2)}°E
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          <Stat label={t('city.demandMultiplier')} value={`×${city.demandMultiplier.toFixed(1)}`} />
          <Stat label={t('city.riskLevel')} value={t(`risk.${riskBucket}`)} />
          <Stat label={t('city.distanceFromMoscow')} value={`${distToMoscow.toLocaleString('ru-RU')} км`} />

          <div className="pt-2">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
              {t('city.transportCapabilities')}
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{t('city.hasTruck')}</Badge>
              <Badge variant={city.hasRail ? 'secondary' : 'outline'}>
                {city.hasRail ? t('city.hasRail') : t('city.noRail')}
              </Badge>
              <Badge variant={city.hasPort ? 'secondary' : 'outline'}>
                {city.hasPort ? t('city.hasPort') : t('city.noPort')}
              </Badge>
            </div>
          </div>

          <div className="mt-3 rounded-lg border-2 border-brand-orange/30 bg-brand-orange/5 p-3">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-orange">
              🏗 {t('warehouse.openHere')}
            </div>
            {hasWarehouseHere ? (
              <Badge variant="secondary" className="bg-brand-green/15 text-brand-green">
                {t('warehouse.alreadyHere')}
              </Badge>
            ) : (
              <div className="flex flex-col gap-2">
                <div
                  role="radiogroup"
                  aria-label={t('warehouse.openHere')}
                  className="grid grid-cols-3 gap-2"
                >
                  {(['small', 'medium', 'large'] as WarehousePreset[]).map((p) => {
                    const def = WAREHOUSE_PRESETS[p];
                    const selected = preset === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setPreset(p);
                        }}
                        className={`rounded-lg border-2 px-2 py-2 text-center text-xs transition ${
                          selected
                            ? 'border-brand-orange bg-white text-brand-blue shadow-sm'
                            : 'border-brand-blue/15 bg-white/60 text-brand-blue/70 hover:border-brand-orange/40 hover:bg-white'
                        }`}
                      >
                        <div className="font-bold">
                          {t(`warehouse.preset.${p}.name`)}
                        </div>
                        <div className="mt-0.5 text-[10px] text-brand-blue/60">
                          {def.capacityHint} {t('warehouse.pallets')}
                        </div>
                        <div className="text-[10px] text-brand-blue/60">
                          {formatMoney(def.monthlyRent)}/{t('warehouse.mo')}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <Button
                  size="sm"
                  disabled={cash < WAREHOUSE_PRESETS[preset].openingCost}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openWh(cityId, preset);
                  }}
                  className="bg-brand-orange hover:bg-brand-orange/90"
                >
                  {t('warehouse.openBtn', { cost: formatMoney(WAREHOUSE_PRESETS[preset].openingCost) })}
                </Button>
              </div>
            )}
          </div>

          <div className="pt-2">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
              {t('city.activeRoutes')}
            </div>
            <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
              {fromHere.map((r) => {
                const otherId = r.fromCityId === city.id ? r.toCityId : r.fromCityId;
                const other = CITIES.find((c) => c.id === otherId);
                if (!other) return null;
                const route = findRoute(city.id, other.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => route && openRoute(route.id)}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition hover:bg-brand-cream"
                  >
                    <span className="font-medium text-brand-blue">{other.name}</span>
                    <span className="text-xs text-brand-blue/60">
                      {r.distanceKm.toLocaleString('ru-RU')} км →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {t('common.ok')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-brand-cream/50 px-3 py-2">
      <span className="text-[11px] uppercase tracking-wider text-brand-blue/60">{label}</span>
      <span className="font-semibold text-brand-blue">{value}</span>
    </div>
  );
}
