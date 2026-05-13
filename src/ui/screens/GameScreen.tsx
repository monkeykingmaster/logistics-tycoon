import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/components/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/card';
import { useGameStore } from '@/store/gameStore';
import { formatCurrency } from '@/lib/utils';

export function GameScreen() {
  const { t } = useTranslation();
  const setScreen = useGameStore((s) => s.setScreen);
  const money = useGameStore((s) => s.money);

  return (
    <div className="min-h-screen w-full bg-brand-cream p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <Button variant="ghost" onClick={() => setScreen('menu')}>
            {t('common.backToMenu')}
          </Button>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-brand-blue/70">Капитал</p>
            <p className="text-xl font-bold text-brand-blue">{formatCurrency(money)}</p>
          </div>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{t('game.placeholder')}</CardTitle>
            <CardDescription>{t('game.comingSoon')}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Игровой процесс будет реализован в Промптах 1-7.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
