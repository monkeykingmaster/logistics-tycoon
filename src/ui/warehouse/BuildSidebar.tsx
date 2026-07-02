import { useTranslation } from 'react-i18next';
import { Eraser, X, Boxes } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/ui/components/button';
import { Card } from '@/ui/components/card';
import { Badge } from '@/ui/components/badge';
import { cn } from '@/lib/utils';
import { formatMoney } from '@/lib/format';
import { OBJECT_SPECS, ZONE_COSTS, ZONE_COLORS } from '@/data/warehouseObjects';
import type { BuildModeTool, WarehouseObjectType } from '@/core/types';

const OBJECT_ORDER: WarehouseObjectType[] = ['rack', 'dock'];
const ZONE_TOOLS: Array<{ tool: BuildModeTool; labelKey: string; color: string; cost: number }> = [
  { tool: 'zone-a', labelKey: 'warehouse.sidebar.zoneA', color: ZONE_COLORS['zone-a'], cost: ZONE_COSTS['zone-a'] },
  { tool: 'zone-b', labelKey: 'warehouse.sidebar.zoneB', color: ZONE_COLORS['zone-b'], cost: ZONE_COSTS['zone-b'] },
  { tool: 'zone-c', labelKey: 'warehouse.sidebar.zoneC', color: ZONE_COLORS['zone-c'], cost: ZONE_COSTS['zone-c'] },
  { tool: 'wall', labelKey: 'warehouse.sidebar.wall', color: '#1a1a1a', cost: ZONE_COSTS.wall },
];

export function BuildSidebar() {
  const { t } = useTranslation();
  const isActive = useGameStore((s) => s.buildMode.isActive);
  const selected = useGameStore((s) => s.buildMode.selectedTool);
  const selectTool = useGameStore((s) => s.selectTool);
  const exit = useGameStore((s) => s.exitBuildMode);
  const cash = useGameStore((s) => s.cash);

  if (!isActive) return null;

  return (
    <aside className="pointer-events-auto fixed right-0 top-0 z-30 flex h-full w-[320px] flex-col border-l border-brand-blue/10 bg-white/95 shadow-2xl backdrop-blur-md">
      <header className="flex items-center justify-between border-b border-brand-blue/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <Boxes className="h-5 w-5 text-brand-orange" />
          <h2 className="text-base font-bold text-brand-blue">
            {t('warehouse.sidebar.title')}
          </h2>
        </div>
        <Button variant="ghost" size="sm" onClick={exit}>
          <X className="mr-1 h-4 w-4" />
          {t('warehouse.sidebar.exit')}
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        {/* Объекты */}
        <Section title={t('warehouse.sidebar.objectsHeader')}>
          <div className="space-y-2">
            {OBJECT_ORDER.map((type) => {
              const spec = OBJECT_SPECS[type];
              const isSelected = selected === type;
              const canAfford = cash >= spec.cost;
              return (
                <Card
                  key={type}
                  role="button"
                  tabIndex={0}
                  data-tutorial={`build-${type}`}
                  onClick={() => selectTool(type)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectTool(type);
                    }
                  }}
                  className={cn(
                    'cursor-pointer border-2 p-3 transition',
                    isSelected
                      ? 'border-brand-orange bg-brand-orange/10'
                      : 'border-transparent hover:border-brand-blue/20',
                    !canAfford && 'opacity-60',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="h-10 w-10 flex-shrink-0 rounded-md"
                      style={{ background: spec.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-brand-blue">{spec.name}</span>
                        <Badge variant={canAfford ? 'secondary' : 'destructive'}>
                          {formatMoney(spec.cost)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-brand-blue/70">{spec.description}</p>
                      {spec.capacity > 0 && (
                        <p className="mt-1 text-xs italic text-brand-blue/50">
                          вместимость: {spec.capacity} паллет
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </Section>

        {/* Зоны / стены */}
        <Section title={t('warehouse.sidebar.zonesHeader')}>
          <div className="grid grid-cols-2 gap-2">
            {ZONE_TOOLS.map(({ tool, labelKey, color, cost }) => {
              const isSelected = selected === tool;
              return (
                <button
                  key={String(tool)}
                  type="button"
                  data-tutorial={`build-${tool}`}
                  onClick={() => selectTool(tool)}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border-2 p-2 text-left text-sm transition',
                    isSelected
                      ? 'border-brand-orange bg-brand-orange/10'
                      : 'border-transparent bg-brand-cream/40 hover:border-brand-blue/20',
                  )}
                >
                  <span
                    className="h-6 w-6 flex-shrink-0 rounded"
                    style={{ background: color }}
                  />
                  <div className="min-w-0">
                    <div className="truncate font-medium text-brand-blue">
                      {t(labelKey)}
                    </div>
                    <div className="text-[10px] text-brand-blue/60">{formatMoney(cost)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </Section>

        {/* Удаление */}
        <Section title={t('warehouse.sidebar.eraseHeader')}>
          <button
            type="button"
            onClick={() => selectTool('erase')}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg border-2 p-3 text-left transition',
              selected === 'erase'
                ? 'border-brand-red bg-brand-red/10'
                : 'border-transparent bg-brand-cream/40 hover:border-brand-red/30',
            )}
          >
            <Eraser className="h-5 w-5 text-brand-red" />
            <span className="font-medium text-brand-blue">{t('warehouse.sidebar.erase')}</span>
          </button>
        </Section>
      </div>

      <footer className="border-t border-brand-blue/10 px-4 py-3 text-[11px] leading-relaxed text-brand-blue/60">
        {t('warehouse.sidebar.hint')}
      </footer>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
        {title}
      </h3>
      {children}
    </section>
  );
}
