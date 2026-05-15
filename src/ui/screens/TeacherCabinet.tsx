import { useEffect } from 'react';
import { TeacherSidebar } from '@/ui/teacher/TeacherSidebar';
import { DemoModeBadge } from '@/ui/teacher/DemoModeBadge';
import { DashboardSection } from '@/ui/teacher/sections/DashboardSection';
import { StudentsSection } from '@/ui/teacher/sections/StudentsSection';
import { ScenariosSection } from '@/ui/teacher/sections/ScenariosSection';
import { GradingSection } from '@/ui/teacher/sections/GradingSection';
import { ExportSection } from '@/ui/teacher/sections/ExportSection';
import { SettingsSection } from '@/ui/teacher/sections/SettingsSection';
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

  return (
    <div className="relative z-10 flex h-screen w-full bg-brand-cream">
      <TeacherSidebar />
      <main className="flex-1 overflow-auto p-6">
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
