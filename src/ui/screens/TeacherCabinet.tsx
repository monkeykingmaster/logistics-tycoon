import { useEffect } from 'react';
import { Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { TeacherSidebar } from '@/ui/teacher/TeacherSidebar';
import { DemoModeBadge } from '@/ui/teacher/DemoModeBadge';
import { DashboardSection } from '@/ui/teacher/sections/DashboardSection';
import { StudentsSection } from '@/ui/teacher/sections/StudentsSection';
import { ScenariosSection } from '@/ui/teacher/sections/ScenariosSection';
import { GradingSection } from '@/ui/teacher/sections/GradingSection';
import { ExportSection } from '@/ui/teacher/sections/ExportSection';
import { SettingsSection } from '@/ui/teacher/sections/SettingsSection';
import { Button } from '@/ui/components/button';
import { useTeacherStore } from '@/store/teacherStore';

export function TeacherCabinet() {
  const section = useTeacherStore((s) => s.currentSection);
  const isLoaded = useTeacherStore((s) => s.isLoaded);
  const initialize = useTeacherStore((s) => s.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (!isLoaded) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-brand-cream">
        <p className="text-sm text-brand-blue/60">Загрузка демо-данных…</p>
      </div>
    );
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Ссылка скопирована в буфер обмена');
    } catch {
      toast.info(`Скопируйте вручную: ${window.location.href}`);
    }
  };

  return (
    <div className="relative z-10 flex h-screen w-full bg-brand-cream">
      <TeacherSidebar />
      <main className="relative flex-1 overflow-auto p-6">
        <Button
          variant="outline"
          size="sm"
          onClick={handleShare}
          className="absolute right-6 top-6 z-10 bg-white/90 shadow-sm"
        >
          <Share2 className="mr-1 h-4 w-4" />
          Поделиться демо
        </Button>
        {section === 'dashboard' && <DashboardSection />}
        {section === 'students' && <StudentsSection />}
        {section === 'scenarios' && <ScenariosSection />}
        {section === 'grading' && <GradingSection />}
        {section === 'export' && <ExportSection />}
        {section === 'settings' && <SettingsSection />}
      </main>
      <DemoModeBadge />
    </div>
  );
}
