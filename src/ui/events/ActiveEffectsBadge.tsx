import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Badge } from '@/ui/components/badge';
import { useGameStore } from '@/store/gameStore';
import { describeEffect } from '@/core/events/eventEffects';

export function ActiveEffectsBadge() {
  const { t } = useTranslation();
  const effects = useGameStore((s) => s.activeEffects);
  const gameDate = useGameStore((s) => s.gameDate);
  const [open, setOpen] = useState(false);

  const count = effects.length;
  const labelKey = count === 0 ? 'effectsBadge.none' : 'effectsBadge.many';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md border border-brand-blue/10 bg-white/80 px-2 py-0.5 text-xs font-semibold text-brand-blue shadow-sm transition hover:bg-white"
      >
        {t(labelKey, { count })}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('effectsBadge.listTitle')}</DialogTitle>
          </DialogHeader>
          {effects.length === 0 ? (
            <p className="text-sm text-brand-blue/60">{t('event.noEffects')}</p>
          ) : (
            <div className="max-h-[60vh] space-y-2 overflow-y-auto">
              {effects.map((e) => {
                const remainingDays = Math.max(
                  0,
                  Math.ceil(
                    (new Date(e.endDate).getTime() - gameDate.getTime()) /
                      (24 * 60 * 60 * 1000),
                  ),
                );
                return (
                  <div
                    key={e.id}
                    className="flex items-start gap-2 rounded-md border border-brand-blue/10 bg-brand-cream/40 p-2"
                  >
                    <span className="text-xl">{e.sourceEmoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-brand-blue">{e.sourceTitle}</div>
                      <div className="text-xs text-brand-blue/70">{describeEffect(e)}</div>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">
                      {t('event.expiresIn', { days: remainingDays })}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
