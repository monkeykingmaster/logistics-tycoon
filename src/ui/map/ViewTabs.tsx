import { useTranslation } from 'react-i18next';
import { useGameStore } from '@/store/gameStore';
import { Badge } from '@/ui/components/badge';
import { cn } from '@/lib/utils';
import type { ActiveView } from '@/core/types';

const TABS: Array<{ key: ActiveView; labelKey: string }> = [
  { key: 'warehouse', labelKey: 'view.warehouse' },
  { key: 'map', labelKey: 'view.map' },
];

export function ViewTabs() {
  const { t } = useTranslation();
  const view = useGameStore((s) => s.activeView);
  const setView = useGameStore((s) => s.setActiveView);
  const inTransit = useGameStore((s) =>
    s.shipments.filter((sh) => sh.status === 'in-transit').length,
  );

  return (
    <div data-tutorial="view-tabs" className="pointer-events-auto fixed left-1/2 top-20 z-20 -translate-x-1/2">
      <div className="flex items-center gap-2 rounded-2xl border border-brand-blue/10 bg-white/85 p-1.5 shadow-md backdrop-blur-md">
        {TABS.map(({ key, labelKey }) => {
          const isActive = view === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={cn(
                'rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-brand-orange text-white shadow-sm'
                  : 'text-brand-blue/70 hover:bg-brand-blue/5 hover:text-brand-blue',
              )}
            >
              {t(labelKey)}
            </button>
          );
        })}
        {inTransit > 0 && (
          <Badge variant="secondary" className="ml-1">
            {t('view.inTransit', { count: inTransit })}
          </Badge>
        )}
      </div>
    </div>
  );
}
