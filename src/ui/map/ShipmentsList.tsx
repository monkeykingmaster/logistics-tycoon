import { useTranslation } from 'react-i18next';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/ui/components/button';
import { Card } from '@/ui/components/card';
import { findCity } from '@/data/cities';
import { findRoute } from '@/data/routes';
import { TRANSPORT_ICONS } from '@/data/transportModes';
import { getShipmentProgress } from '@/core/routing/shipments';
import { formatGameDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

export function ShipmentsList() {
  const { t } = useTranslation();
  const shipments = useGameStore((s) => s.shipments);
  const gameDate = useGameStore((s) => s.gameDate);
  const dispatchShipment = useGameStore((s) => s.dispatchShipment);

  const active = shipments.filter((s) => s.status === 'in-transit');

  const handleTest = () => {
    const route = findRoute('moscow', 'spb');
    if (!route) return;
    dispatchShipment({
      routeId: route.id,
      mode: 'truck',
      cargoTons: 10,
      description: 'Тестовая отправка',
    });
  };

  return (
    <aside className="pointer-events-auto fixed right-0 top-32 z-20 flex max-h-[calc(100vh-160px)] w-[320px] flex-col rounded-l-2xl border-l border-brand-blue/10 bg-white/90 shadow-xl backdrop-blur-md">
      <header className="border-b border-brand-blue/10 px-4 py-3">
        <h2 className="text-base font-bold text-brand-blue">
          {t('map.activeShipments')}
        </h2>
      </header>

      <div className="flex-1 overflow-y-auto p-3">
        {active.length === 0 ? (
          <p className="text-sm leading-relaxed text-brand-blue/60">{t('map.noShipments')}</p>
        ) : (
          <div className="space-y-2">
            {active.map((sh) => {
              const from = findCity(sh.fromCityId);
              const to = findCity(sh.toCityId);
              const progress = getShipmentProgress(sh, gameDate);
              const pct = Math.round(progress * 100);
              return (
                <Card key={sh.id} className="p-3">
                  <div className="flex items-start gap-2">
                    <span className="text-xl">{TRANSPORT_ICONS[sh.mode]}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-brand-blue">
                        {from?.name} → {to?.name}
                      </div>
                      <div className="truncate text-xs text-brand-blue/60">
                        {sh.cargoDescription}, {sh.cargoTons} т
                      </div>
                    </div>
                  </div>
                  <div className="mt-2">
                    <div className="relative h-2 w-full overflow-hidden rounded-full bg-brand-blue/10">
                      <div
                        className={cn('h-full rounded-full bg-brand-orange transition-all')}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-brand-blue/60">
                      <span>{pct}%</span>
                      <span>{formatMoney(sh.cost)}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-brand-blue/60">
                      {t('shipment.arrival', {
                        time: formatGameDate(new Date(sh.arrivalTime)),
                      })}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <footer className="border-t border-brand-blue/10 p-3">
        <Button variant="outline" className="w-full" onClick={handleTest}>
          {t('map.testShipment')}
        </Button>
      </footer>
    </aside>
  );
}
