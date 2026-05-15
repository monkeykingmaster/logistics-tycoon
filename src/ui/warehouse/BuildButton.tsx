import { useTranslation } from 'react-i18next';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/ui/components/button';

export function BuildButton() {
  const { t } = useTranslation();
  const isActive = useGameStore((s) => s.buildMode.isActive);
  const enter = useGameStore((s) => s.enterBuildMode);
  const exit = useGameStore((s) => s.exitBuildMode);

  return (
    <div className="pointer-events-auto fixed right-4 top-20 z-20">
      <Button
        size="lg"
        variant={isActive ? 'outline' : 'default'}
        onClick={() => (isActive ? exit() : enter())}
        className="shadow-lg"
      >
        {isActive ? t('warehouse.finish') : t('warehouse.build')}
      </Button>
    </div>
  );
}
