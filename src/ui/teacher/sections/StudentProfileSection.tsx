import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/ui/components/card';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { Separator } from '@/ui/components/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/table';
import { StudentAvatar } from '@/ui/teacher/components/StudentAvatar';
import {
  SkillsRadarChart,
  ValuationLineChart,
  MistakesPieChart,
} from '@/ui/teacher/components/charts';
import { useTeacherStore } from '@/store/teacherStore';
import { formatMoney, formatGameDateShort } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { MockError, MockStudent } from '@/data/mockStudents';

const ERROR_LABEL: Record<MockError['type'], string> = {
  no_eoq: 'Без расчёта EOQ',
  no_safety_stock: 'Нет страхового запаса',
  wrong_supplier: 'Неудачный выбор поставщика',
  overflow: 'Переполнение склада',
  late_response: 'Поздняя реакция',
  wrong_route_mode: 'Неоптимальный режим транспорта',
  overordering: 'Сверх-заказ',
  understocking: 'Недо-заказ',
};

const GRADE_COLOR: Record<number, string> = {
  5: 'bg-brand-green text-white',
  4: 'bg-brand-green/70 text-white',
  3: 'bg-brand-yellow text-brand-blue',
  2: 'bg-brand-red text-white',
};

export function StudentProfileSection() {
  const { t } = useTranslation();
  const students = useTeacherStore((s) => s.students);
  const selectedId = useTeacherStore((s) => s.selectedStudentId);
  const selectStudent = useTeacherStore((s) => s.selectStudent);

  const student = useMemo(() => students.find((s) => s.id === selectedId), [students, selectedId]);

  const sessionMetrics = useMemo(() => computeSessionMetrics(student), [student]);
  const skills = useMemo(() => computeSkills(student), [student]);
  const valuationSeries = useMemo(() => {
    if (!student) return [];
    return student.sessions
      .filter((s) => s.outcome !== 'incomplete')
      .map((s, i) => ({ index: i, valuation: s.finalValuation, scenario: s.scenarioName }));
  }, [student]);
  const errorAggregates = useMemo(() => aggregateErrors(student), [student]);

  if (!student) {
    return (
      <div className="rounded-md border border-brand-blue/20 bg-white p-6 text-sm text-brand-blue/70">
        {t('teacher.profile.pickStudent')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => selectStudent(null)}>
        <ArrowLeft className="mr-1 h-4 w-4" />
        {t('teacher.profile.backToList')}
      </Button>

      <Card className="p-5">
        <div className="flex items-center gap-4">
          <StudentAvatar student={student} size="lg" />
          <div className="flex-1">
            <h1 className="text-xl font-bold text-brand-blue">
              {student.lastName} {student.firstName} {student.patronymic}
            </h1>
            <div className="mt-1 text-sm text-brand-blue/60">
              {student.groupId} · {student.studentBookNumber} · {student.email}
            </div>
          </div>
          <div
            className={cn(
              'flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold shadow-md',
              GRADE_COLOR[student.currentGrade] ?? GRADE_COLOR[2],
            )}
          >
            {student.currentGrade}
          </div>
        </div>
        <Separator className="my-4" />
        <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <ProfileStat
            title={t('teacher.profile.sessions')}
            value={`${student.sessions.length}`}
            sub={`${sessionMetrics.victories} побед · ${sessionMetrics.bankruptcies} поражений`}
          />
          <ProfileStat
            title={t('teacher.profile.reactionTime')}
            value={`${sessionMetrics.avgReaction}с`}
            sub={`лучшее: ${sessionMetrics.bestReaction}с · худшее: ${sessionMetrics.worstReaction}с`}
          />
          <ProfileStat
            title={t('teacher.profile.formulaUsage')}
            value={`EOQ ×${sessionMetrics.eoqTotal}`}
            sub={`ABC/XYZ ×${sessionMetrics.abcxyzTotal} · SS ×${sessionMetrics.ssTotal}`}
          />
        </div>
      </Card>

      <Tabs defaultValue="progress" className="w-full">
        <TabsList>
          <TabsTrigger value="progress" className="text-xs">📈 {t('teacher.profile.tabs.progress')}</TabsTrigger>
          <TabsTrigger value="sessions" className="text-xs">🎮 {t('teacher.profile.tabs.sessions')}</TabsTrigger>
          <TabsTrigger value="errors" className="text-xs">❌ {t('teacher.profile.tabs.errors')}</TabsTrigger>
          <TabsTrigger value="grade" className="text-xs">🎯 {t('teacher.profile.tabs.grade')}</TabsTrigger>
        </TabsList>

        <TabsContent value="progress" className="mt-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-4">
              <div className="mb-2 text-sm font-semibold text-brand-blue">
                {t('teacher.profile.valuationBySession')}
              </div>
              {valuationSeries.length === 0 ? (
                <p className="text-xs text-brand-blue/60">{t('teacher.profile.noCompletedSessions')}</p>
              ) : (
                <ValuationLineChart data={valuationSeries} />
              )}
            </Card>
            <Card className="p-4">
              <div className="mb-2 text-sm font-semibold text-brand-blue">
                {t('teacher.profile.skillsRadar')}
              </div>
              <SkillsRadarChart data={skills} />
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sessions" className="mt-4">
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('teacher.profile.sessionsTbl.date')}</TableHead>
                  <TableHead>{t('teacher.profile.sessionsTbl.scenario')}</TableHead>
                  <TableHead>{t('teacher.profile.sessionsTbl.outcome')}</TableHead>
                  <TableHead className="text-right">{t('teacher.profile.sessionsTbl.months')}</TableHead>
                  <TableHead className="text-right">{t('teacher.profile.sessionsTbl.valuation')}</TableHead>
                  <TableHead className="text-right">{t('teacher.profile.sessionsTbl.mistakes')}</TableHead>
                  <TableHead className="text-right">{t('teacher.profile.sessionsTbl.duration')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {student.sessions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-xs">{formatGameDateShort(new Date(s.date))}</TableCell>
                    <TableCell className="text-xs">{s.scenarioName}</TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn(
                          s.outcome === 'victory'
                            ? 'bg-brand-green/15 text-brand-green'
                            : s.outcome === 'bankruptcy'
                              ? 'bg-brand-red/15 text-brand-red'
                              : 'bg-brand-blue/15 text-brand-blue',
                        )}
                      >
                        {t(`teacher.profile.outcome.${s.outcome}`)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{s.monthsPlayed}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(s.finalValuation)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{s.mistakesCount}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.durationMinutes} мин</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="errors" className="mt-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="p-4 lg:col-span-2">
              <div className="mb-2 text-sm font-semibold text-brand-blue">
                {t('teacher.profile.errorAggregates')}
              </div>
              <ErrorAggregateList aggregates={errorAggregates} />
            </Card>
            <Card className="p-4">
              <div className="mb-2 text-sm font-semibold text-brand-blue">
                {t('teacher.profile.errorPie')}
              </div>
              <MistakesPieChart
                data={errorAggregates.map((e) => ({ type: ERROR_LABEL[e.type], count: e.count }))}
              />
            </Card>
          </div>
          <Card className="mt-4 p-4">
            <div className="mb-2 text-sm font-semibold text-brand-blue">
              {t('teacher.profile.recommendations')}
            </div>
            <ul className="space-y-1 text-sm text-brand-blue/80">
              {buildRecommendations(student).map((r, i) => (
                <li key={i}>📌 {r}</li>
              ))}
            </ul>
          </Card>
        </TabsContent>

        <TabsContent value="grade" className="mt-4">
          <Card className="p-6">
            <div className="flex items-center gap-6">
              <div
                className={cn(
                  'flex h-32 w-32 items-center justify-center rounded-full text-6xl font-bold shadow-md',
                  GRADE_COLOR[student.currentGrade] ?? GRADE_COLOR[2],
                )}
              >
                {student.currentGrade}
              </div>
              <div className="flex-1 space-y-2 text-sm">
                <GradeBreakdownRow label={t('teacher.profile.gradeDecomp.financial')} value={4.2} />
                <GradeBreakdownRow label={t('teacher.profile.gradeDecomp.risk')} value={3.8} />
                <GradeBreakdownRow label={t('teacher.profile.gradeDecomp.tools')} value={4.5} />
                <GradeBreakdownRow label={t('teacher.profile.gradeDecomp.speed')} value={3.5} />
              </div>
            </div>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => toast.info(t('teacher.profile.adjustGradeToast'))}
            >
              {t('teacher.profile.adjustGrade')}
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ProfileStat({ title, value, sub }: { title: string; value: string; sub: string }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
        {title}
      </div>
      <div className="mt-1 text-lg font-bold text-brand-blue">{value}</div>
      <div className="text-xs text-brand-blue/60">{sub}</div>
    </div>
  );
}

function GradeBreakdownRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-brand-blue/80">{label}</span>
      <span className="tabular-nums font-semibold text-brand-blue">{value.toFixed(1)}</span>
    </div>
  );
}

