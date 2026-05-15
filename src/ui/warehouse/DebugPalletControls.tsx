import { useTranslation } from 'react-i18next';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/ui/components/button';

export function DebugPalletControls() {
  const { t } = useTranslation();
  const adjust = useGameStore((s) => s.adjustPallets);

  if (!import.meta.env.DEV) return null;

  return (
    <div className="pointer-events-auto fixed bottom-4 left-4 z-20 flex flex-col gap-2 rounded-xl border border-brand-blue/20 bg-white/90 p-3 shadow-md backdrop-blur-md">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-blue/60">
        {t('warehouse.debug.title')}
      </span>
      <div className="flex gap-1">
        <Button size="sm" variant="outline" onClick={() => adjust(-20)}>
          {t('warehouse.debug.minus20')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => adjust(-1)}>
          {t('warehouse.debug.minus1')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => adjust(1)}>
          {t('warehouse.debug.plus1')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => adjust(20)}>
          {t('warehouse.debug.plus20')}
        </Button>
      </div>
    </div>
  );
}
