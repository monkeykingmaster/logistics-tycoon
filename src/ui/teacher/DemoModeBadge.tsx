import { useTranslation } from 'react-i18next';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/ui/components/tooltip';

export function DemoModeBadge() {
  const { t } = useTranslation();
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="pointer-events-auto fixed bottom-4 right-4 z-50 rounded-full border border-brand-orange/30 bg-white/90 px-3 py-1.5 text-xs font-semibold text-brand-orange shadow-md backdrop-blur-md">
            🎭 {t('teacher.demoMode.label')}
          </div>
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-xs">
          {t('teacher.demoMode.tooltip')}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
