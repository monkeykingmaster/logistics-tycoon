import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/ui/components/card';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/table';
import { StudentAvatar } from '@/ui/teacher/components/StudentAvatar';
import { useTeacherStore } from '@/store/teacherStore';
import { formatGameDateShort } from '@/lib/format';
import { cn } from '@/lib/utils';
import { StudentProfileSection } from './StudentProfileSection';
import type { MockStudent } from '@/data/mockStudents';

const PERFORMANCE_COLOR: Record<MockStudent['performance'], string> = {
  top: 'bg-brand-green/5',
  average: '',
  struggling: 'bg-brand-red/5',
};

const PERFORMANCE_BADGE: Record<MockStudent['performance'], string> = {
  top: 'bg-brand-green/15 text-brand-green',
  average: 'bg-brand-blue/15 text-brand-blue',
  struggling: 'bg-brand-red/15 text-brand-red',
};

export function StudentsSection() {
  const { t } = useTranslation();
  const students = useTeacherStore((s) => s.students);
  const filter = useTeacherStore((s) => s.studentsFilter);
  const setFilter = useTeacherStore((s) => s.setFilter);
  const sort = useTeacherStore((s) => s.studentsSort);
  const setSort = useTeacherStore((s) => s.setSort);
  const selectedId = useTeacherStore((s) => s.selectedStudentId);
  const selectStudent = useTeacherStore((s) => s.selectStudent);

  const filtered = useMemo(() => {
    let xs = students.filter((s) => {
      if (filter.group !== 'all' && s.groupId !== filter.group) return false;
      if (filter.performance !== 'all' && s.performance !== filter.performance) return false;
      if (filter.search) {
        const q = filter.search.toLowerCase();
        const full = `${s.lastName} ${s.firstName} ${s.patronymic}`.toLowerCase();
        if (!full.includes(q) && !s.studentBookNumber.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    const dir = sort.direction === 'asc' ? 1 : -1;
    xs = [...xs].sort((a, b) => {
      const ka = readKey(a, sort.column);
      const kb = readKey(b, sort.column);
      if (typeof ka === 'number' && typeof kb === 'number') return (ka - kb) * dir;
      return String(ka).localeCompare(String(kb)) * dir;
    });
    return xs;
  }, [students, filter, sort]);

  // Profile view if student selected
  if (selectedId) return <StudentProfileSection />;

  const toggleSort = (column: string) => {
    if (sort.column === column) {
      setSort({ column, direction: sort.direction === 'asc' ? 'desc' : 'asc' });
    } else {
      setSort({ column, direction: 'asc' });
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-brand-blue">{t('teacher.students.title')}</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={() => toast.info(t('teacher.students.exportToast'))}
        >
          <Download className="mr-1 h-4 w-4" />
          {t('teacher.students.exportList')}
        </Button>
      </header>

      <Card className="p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-blue/40" />
            <input
              type="text"
              placeholder={t('teacher.students.searchPlaceholder')}
              value={filter.search}
              onChange={(e) => setFilter({ search: e.target.value })}
              className="w-full rounded-md border border-brand-blue/20 bg-white py-1.5 pl-8 pr-2 text-sm focus:border-brand-orange focus:outline-none"
            />
          </div>
          <select
            value={filter.group}
            onChange={(e) => setFilter({ group: e.target.value })}
            className="rounded-md border border-brand-blue/20 bg-white px-2 py-1.5 text-sm"
          >
            <option value="all">{t('teacher.students.allGroups')}</option>
            <option value="Л-21-1">Л-21-1</option>
            <option value="Л-21-2">Л-21-2</option>
          </select>
          <select
            value={filter.performance}
            onChange={(e) =>
              setFilter({ performance: e.target.value as typeof filter.performance })
            }
            className="rounded-md border border-brand-blue/20 bg-white px-2 py-1.5 text-sm"
          >
            <option value="all">{t('teacher.students.allPerformance')}</option>
            <option value="top">{t('teacher.performance.top')}</option>
            <option value="average">{t('teacher.performance.average')}</option>
            <option value="struggling">{t('teacher.performance.struggling')}</option>
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <SortableHead label={t('teacher.students.col.name')} column="lastName" sort={sort} onClick={toggleSort} />
              <SortableHead label={t('teacher.students.col.group')} column="groupId" sort={sort} onClick={toggleSort} />
              <SortableHead label={t('teacher.students.col.bookNo')} column="studentBookNumber" sort={sort} onClick={toggleSort} />
              <SortableHead label={t('teacher.students.col.sessions')} column="sessionsCount" sort={sort} onClick={toggleSort} className="text-right" />
              <SortableHead label={t('teacher.students.col.grade')} column="currentGrade" sort={sort} onClick={toggleSort} className="text-right" />
              <SortableHead label={t('teacher.students.col.bestValuation')} column="bestValuation" sort={sort} onClick={toggleSort} className="text-right" />
              <SortableHead label={t('teacher.students.col.playtime')} column="totalPlaytimeMinutes" sort={sort} onClick={toggleSort} className="text-right" />
              <SortableHead label={t('teacher.students.col.lastActive')} column="lastActiveDate" sort={sort} onClick={toggleSort} />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((s) => {
              const best = s.sessions
                .filter((x) => x.outcome !== 'incomplete')
                .reduce((m, x) => Math.max(m, x.finalValuation), 0);
              return (
                <TableRow
                  key={s.id}
                  onClick={() => selectStudent(s.id)}
                  className={cn('cursor-pointer', PERFORMANCE_COLOR[s.performance])}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <StudentAvatar student={s} size="sm" />
                      <div>
                        <div className="font-medium">
                          {s.lastName} {s.firstName} {s.patronymic[0]}.
                        </div>
                        <Badge variant="outline" className={cn('mt-0.5 text-[10px]', PERFORMANCE_BADGE[s.performance])}>
                          {t(`teacher.performance.${s.performance}`)}
                        </Badge>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{s.groupId}</TableCell>
                  <TableCell className="text-xs">{s.studentBookNumber}</TableCell>
                  <TableCell className="text-right tabular-nums">{s.sessions.length}</TableCell>
                  <TableCell className="text-right">
                    <Badge
                      variant="secondary"
                      className={cn(
                        s.currentGrade >= 4
                          ? 'bg-brand-green/15 text-brand-green'
                          : s.currentGrade === 3
                            ? 'bg-brand-yellow/30 text-brand-blue'
                            : 'bg-brand-red/15 text-brand-red',
                      )}
                    >
                      {s.currentGrade}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {(best / 1_000_000).toFixed(1)} млн
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.totalPlaytimeMinutes} мин
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatGameDateShort(new Date(s.lastActiveDate))}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <div className="text-xs text-brand-blue/60">
        {t('teacher.students.shown', { n: filtered.length, total: students.length })}
      </div>
    </div>
  );
}

interface SortableHeadProps {
  label: string;
  column: string;
  sort: { column: string; direction: 'asc' | 'desc' };
  onClick: (column: string) => void;
  className?: string;
}

function SortableHead({ label, column, sort, onClick, className }: SortableHeadProps) {
  const active = sort.column === column;
  return (
    <TableHead className={cn('cursor-pointer select-none', className)} onClick={() => onClick(column)}>
      <span className="inline-flex items-center gap-1">
        {label}
        {active && <span className="text-brand-orange">{sort.direction === 'asc' ? '↑' : '↓'}</span>}
      </span>
    </TableHead>
  );
}

function readKey(s: MockStudent, col: string): string | number {
  switch (col) {
    case 'sessionsCount':
      return s.sessions.length;
    case 'bestValuation':
      return s.sessions
        .filter((x) => x.outcome !== 'incomplete')
        .reduce((m, x) => Math.max(m, x.finalValuation), 0);
    default: {
      const v = (s as unknown as Record<string, unknown>)[col];
      if (typeof v === 'string' || typeof v === 'number') return v;
      return '';
    }
  }
}
