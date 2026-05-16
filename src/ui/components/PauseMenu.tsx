import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Save, Settings, DoorOpen, GraduationCap } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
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
import { Button } from '@/ui/components/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/ui/components/tooltip';
import { useGameStore } from '@/store/gameStore';
import { toast } from 'sonner';

interface PauseMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PauseMenu({ open, onOpenChange }: PauseMenuProps) {
  const { t } = useTranslation();
  const saveGame = useGameStore((s) => s.saveGame);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const returnToMenu = useGameStore((s) => s.returnToMenu);
  const isSaving = useGameStore((s) => s.isSaving);
  const startTutorial = useGameStore((s) => s.startTutorial);

  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  const handleResume = () => {
    resumeGame();
    onOpenChange(false);
  };

  const handleSave = async () => {
    const ok = await saveGame();
    if (ok) toast.success(t('toast.saved'));
  };

  const handleExit = () => {
    setConfirmExitOpen(false);
    onOpenChange(false);
    returnToMenu();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-2xl text-brand-blue">{t('pauseMenu.title')}</DialogTitle>
            <DialogDescription>{t('app.tagline')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 pt-2">
            <Button onClick={handleResume} size="lg" className="justify-start">
              <Play className="mr-2 h-4 w-4" />
              {t('pauseMenu.resume')}
            </Button>
            <Button
              onClick={handleSave}
              variant="outline"
              size="lg"
              disabled={isSaving}
              className="justify-start"
            >
              <Save className="mr-2 h-4 w-4" />
              {t('pauseMenu.save')}
            </Button>
            <TooltipProvider delayDuration={150}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className="block">
                    <Button
                      disabled
                      variant="outline"
                      size="lg"
                      className="w-full justify-start"
                    >
                      <Settings className="mr-2 h-4 w-4" />
                      {t('pauseMenu.settings')}
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>{t('pauseMenu.settingsTooltip')}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Button
              onClick={() => {
                onOpenChange(false);
                startTutorial();
              }}
              variant="outline"
              size="lg"
              className="justify-start"
            >
              <GraduationCap className="mr-2 h-4 w-4" />
              {t('pauseMenu.restartTutorial')}
            </Button>
            <Button
              onClick={() => setConfirmExitOpen(true)}
              variant="destructive"
              size="lg"
              className="justify-start"
            >
              <DoorOpen className="mr-2 h-4 w-4" />
              {t('pauseMenu.exit')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmExitOpen} onOpenChange={setConfirmExitOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('pauseMenu.confirmExitTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('pauseMenu.confirmExitMessage')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleExit}>
              {t('pauseMenu.confirmExitAction')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

