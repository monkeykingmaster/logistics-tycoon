import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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

const BUILD_LABEL = 'v1.0.0 demo · сборка 2026-05-19 · Москва';

export function MainMenu() {
  const { t } = useTranslation();
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const loadGame = useGameStore((s) => s.loadGame);
  const refreshHasSave = useGameStore((s) => s.refreshHasSave);
  const hasSaveOnDisk = useGameStore((s) => s.hasSaveOnDisk);

  const [confirmNewOpen, setConfirmNewOpen] = useState(false);
  const logoClickCount = useRef(0);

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

  const handleVersionClick = () => {
    logoClickCount.current += 1;
    if (logoClickCount.current === 10) {
      toast.success('🎉 Спасибо, что играете в Trucks&Troubles!');
      logoClickCount.current = 0;
    }
  };

  return (
    <>
      <div className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center px-6 pb-16">
        <Card className="pointer-events-auto w-full max-w-md border-brand-blue/10 bg-white/90 p-7 shadow-2xl backdrop-blur-md transition-all">
          <div className="flex flex-col items-stretch gap-3">
            <Button
              size="lg"
              onClick={handleNewGame}
              className="group h-14 text-base transition-transform duration-200 hover:scale-[1.03]"
            >
              <span className="mr-2 transition-transform group-hover:rotate-12">🎮</span>
              {t('menu.newGame')}
            </Button>
            <Button
              size="lg"
              variant="outline"
              disabled={!hasSaveOnDisk}
              onClick={handleContinue}
              className="h-14 text-base transition-transform duration-200 hover:scale-[1.02]"
            >
              <span className="mr-2">💾</span>
              {t('menu.continue')}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => setScreen('teacher')}
              className="h-14 text-base transition-transform duration-200 hover:scale-[1.02]"
            >
              <span className="mr-2">🎓</span>
              {t('menu.teacherCabinet')}
            </Button>

            <button
              type="button"
              onClick={handleVersionClick}
              className="mt-3 cursor-default select-none text-center text-[11px] uppercase tracking-wider text-brand-blue/50 transition hover:text-brand-blue/70"
            >
              {BUILD_LABEL}
            </button>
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
