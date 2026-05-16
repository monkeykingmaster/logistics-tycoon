import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  GraduationCap,
  Film,
  Compass,
  Download,
  Settings,
  ArrowLeft,
} from 'lucide-react';
import { useTeacherStore, type TeacherSection } from '@/store/teacherStore';
import { useGameStore } from '@/store/gameStore';
import { cn } from '@/lib/utils';

interface NavItem {
  section: TeacherSection;
  Icon: typeof BarChart3;
  labelKey: string;
}

const NAV: NavItem[] = [
  { section: 'dashboard', Icon: BarChart3, labelKey: 'teacher.nav.dashboard' },
  { section: 'students', Icon: GraduationCap, labelKey: 'teacher.nav.students' },
  { section: 'scenarios', Icon: Film, labelKey: 'teacher.nav.scenarios' },
  { section: 'grading', Icon: Compass, labelKey: 'teacher.nav.grading' },
  { section: 'export', Icon: Download, labelKey: 'teacher.nav.export' },
  { section: 'settings', Icon: Settings, labelKey: 'teacher.nav.settings' },
];

export function TeacherSidebar() {
  const { t } = useTranslation();
  const section = useTeacherStore((s) => s.currentSection);
  const setSection = useTeacherStore((s) => s.setSection);
  const returnToMenu = useGameStore((s) => s.returnToMenu);

  return (
    <aside className="flex h-screen w-64 flex-shrink-0 flex-col bg-brand-blue text-white">
      <header className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-2">
          <img
            src="/assets/ui/logo.png"
            alt="Trucks&Troubles"
            width={40}
            height={40}
            className="object-contain"
          />
          <span className="font-bold text-white">Trucks&amp;Troubles</span>
        </div>
        <div className="mt-3 text-xs uppercase tracking-wider text-white/50">
          {t('teacher.sidebar.role')}
        </div>
        <div className="mt-1 text-base font-semibold">Кудряшов А.В.</div>
        <div className="mt-2 text-xs text-white/60">
          {t('teacher.sidebar.course')}
        </div>
      </header>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        {NAV.map(({ section: s, Icon, labelKey }) => {
          const active = section === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setSection(s)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-brand-orange text-white shadow-sm'
                  : 'text-white/80 hover:bg-white/10 hover:text-white',
              )}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={returnToMenu}
        className="flex items-center gap-2 border-t border-white/10 px-5 py-4 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('teacher.sidebar.backToMenu')}
      </button>
    </aside>
  );
}
