import { useTranslation } from 'react-i18next';
import { Menu, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { useGameStore, selectValuation, selectCurrentMonth } from '@/store/gameStore';
import { SpeedControls } from '@/ui/components/SpeedControls';
import { Button } from '@/ui/components/button';
import { AppLogo } from '@/ui/components/AppLogo';
import { ActiveEffectsBadge } from '@/ui/events/ActiveEffectsBadge';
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
}

export function HUD({ onMenuClick }: HUDProps) {
  const { t } = useTranslation();
  const cash = useGameStore((s) => s.cash);
  const gameDate = useGameStore((s) => s.gameDate);
  const month = useGameStore(selectCurrentMonth);
  const valuation = useGameStore(selectValuation);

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
        </div>

        <div className="ml-auto flex items-center gap-4">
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
