import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Target, ChevronRight, ChevronDown, Check } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/ui/components/button';
import { QUESTS } from '@/data/quests';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

export function QuestWidget() {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const state = useGameStore((s) => s);
  const claimQuest = useGameStore((s) => s.claimQuest);

  const summary = useMemo(() => {
    let completed = 0;
    let claimed = 0;
    for (const q of QUESTS) {
      if (state.questClaimed[q.id]) {
        claimed += 1;
        completed += 1;
      } else if (q.isComplete(state)) {
        completed += 1;
      }
    }
    return { completed, claimed, total: QUESTS.length };
  }, [state]);

  if (summary.claimed === QUESTS.length && !expanded) {
    // Hide widget completely once all quests claimed (de-clutter HUD).
    return null;
  }

  return (
    <div
      data-tutorial="quest-widget"
      className="pointer-events-auto fixed bottom-4 right-4 z-20 w-72 max-w-[88vw] rounded-2xl border border-brand-blue/10 bg-white/95 shadow-lg backdrop-blur-md"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-brand-blue">
          <Target className="h-4 w-4 text-brand-orange" />
          {t('quests.title')}
          <span className="text-xs text-brand-blue/60">
            ({summary.claimed} / {summary.total})
          </span>
        </span>
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-brand-blue/50" />
        ) : (
          <ChevronRight className="h-4 w-4 text-brand-blue/50" />
        )}
      </button>
      {expanded && (
        <ul className="space-y-1 border-t border-brand-blue/10 px-3 py-2">
          {QUESTS.map((q) => {
            const isComplete = q.isComplete(state);
            const isClaimed = !!state.questClaimed[q.id];
            return (
              <li
                key={q.id}
                className={cn(
                  'rounded-md border px-2 py-1.5 text-xs',
                  isClaimed
                    ? 'border-brand-green/30 bg-brand-green/5 text-brand-green/80'
                    : isComplete
                      ? 'border-brand-orange/30 bg-brand-orange/5 text-brand-blue'
                      : 'border-brand-blue/10 bg-white text-brand-blue/70',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">
                      {isClaimed && <Check className="mr-1 inline h-3 w-3" />}
                      {t(q.titleKey)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-brand-blue/60">
                      {t(q.descKey)} · +{formatMoney(q.reward)}
                    </div>
                  </div>
                  {!isClaimed && isComplete && (
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        claimQuest(q.id);
                      }}
                      className="h-6 shrink-0 px-2 text-[10px]"
                    >
                      {t('quests.claim')}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
