import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { EOQCalculator } from './EOQCalculator';
import { ABCXYZAnalyzer } from './ABCXYZAnalyzer';
import { SafetyStockCalculator } from './SafetyStockCalculator';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApplyEOQ?: (params: { supplierId: string; productId: string; quantity: number }) => void;
}

export function ToolsPanel({ open, onOpenChange, onApplyEOQ }: Props) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('tools.title')}</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="eoq" className="w-full">
          <TabsList>
            <TabsTrigger value="eoq" className="text-xs">{t('tools.eoq')}</TabsTrigger>
            <TabsTrigger value="abcxyz" className="text-xs">{t('tools.abcxyz')}</TabsTrigger>
            <TabsTrigger value="ss" className="text-xs">{t('tools.safetyStock')}</TabsTrigger>
          </TabsList>
          <TabsContent value="eoq" className="mt-4">
            <EOQCalculator onApply={onApplyEOQ} />
          </TabsContent>
          <TabsContent value="abcxyz" className="mt-4">
            <ABCXYZAnalyzer />
          </TabsContent>
          <TabsContent value="ss" className="mt-4">
            <SafetyStockCalculator />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
