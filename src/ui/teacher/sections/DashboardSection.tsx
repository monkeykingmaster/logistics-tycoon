import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Target, Activity, CheckCircle, AlertTriangle, Clock } from 'lucide-react';
import { Card } from '@/ui/components/card';
import { Badge } from '@/ui/components/badge';
import { Separator } from '@/ui/components/separator';
import { MetricCard } from '@/ui/teacher/components/MetricCard';
import { StudentAvatar } from '@/ui/teacher/components/StudentAvatar';
import {
  ActivityLineChart,
  GradeDistributionBarChart,
} from '@/ui/teacher/components/charts';
import { useTeacherStore } from '@/store/teacherStore';
import { buildDailyActivity } from '@/data/mockStudents';
import { formatGameDateShort } from '@/lib/format';

export function DashboardSection() {
  const { t } = useTranslation();
  const students = useTeacherStore((s) => s.students);
  const selectStudent = useTeacherStore((s) => s.selectStudent);

  const activity = useMemo(() => buildDailyActivity(students), [students]);

  const avgGrade = useMemo(() => {
    if (students.length === 0) return 0;
    return students.reduce((sum, s) => sum + s.currentGrade, 0) / students.length;
  }, [students]);

  const activeSessionsWeek = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    return students.reduce((sum, st) => {
      return (
        sum +
        st.sessions.filter((sess) => new Date(sess.date).getTime() >= cutoff.getTime()).length
      );
    }, 0);
  }, [students]);

  const finishedCount = useMemo(
    () => students.filter((s) => s.sessions.some((sess) => sess.outcome === 'victory')).length,
    [students],
  );

  const top5 = useMemo(() => {
    const withAvgValuation = students.map((s) => {
      const v = s.sessions
        .filter((x) => x.outcome !== 'incomplete')
        .reduce((sum, x) => sum + x.finalValuation, 0);
      const c = s.sessions.filter((x) => x.outcome !== 'incomplete').length || 1;
      return { student: s, avg: v / c };
    });
    return withAvgValuation.sort((a, b) => b.avg - a.avg).slice(0, 5);
  }, [students]);

  const needsAttention = useMemo(() => {
    return students
      .filter((s) => s.performance === 'struggling')
      .slice(0, 4)
      .map((s) => {
        const bankruptcies = s.sessions.filter((x) => x.outcome === 'bankruptcy').length;
        const reason =
          bankruptcies >= 2
            ? `${bankruptcies} поражения подряд`
            : `Низкая успеваемость: ${s.currentGrade}`;
        return { student: s, reason };
      });
  }, [students]);

  const recentActivity = useMemo(() => {
    const flat = students.flatMap((s) =>
      s.sessions.map((sess) => ({ student: s, sess })),
    );
    return flat
      .sort((a, b) => new Date(b.sess.date).getTime() - new Date(a.sess.date).getTime())
      .slice(0, 6);
  }, [students]);

  const gradeBuckets = useMemo(() => {
    const counts = new Map<number, number>([
      [5, 0], [4, 0], [3, 0], [2, 0],
    ]);
    for (const s of students) counts.set(s.currentGrade, (counts.get(s.currentGrade) ?? 0) + 1);
    return [5, 4, 3, 2].map((g) => ({ grade: g, count: counts.get(g) ?? 0 }));
  }, [students]);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-blue">
            {t('teacher.dashboard.title')}
          </h1>
          <div className="mt-1 text-sm text-brand-blue/60">
            {t('teacher.dashboard.semester')}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          icon={<Users className="h-7 w-7 text-brand-blue" />}
          label={t('teacher.dashboard.totalStudents')}
          value={students.length}
          hint={t('teacher.dashboard.twoGroups')}
        />
        <MetricCard
          icon={<Target className="h-7 w-7 text-brand-orange" />}
          label={t('teacher.dashboard.avgGrade')}
          value={avgGrade.toFixed(1)}
          hint={t('teacher.dashboard.outOf5')}
        />
        <MetricCard
          icon={<Activity className="h-7 w-7 text-brand-green" />}
          label={t('teacher.dashboard.activeSessionsWeek')}
          value={activeSessionsWeek}
        />
        <MetricCard
          icon={<CheckCircle className="h-7 w-7 text-brand-blue" />}
          label={t('teacher.dashboard.completed')}
          value={`${Math.round((finishedCount / Math.max(1, students.length)) * 100)}%`}
          hint={`${finishedCount} из ${students.length}`}
        />
      </div>

      <Card className="p-4">
        <div className="mb-3 text-sm font-semibold text-brand-blue">
          {t('teacher.dashboard.activityChart')}
        </div>
        <ActivityLineChart data={activity} />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-blue">
            🏆 {t('teacher.dashboard.topStudents')}
          </div>
          <div className="space-y-2">
            {top5.map(({ student: st, avg }) => (
              <button
                key={st.id}
                type="button"
                onClick={() => selectStudent(st.id)}
                className="flex w-full items-center gap-3 rounded-md p-2 text-left transition hover:bg-brand-cream/60"
              >
                <StudentAvatar student={st} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-brand-blue">
                    {st.lastName} {st.firstName}
                  </div>
                  <div className="text-[11px] text-brand-blue/60">{st.groupId}</div>
                </div>
                <Badge variant="secondary" className="bg-brand-green/15 text-brand-green">
                  {(avg / 1_000_000).toFixed(1)} млн ₽
                </Badge>
              </button>
            ))}
          </div>
          <Separator className="my-3" />
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-blue/60">
            {t('teacher.dashboard.gradeDistribution')}
          </div>
          <GradeDistributionBarChart data={gradeBuckets} />
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-blue">
            <AlertTriangle className="h-4 w-4 text-brand-red" />
            {t('teacher.dashboard.needsAttention')}
          </div>
          <div className="space-y-2">
            {needsAttention.length === 0 ? (
              <p className="text-xs text-brand-blue/60">{t('teacher.dashboard.noNeedsAttention')}</p>
            ) : (
              needsAttention.map(({ student: st, reason }) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => selectStudent(st.id)}
                  className="flex w-full items-center gap-3 rounded-md p-2 text-left transition hover:bg-brand-red/5"
                >
                  <StudentAvatar student={st} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-brand-blue">
                      {st.lastName} {st.firstName}
                    </div>
                    <div className="text-[11px] text-brand-red/80">{reason}</div>
                  </div>
                </button>
              ))
            )}
          </div>
          <Separator className="my-3" />
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-blue/60">
            <Clock className="h-3.5 w-3.5" />
            {t('teacher.dashboard.recentActivity')}
          </div>
          <div className="space-y-1">
            {recentActivity.map(({ student: st, sess }) => (
              <div
                key={sess.id}
                className="flex items-center justify-between rounded-md px-2 py-1 text-xs text-brand-blue/80"
              >
                <span className="truncate">
                  {st.lastName} {st.firstName[0]}. — {sess.scenarioName}
                </span>
                <span className="ml-2 flex-shrink-0 tabular-nums text-brand-blue/60">
                  {formatGameDateShort(new Date(sess.date))}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
