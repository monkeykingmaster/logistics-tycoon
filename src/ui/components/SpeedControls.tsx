import { useTranslation } from 'react-i18next';
import { Pause, Play, FastForward, Rabbit, Turtle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/ui/components/tooltip';
import { useGameStore } from '@/store/gameStore';
import { cn } from '@/lib/utils';
import type { GameSpeed } from '@/core/types';

interface SpeedButtonConfig {
  speed: GameSpeed;
  Icon: typeof Pause;
  tooltipKey: string;
}

const BUTTONS: SpeedButtonConfig[] = [
  { speed: 'paused', Icon: Pause, tooltipKey: 'speed.pause' },
  { speed: 'slow', Icon: Turtle, tooltipKey: 'speed.slow' },
  { speed: 'normal', Icon: Play, tooltipKey: 'speed.normal' },
  { speed: 'fast', Icon: FastForward, tooltipKey: 'speed.fast' },
  { speed: 'ultra', Icon: Rabbit, tooltipKey: 'speed.ultra' },
];

export function SpeedControls() {
  const { t } = useTranslation();
  const speed = useGameStore((s) => s.speed);
  const setSpeed = useGameStore((s) => s.setSpeed);

  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex items-center gap-1 rounded-lg bg-brand-blue/5 p-1">
        {BUTTONS.map(({ speed: btnSpeed, Icon, tooltipKey }) => {
          const isActive = speed === btnSpeed;
          return (
            <Tooltip key={btnSpeed}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setSpeed(btnSpeed)}
                  aria-label={t(tooltipKey)}
                  aria-pressed={isActive}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-md transition-all',
                    isActive
                      ? 'bg-brand-orange text-white shadow-sm'
                      : 'text-brand-blue/70 hover:bg-brand-blue/10 hover:text-brand-blue',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{t(tooltipKey)}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
