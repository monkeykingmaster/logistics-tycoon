import { useTranslation } from 'react-i18next';
import { useGameStore, selectActiveWarehouse } from '@/store/gameStore';
import { Badge } from '@/ui/components/badge';
import {
  getOccupiedCapacity,
  getOverflow,
  getTotalCapacity,
  getUtilization,
  hasDock,
} from '@/core/warehouse/capacity';
import { PALLET_OVERFLOW_PENALTY_PER_DAY } from '@/data/balance';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

export function CapacityBar() {
  const { t } = useTranslation();
  const wh = useGameStore(selectActiveWarehouse);

  if (!wh) return null;

  const total = getTotalCapacity(wh);
  const used = getOccupiedCapacity(wh);
  const utilization = getUtilization(wh);
  const overflow = getOverflow(wh);
  const dock = hasDock(wh);

  const pct = utilization * 100;
  const barColor =
    overflow > 0 || pct > 85
      ? 'bg-brand-red'
      : pct > 60
        ? 'bg-brand-orange'
        : 'bg-brand-green';

  return (
    <div className="pointer-events-auto fixed bottom-4 left-1/2 z-20 w-[440px] max-w-[92vw] -translate-x-1/2 rounded-2xl border border-brand-blue/10 bg-white/90 px-4 py-3 shadow-lg backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-brand-blue">{t('warehouse.capacity.label')}</span>
        <span className="tabular-nums text-brand-blue">
          {t('warehouse.capacity.pallets', { used, total })}
        </span>
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full transition-all', barColor)}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Badge variant={dock ? 'secondary' : 'destructive'} className="text-[11px]">
          {dock ? t('warehouse.capacity.dockOk') : t('warehouse.capacity.dockMissing')}
        </Badge>
        {overflow > 0 && (
          <Badge variant="destructive" className="text-[11px]">
            {t('warehouse.capacity.overflow', {
              count: overflow,
              penalty: formatMoney(overflow * PALLET_OVERFLOW_PENALTY_PER_DAY),
            })}
          </Badge>
        )}
      </div>
    </div>
  );
}
