import { useTranslation } from 'react-i18next';
import { useGameStore, selectActiveWarehouse } from '@/store/gameStore';
import { Badge } from '@/ui/components/badge';
import {
  getOccupiedCapacity,
  getTotalCapacity,
  hasDock,
} from '@/core/warehouse/capacity';
import { getWarehouseCapacityMultiplier } from '@/core/events/eventEffects';
import { PALLET_OVERFLOW_PENALTY_PER_DAY } from '@/data/balance';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

export function CapacityBar() {
  const { t } = useTranslation();
  const wh = useGameStore(selectActiveWarehouse);
  const effects = useGameStore((s) => s.activeEffects);

  if (!wh) return null;

  const rawTotal = getTotalCapacity(wh);
  const capacityMult = getWarehouseCapacityMultiplier(effects, wh.id, wh.city);
  const total = Math.floor(rawTotal * capacityMult);
  const used = getOccupiedCapacity(wh);
  const overflow = Math.max(0, used - total);
  const utilization = total > 0 ? Math.min(1, used / total) : 0;
  const dock = hasDock(wh);

  const pct = utilization * 100;
  const barColor =
    overflow > 0 || pct > 85
      ? 'bg-brand-red'
      : pct > 60
        ? 'bg-brand-orange'
        : 'bg-brand-green';

  const reduced = capacityMult < 1;

  return (
    <div className="pointer-events-auto fixed bottom-4 left-1/2 z-20 w-[440px] max-w-[92vw] -translate-x-1/2 rounded-2xl border border-brand-blue/10 bg-white/90 px-4 py-3 shadow-lg backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-brand-blue">{t('warehouse.capacity.label')}</span>
        <span className="tabular-nums text-brand-blue">
          {reduced ? (
            <>
              {t('warehouse.capacity.pallets', { used, total })}{' '}
              <span className="text-[10px] text-brand-red">
                ({Math.round(rawTotal)} −{Math.round((1 - capacityMult) * 100)}%)
              </span>
            </>
          ) : (
            t('warehouse.capacity.pallets', { used, total })
          )}
        </span>
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full transition-all', barColor)}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Badge variant={dock ? 'secondary' : 'destructive'} className="text-[11px]">
          {dock ? t('warehouse.capacity.dockOk') : t('warehouse.capacity.dockMissing')}
        </Badge>
        <div className="flex gap-2">
          {overflow > 0 && (
            <Badge variant="destructive" className="text-[11px]">
              {t('warehouse.capacity.overflow', {
                count: overflow,
                penalty: formatMoney(overflow * PALLET_OVERFLOW_PENALTY_PER_DAY),
              })}
            </Badge>
          )}
          {reduced && (
            <Badge variant="destructive" className="bg-brand-red/15 text-brand-red text-[11px]">
              {t('warehouse.capacity.reducedByEvent')}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}
