import { useTranslation } from 'react-i18next';
import { Trophy, AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Button } from '@/ui/components/button';
import {
  useGameStore,
  selectValuation,
  selectCurrentMonth,
} from '@/store/gameStore';
import {
  formatGameDate,
  formatMoney,
  formatMoneyShort,
} from '@/lib/format';
import { BANKRUPTCY_DAYS_LIMIT, BANKRUPTCY_THRESHOLD } from '@/data/balance';

export function GameOverModal() {
  const { t } = useTranslation();
  const status = useGameStore((s) => s.status);
  const cash = useGameStore((s) => s.cash);
  const gameDate = useGameStore((s) => s.gameDate);
  const reason = useGameStore((s) => s.gameOverReason);
  const valuation = useGameStore(selectValuation);
  const month = useGameStore(selectCurrentMonth);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const returnToMenu = useGameStore((s) => s.returnToMenu);
  const deleteSave = useGameStore((s) => s.deleteSave);

  const isOpen = status === 'victory' || status === 'gameover';
  const isVictory = status === 'victory';

  const handlePlayAgain = async () => {
    await startNewGame();
  };

  const handleToMenu = async () => {
    await deleteSave();
    returnToMenu();
  };

  return (
    <Dialog open={isOpen}>
      <DialogContent className="max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-cream">
            {isVictory ? (
              <Trophy className="h-7 w-7 text-brand-orange" />
            ) : (
              <AlertTriangle className="h-7 w-7 text-brand-red" />
            )}
          </div>
          <DialogTitle className="text-center text-2xl">
            {isVictory ? t('gameOver.victoryTitle') : t('gameOver.defeatTitle')}
          </DialogTitle>
          <DialogDescription className="text-center">
            {isVictory
              ? t('gameOver.victoryMessage', { value: formatMoneyShort(valuation) })
              : reason === 'bankruptcy'
                ? t('gameOver.defeatMessage', {
                    threshold: formatMoney(BANKRUPTCY_THRESHOLD),
                    days: BANKRUPTCY_DAYS_LIMIT,
                  })
                : t('gameOver.defeatMessage', {
                    threshold: formatMoney(BANKRUPTCY_THRESHOLD),
                    days: BANKRUPTCY_DAYS_LIMIT,
                  })}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <Stat label={t('gameOver.stats.monthsPlayed')} value={`${month}`} />
          <Stat
            label={t('gameOver.stats.finalValuation')}
            value={formatMoneyShort(valuation)}
          />
          <Stat label={t('gameOver.stats.finalCash')} value={formatMoney(cash)} />
          <Stat label={t('gameOver.stats.endDate')} value={formatGameDate(gameDate)} />
        </div>

        <div className="flex flex-col gap-2 pt-3 sm:flex-row">
          <Button onClick={handlePlayAgain} size="lg" className="flex-1">
            {t('gameOver.playAgain')}
          </Button>
          <Button onClick={handleToMenu} variant="outline" size="lg" className="flex-1">
            {t('gameOver.toMenu')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-brand-blue/10 bg-brand-cream/50 p-3">
      <div className="text-[10px] uppercase tracking-wider text-brand-blue/60">{label}</div>
      <div className="mt-1 text-sm font-semibold text-brand-blue">{value}</div>
    </div>
  );
}
