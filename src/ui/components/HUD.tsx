import { useTranslation } from 'react-i18next';
import { Menu, TrendingUp, TrendingDown, Wallet, Warehouse as WarehouseIcon, Star, Bell } from 'lucide-react';
import { useGameStore, selectValuation, selectCurrentMonth } from '@/store/gameStore';
import { SpeedControls } from '@/ui/components/SpeedControls';
import { Button } from '@/ui/components/button';
import { AppLogo } from '@/ui/components/AppLogo';
import { ActiveEffectsBadge } from '@/ui/events/ActiveEffectsBadge';
import { findCity } from '@/data/cities';
import { selectRecentReputationDelta, selectReputation } from '@/core/reputation/reputation';
import {
  formatGameDate,
  formatMoney,
  formatMoneyShort,
  formatPercent,
} from '@/lib/format';
import { TOTAL_GAME_MONTHS, VICTORY_VALUATION } from '@/data/balance';
import { cn } from '@/lib/utils';

interface HUDProps {
  onMenuClick: () => void;
  onAlertsClick?: () => void;
}

export function HUD({ onMenuClick, onAlertsClick }: HUDProps) {
  const { t } = useTranslation();
  const cash = useGameStore((s) => s.cash);
  const gameDate = useGameStore((s) => s.gameDate);
  const month = useGameStore(selectCurrentMonth);
  const valuation = useGameStore(selectValuation);
  const warehouses = useGameStore((s) => s.warehouses);
  const activeWarehouseId = useGameStore((s) => s.activeWarehouseId);
  const setActiveWarehouse = useGameStore((s) => s.setActiveWarehouse);
  const reputation = useGameStore(selectReputation);
  const repDelta7d = useGameStore(selectRecentReputationDelta);
  const alertCount = useGameStore((s) => s.alerts.length);

  const activeWh = warehouses.find((w) => w.id === activeWarehouseId);
  const activeCity = activeWh ? findCity(activeWh.city) : null;
  const cycleActiveWarehouse = () => {
    if (warehouses.length < 2) return;
    const idx = warehouses.findIndex((w) => w.id === activeWarehouseId);
    const next = warehouses[(idx + 1) % warehouses.length];
    if (next) setActiveWarehouse(next.id);
  };

  const isNegative = cash < 0;
  const progressRatio = valuation / VICTORY_VALUATION;

  return (
    <div data-tutorial="hud" className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center p-3">
      <div className="pointer-events-auto flex w-full max-w-6xl items-center gap-3 rounded-2xl border border-brand-blue/10 bg-white/85 px-4 py-2.5 shadow-lg backdrop-blur-md">
        {/* Left: Logo + Menu */}
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onMenuClick} aria-label={t('hud.menu')} className="pr-1">
            <Menu className="h-4 w-4" />
          </Button>
          <AppLogo size="sm" showText={false} />
        </div>

        <div className="h-8 w-px bg-brand-blue/10" />

        {/* Date + Month */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex flex-col whitespace-nowrap">
            <span className="text-[10px] uppercase tracking-wider text-brand-blue/50">
              {t('hud.month', { current: month, total: TOTAL_GAME_MONTHS })}
            </span>
            <span className="text-sm font-medium text-brand-blue">
              {formatGameDate(gameDate)}
            </span>
          </div>
          <ActiveEffectsBadge />
          {activeWh && (
            <button
              type="button"
              onClick={cycleActiveWarehouse}
              disabled={warehouses.length < 2}
              data-tutorial="warehouse-selector"
              title={
                warehouses.length >= 2
                  ? t('hud.cycleWarehouse')
                  : t('hud.warehouseOnly')
              }
              className={cn(
                'flex items-center gap-1 rounded-md border border-brand-blue/10 bg-brand-cream/50 px-2 py-1 text-xs text-brand-blue transition',
                warehouses.length >= 2 && 'cursor-pointer hover:bg-brand-cream',
              )}
            >
              <WarehouseIcon className="h-3.5 w-3.5 text-brand-blue/70" />
              <span className="font-medium">{activeCity?.name ?? activeWh.city}</span>
              {warehouses.length > 1 && (
                <span className="text-brand-blue/50">
                  {warehouses.findIndex((w) => w.id === activeWh.id) + 1}/{warehouses.length}
                </span>
              )}
            </button>
          )}
        </div>

        <div className="ml-auto flex items-center gap-4">
          {/* Alerts bell */}
          {alertCount > 0 && (
            <button
              type="button"
              onClick={onAlertsClick}
              data-tutorial="alerts-bell"
              className="relative flex items-center gap-1 rounded-md border border-brand-red/30 bg-brand-red/5 px-2 py-1 text-xs font-semibold text-brand-red transition hover:bg-brand-red/10"
              title={t('hud.alertsTooltip', { count: alertCount })}
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="tabular-nums">{alertCount}</span>
            </button>
          )}

          {/* Reputation */}
          <div
            className="hidden flex-col items-end sm:flex"
            title={t('hud.reputationTooltip', { delta: repDelta7d })}
            data-tutorial="reputation-badge"
          >
            <span className="text-[10px] uppercase tracking-wider text-brand-blue/50">
              {t('hud.reputation')}
            </span>
            <div className="flex items-center gap-1.5">
              <Star
                className={cn(
                  'h-3.5 w-3.5',
                  reputation >= 75
                    ? 'text-amber-500'
                    : reputation < 30
                      ? 'text-brand-red'
                      : 'text-brand-blue/60',
                )}
              />
              <span className="tabular-nums text-sm font-semibold text-brand-blue">
                {reputation}
              </span>
              {repDelta7d !== 0 && (
                <span
                  className={cn(
                    'text-[10px] tabular-nums',
                    repDelta7d > 0 ? 'text-brand-green' : 'text-brand-red',
                  )}
                >
                  {repDelta7d > 0 ? '+' : ''}
                  {repDelta7d}
                </span>
              )}
            </div>
          </div>

          <div className="hidden h-8 w-px bg-brand-blue/10 sm:block" />

          {/* Cash */}
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Wallet
              className={cn(
                'hidden h-5 w-5 sm:block',
                isNegative ? 'text-brand-red' : 'text-brand-green',
              )}
            />
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-wider text-brand-blue/50">
                {t('hud.balance')}
              </span>
              <span
                className={cn(
                  'tabular-nums text-base font-bold transition-colors',
                  isNegative ? 'text-brand-red' : 'text-brand-green',
                )}
              >
                {formatMoney(cash)}
              </span>
            </div>
          </div>

          <div className="hidden h-8 w-px bg-brand-blue/10 sm:block" />

          {/* Valuation */}
          <div className="hidden flex-col items-end sm:flex">
            <span className="text-[10px] uppercase tracking-wider text-brand-blue/50">
              {t('hud.valuation')}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="tabular-nums text-sm font-semibold text-brand-blue">
                {formatMoneyShort(valuation)}
              </span>
              {progressRatio >= 1 ? (
                <TrendingUp className="h-3.5 w-3.5 text-brand-green" />
              ) : (
                <TrendingDown
                  className={cn(
                    'h-3.5 w-3.5',
                    progressRatio < 0.5 ? 'text-brand-red/70' : 'text-brand-orange',
                  )}
                />
              )}
              <span className="text-[10px] text-brand-blue/60">
                {formatPercent(progressRatio)}
              </span>
            </div>
          </div>

          <div className="h-8 w-px bg-brand-blue/10" />

          <SpeedControls />
        </div>
      </div>
    </div>
  );
}
