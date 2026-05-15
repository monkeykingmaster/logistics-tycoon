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

export function CityModal() {
  const { t } = useTranslation();
  const cityId = useGameStore((s) => s.selectedCityId);
  const close = useGameStore((s) => s.closeCityModal);
  const openRoute = useGameStore((s) => s.openRouteModal);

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
