import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/components/button';
import { Card } from '@/ui/components/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/ui/components/alert-dialog';
import { useGameStore } from '@/store/gameStore';

export function MainMenu() {
  const { t } = useTranslation();
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const loadGame = useGameStore((s) => s.loadGame);
  const refreshHasSave = useGameStore((s) => s.refreshHasSave);
  const hasSaveOnDisk = useGameStore((s) => s.hasSaveOnDisk);

  const [confirmNewOpen, setConfirmNewOpen] = useState(false);

  useEffect(() => {
    void refreshHasSave();
  }, [refreshHasSave]);

  const handleNewGame = () => {
    if (hasSaveOnDisk) {
      setConfirmNewOpen(true);
    } else {
      void startNewGame();
    }
  };

  const handleContinue = () => {
    void loadGame();
  };

  const handleConfirmedNew = async () => {
    setConfirmNewOpen(false);
    await startNewGame();
  };

  return (
    <>
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6">
        <Card className="pointer-events-auto w-full max-w-md border-brand-blue/10 bg-white/85 p-8 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col items-center gap-6">
            <div className="text-center">
              <h2 className="text-sm font-semibold uppercase tracking-widest text-brand-blue/80">
                {t('app.title')}
              </h2>
              <p className="mt-1 text-xs italic text-brand-blue/60">{t('app.tagline')}</p>
            </div>

            <div className="flex w-full flex-col gap-3">
              <Button size="lg" onClick={handleNewGame}>
                {t('menu.newGame')}
              </Button>
              <Button
                size="lg"
                variant="outline"
                disabled={!hasSaveOnDisk}
                onClick={handleContinue}
              >
                {t('menu.continue')}
              </Button>
              <Button size="lg" variant="secondary" onClick={() => setScreen('teacher')}>
                {t('menu.teacherCabinet')}
              </Button>
            </div>

            <p className="text-xs text-brand-blue/50">{t('app.version')}</p>
          </div>
        </Card>
      </div>

      <AlertDialog open={confirmNewOpen} onOpenChange={setConfirmNewOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('menu.confirmNewGameTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('menu.confirmNewGameMessage')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmedNew}>
              {t('menu.confirmNewGameAction')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