interface ErrorAggregate {
  type: MockError['type'];
  count: number;
  totalImpact: number;
  examples: MockError[];
}

function aggregateErrors(student: MockStudent | undefined): ErrorAggregate[] {
  if (!student) return [];
  const map = new Map<MockError['type'], ErrorAggregate>();
  for (const sess of student.sessions) {
    for (const err of sess.errorLog) {
      const e = map.get(err.type) ?? {
        type: err.type,
        count: 0,
        totalImpact: 0,
        examples: [],
      };
      e.count += 1;
      e.totalImpact += err.severityImpact;
      if (e.examples.length < 3) e.examples.push(err);
      map.set(err.type, e);
    }
  }
  return [...map.values()].sort((a, b) => b.totalImpact - a.totalImpact);
}

function ErrorAggregateList({ aggregates }: { aggregates: ErrorAggregate[] }) {
  const [openIds, setOpenIds] = useState<Set<MockError['type']>>(new Set());
  if (aggregates.length === 0) {
    return <p className="text-xs text-brand-blue/60">Ошибок не зафиксировано</p>;
  }
  return (
    <div className="space-y-2">
      {aggregates.map((e) => {
        const isOpen = openIds.has(e.type);
        return (
          <div key={e.type} className="rounded-md border border-brand-blue/10">
            <button
              type="button"
              onClick={() => {
                setOpenIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(e.type)) next.delete(e.type);
                  else next.add(e.type);
                  return next;
                });
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-left transition hover:bg-brand-cream/40"
            >
              <div>
                <div className="text-sm font-semibold text-brand-blue">
                  {ERROR_LABEL[e.type]}
                </div>
                <div className="text-xs text-brand-blue/60">
                  Допущено {e.count} раз · потери {formatMoney(e.totalImpact)}
                </div>
              </div>
              <span className="text-brand-blue/40">{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen && (
              <ul className="space-y-1 border-t border-brand-blue/5 px-3 py-2 text-xs text-brand-blue/80">
                {e.examples.map((ex, i) => (
                  <li key={i}>
                    {ex.description} <span className="text-brand-red">(−{formatMoney(ex.severityImpact)})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

function computeSessionMetrics(s: MockStudent | undefined) {
  if (!s) {
    return {
      victories: 0,
      bankruptcies: 0,
      avgReaction: 0,
      bestReaction: 0,
      worstReaction: 0,
      eoqTotal: 0,
      abcxyzTotal: 0,
      ssTotal: 0,
    };
  }
  const victories = s.sessions.filter((x) => x.outcome === 'victory').length;
  const bankruptcies = s.sessions.filter((x) => x.outcome === 'bankruptcy').length;
  const reactions = s.sessions.map((x) => x.avgReactionTimeSec);
  const avgReaction = reactions.length
    ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length)
    : 0;
  return {
    victories,
    bankruptcies,
    avgReaction,
    bestReaction: reactions.length ? Math.min(...reactions) : 0,
    worstReaction: reactions.length ? Math.max(...reactions) : 0,
    eoqTotal: s.sessions.reduce((sum, x) => sum + x.formulasUsed.eoq, 0),
    abcxyzTotal: s.sessions.reduce((sum, x) => sum + x.formulasUsed.abcxyz, 0),
    ssTotal: s.sessions.reduce((sum, x) => sum + x.formulasUsed.safetyStock, 0),
  };
}

function computeSkills(s: MockStudent | undefined) {
  if (!s) return [];
  const m = computeSessionMetrics(s);
  // Normalise each axis to 0..100 based on perf bucket reference values
  const reactionScore = Math.max(0, Math.min(100, Math.round(100 - (m.avgReaction - 30) / 2.7)));
  const formulaScore = Math.max(0, Math.min(100, m.eoqTotal * 6 + m.abcxyzTotal * 4 + m.ssTotal * 4));
  const finalAvg =
    s.sessions
      .filter((x) => x.outcome !== 'incomplete')
      .reduce((a, b) => a + b.finalValuation, 0) /
    Math.max(1, s.sessions.filter((x) => x.outcome !== 'incomplete').length);
  const financeScore = Math.max(0, Math.min(100, Math.round((finalAvg / 90_000_000) * 100)));
  const totalEvents = s.sessions.reduce((a, b) => a + b.eventsTotal, 0) || 1;
  const handled = s.sessions.reduce((a, b) => a + b.eventsHandledWell, 0);
  const riskScore = Math.round((handled / totalEvents) * 100);
  const procurementScore = Math.max(
    0,
    100 -
      s.sessions.reduce(
        (acc, sess) =>
          acc +
          sess.errorLog.filter(
            (e) =>
              e.type === 'wrong_supplier' ||
              e.type === 'overordering' ||
              e.type === 'understocking',
          ).length *
            10,
        0,
      ),
  );
  return [
    { skill: 'Закупки', value: procurementScore },
    { skill: 'Склад', value: Math.max(0, 100 - m.bankruptcies * 20) },
    { skill: 'Маршруты', value: Math.max(0, 100 - s.sessions.reduce((a, b) => a + b.errorLog.filter(e => e.type === 'wrong_route_mode').length, 0) * 15) },
    { skill: 'Риск-менеджмент', value: riskScore },
    { skill: 'Скорость', value: reactionScore },
    { skill: 'Инструменты', value: formulaScore },
    { skill: 'Финансы', value: financeScore },
  ];
}

function buildRecommendations(s: MockStudent): string[] {
  const out: string[] = [];
  const m = computeSessionMetrics(s);
  if (m.eoqTotal < 3) out.push('Студенту стоит больше использовать EOQ-калькулятор перед заказами.');
  if (m.avgReaction > 150) out.push('Скорость реакции на события ниже средней по группе — потренироваться на быстрых сценариях.');
  const noSafety = s.sessions.reduce(
    (a, b) => a + b.errorLog.filter((e) => e.type === 'no_safety_stock').length,
    0,
  );
  if (noSafety >= 2) out.push('Часто игнорирует страховой запас — повторить тему Z·σ·√L.');
  if (s.performance === 'top') out.push('Высокий уровень. Дать студенту роль mentor в групповой работе.');
  if (out.length === 0) out.push('Стабильная динамика, особых проблемных зон нет.');
  return out;
}
