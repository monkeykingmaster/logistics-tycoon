import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { useGameStore } from '@/store/gameStore';

interface Props {
  onOpenProcurement: () => void;
  onOpenContracts: () => void;
  onOpenInventory: () => void;
  onOpenTools: () => void;
}

export function TopBarButtons({
  onOpenProcurement,
  onOpenContracts,
  onOpenInventory,
  onOpenTools,
}: Props) {
  const { t } = useTranslation();
  const availableContracts = useGameStore((s) =>
    s.salesContracts.filter((c) => c.status === 'available').length,
  );
  const acceptedContracts = useGameStore((s) =>
    s.salesContracts.filter((c) => c.status === 'accepted').length,
  );

  return (
    <div className="pointer-events-auto fixed left-4 top-20 z-20 flex flex-col gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={onOpenProcurement}
        className="bg-white/90 shadow-md"
        data-tutorial="procurement-btn"
      >
        {t('topbar.procurement')}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={onOpenContracts}
        className="relative bg-white/90 shadow-md"
        data-tutorial="contracts-btn"
      >
        {t('topbar.contracts')}
        {availableContracts + acceptedContracts > 0 && (
          <Badge
            variant="secondary"
            className="ml-2 h-5 bg-brand-orange/15 text-brand-orange"
          >
            {availableContracts + acceptedContracts}
          </Badge>
        )}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={onOpenInventory}
        className="bg-white/90 shadow-md"
      >
        {t('topbar.inventory')}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={onOpenTools}
        className="bg-white/90 shadow-md"
        data-tutorial="tools-btn"
      >
        {t('topbar.tools')}
      </Button>
    </div>
  );
}
