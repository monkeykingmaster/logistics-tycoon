import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Card } from '@/ui/components/card';
import { Button } from '@/ui/components/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/ui/components/alert-dialog';
import { useTeacherStore } from '@/store/teacherStore';
import { Separator } from '@/ui/components/separator';

const DEFAULT_WEIGHTS = { financial: 40, risk: 25, tools: 20, speed: 15 };
const DEFAULT_RANGES = { five: 80, four: 50, three: 25 };

export function GradingSection() {
  const { t } = useTranslation();
  const students = useTeacherStore((s) => s.students);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [ranges, setRanges] = useState(DEFAULT_RANGES);
  const [confirmApplyOpen, setConfirmApplyOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const updateWeight = (k: keyof typeof weights, value: number) => {
    // Normalize so total stays 100
    const others = (Object.keys(weights) as Array<keyof typeof weights>).filter((x) => x !== k);
    const otherSum = others.reduce((sum, ok) => sum + weights[ok], 0);
    const otherTarget = Math.max(0, 100 - value);
    const next = { ...weights, [k]: value };
    if (otherSum > 0) {
      for (const ok of others) {
        next[ok] = Math.max(0, Math.round((weights[ok] / otherSum) * otherTarget));
      }
    }
    setWeights(next);
  };

  const avgGrade =
    students.length === 0
      ? 0
      : students.reduce((sum, s) => sum + s.currentGrade, 0) / students.length;

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-brand-blue">{t('teacher.grading.title')}</h1>
      </header>

      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-brand-blue">
          {t('teacher.grading.rangesHeader')}
        </div>
        <div className="space-y-3">
          <RangeRow
            label="5 (отлично)"
            value={ranges.five}
            min={50}
            max={120}
            color="bg-brand-green"
            onChange={(v) => setRanges({ ...ranges, five: v })}
            suffix="млн ₽ и выше"
          />
          <RangeRow
            label="4 (хорошо)"
            value={ranges.four}
            min={20}
            max={ranges.five - 1}
            color="bg-brand-green/70"
            onChange={(v) => setRanges({ ...ranges, four: v })}
            suffix={`млн ₽ — ${ranges.five} млн`}
          />
          <RangeRow
            label="3 (удовл.)"
            value={ranges.three}
            min={0}
            max={ranges.four - 1}
            color="bg-brand-yellow"
            onChange={(v) => setRanges({ ...ranges, three: v })}
            suffix={`млн ₽ — ${ranges.four} млн`}
          />
          <div className="text-sm text-brand-blue/70">
            2 (неудовл.): &lt; {ranges.three} млн ₽
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-brand-blue">
          {t('teacher.grading.weightsHeader')}
        </div>
        <WeightRow label="Финансовый результат" value={weights.financial} onChange={(v) => updateWeight('financial', v)} />
        <WeightRow label="Управление рисками" value={weights.risk} onChange={(v) => updateWeight('risk', v)} />
        <WeightRow label="Использование академических инструментов" value={weights.tools} onChange={(v) => updateWeight('tools', v)} />
        <WeightRow label="Скорость принятия решений" value={weights.speed} onChange={(v) => updateWeight('speed', v)} />
        <Separator className="my-3" />
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-brand-blue">Сумма</span>
          <span className="tabular-nums font-bold text-brand-blue">
            {weights.financial + weights.risk + weights.tools + weights.speed}%
          </span>
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-sm text-brand-blue">
          С текущими настройками средняя оценка класса:{' '}
          <span className="text-xl font-bold text-brand-orange">{avgGrade.toFixed(1)}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            onClick={async () => {
              setBusy(true);
              await new Promise((r) => setTimeout(r, 1200));
              setBusy(false);
              toast.success('Оценки группы пересчитаны (демо-режим)');
            }}
            disabled={busy}
          >
            {busy ? 'Пересчёт…' : t('teacher.grading.recalc')}
          </Button>
          <Button variant="secondary" onClick={() => setConfirmApplyOpen(true)}>
            {t('teacher.grading.applyToCourse')}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setWeights(DEFAULT_WEIGHTS);
              setRanges(DEFAULT_RANGES);
              toast.info('Сброшено к рекомендуемым');
            }}
          >
            {t('teacher.grading.reset')}
          </Button>
        </div>
      </Card>

      <AlertDialog open={confirmApplyOpen} onOpenChange={setConfirmApplyOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Применить ко всему курсу?</AlertDialogTitle>
            <AlertDialogDescription>
              Все студенты курса получат новые оценки и веса. Это действие можно отменить через панель «Журнал».
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmApplyOpen(false);
                toast.success('Применено ко всему курсу (демо-режим)');
              }}
            >
              Применить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function WeightRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="mt-2 flex items-center gap-3 text-sm">
      <span className="w-64 text-brand-blue/80">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1"
      />
      <span className="w-12 tabular-nums font-semibold text-brand-blue">{value}%</span>
    </div>
  );
}

function RangeRow({
  label,
  value,
  min,
  max,
  color,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  color: string;
  onChange: (v: number) => void;
  suffix: string;
}) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className={`h-3 w-3 flex-shrink-0 rounded-full ${color}`} />
      <span className="w-36 text-brand-blue/80">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1"
      />
      <span className="w-44 text-right tabular-nums text-brand-blue/70">
        {value} {suffix}
      </span>
    </div>
  );
}
