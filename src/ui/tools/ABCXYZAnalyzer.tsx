import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { Card } from '@/ui/components/card';
import { useGameStore } from '@/store/gameStore';
import { performABCXYZ } from '@/core/economy/abcxyz';
import { formatMoney, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';

const CELL_LABEL: Record<string, string> = {
  AX: 'Основа',
  AY: 'Прогноз',
  AZ: 'Сложные',
  BX: 'Стабильные',
  BY: 'Средние',
  BZ: 'Колеблются',
  CX: 'Дешёвые',
  CY: 'Эпизодические',
  CZ: 'Кандидаты ✂',
};

const CELL_COLOR: Record<string, string> = {
  AX: 'bg-brand-green/15 border-brand-green/40',
  AY: 'bg-brand-green/10 border-brand-green/30',
  AZ: 'bg-brand-orange/10 border-brand-orange/30',
  BX: 'bg-brand-blue/10 border-brand-blue/30',
  BY: 'bg-brand-blue/5 border-brand-blue/20',
  BZ: 'bg-brand-orange/10 border-brand-orange/30',
  CX: 'bg-brand-cream/60 border-brand-blue/20',
  CY: 'bg-brand-cream/60 border-brand-blue/20',
  CZ: 'bg-brand-red/10 border-brand-red/30',
};

export function ABCXYZAnalyzer() {
  const { t } = useTranslation();
  const state = useGameStore((s) => s);
  const injectDemo = useGameStore((s) => s.injectDemoSales);
  const markToolUsed = useGameStore((s) => s.markToolUsed);
  const [runs, setRuns] = useState(0);

  const result = useMemo(() => performABCXYZ(state), [state.salesHistory, runs]);
  const enoughData = result.dataPoints >= 10;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => { setRuns((r) => r + 1); markToolUsed('abcxyz'); }}>
          {t('tools.abcxyzUi.run')}
        </Button>
        {!enoughData && (
          <Button size="sm" variant="outline" onClick={injectDemo}>
            {t('tools.abcxyzUi.demoBtn')}
          </Button>
        )}
        <Badge variant="secondary">
          {t('tools.abcxyzUi.dataPoints', { n: result.dataPoints })}
        </Badge>
      </div>

      {!enoughData && (
        <p className="rounded-md border border-brand-orange/30 bg-brand-orange/5 p-3 text-sm text-brand-blue/80">
          {t('tools.abcxyzUi.fewData')}
        </p>
      )}

      {enoughData && (
        <>
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
              {t('tools.abcxyzUi.matrixTitle')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['A', 'B', 'C'] as const).flatMap((a) =>
                (['X', 'Y', 'Z'] as const).map((x) => {
                  const key = a + x;
                  const items = result.matrix[key] ?? [];
                  return (
                    <Card
                      key={key}
                      className={cn('p-2', CELL_COLOR[key])}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-brand-blue">
                        <span>{key}</span>
                        <span className="text-brand-blue/60">{CELL_LABEL[key]}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {items.length === 0 ? (
                          <span className="text-xs text-brand-blue/40">—</span>
                        ) : (
                          items.map((p) => (
                            <span
                              key={p.id}
                              title={p.name}
                              className="text-lg leading-none"
                            >
                              {p.emoji}
                            </span>
                          ))
                        )}
                      </div>
                    </Card>
                  );
                }),
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
              {t('tools.abcxyzUi.tableTitle')}
            </div>
            <div className="max-h-64 overflow-y-auto rounded-md border border-brand-blue/10">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-brand-cream/80 uppercase tracking-wider text-brand-blue/70">
                  <tr>
                    <th className="px-2 py-1 text-left">Продукт</th>
                    <th className="px-2 py-1 text-center">ABC</th>
                    <th className="px-2 py-1 text-center">XYZ</th>
                    <th className="px-2 py-1 text-right">Выручка</th>
                    <th className="px-2 py-1 text-right">Доля</th>
                    <th className="px-2 py-1 text-right">CV</th>
                  </tr>
                </thead>
                <tbody>
                  {result.productAnalysis.map((row) => (
                    <tr key={row.product.id} className="border-t border-brand-blue/5">
                      <td className="px-2 py-1">
                        {row.product.emoji} {row.product.name}
                      </td>
                      <td className="px-2 py-1 text-center font-bold">{row.abc}</td>
                      <td className="px-2 py-1 text-center font-bold">{row.xyz}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{formatMoney(row.revenue)}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{formatPercent(row.revenueShare)}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{row.cv.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-md border border-brand-blue/10 bg-brand-cream/40 p-3 text-xs text-brand-blue">
            <div className="mb-1 font-semibold uppercase tracking-wider text-brand-blue/60">
              {t('tools.abcxyzUi.rec')}
            </div>
            <ul className="space-y-1">
              <li>📌 {t('tools.abcxyzUi.recAX', { n: (result.matrix.AX ?? []).length })}</li>
              <li>📈 {t('tools.abcxyzUi.recAY', { n: (result.matrix.AY ?? []).length })}</li>
              <li>✂️ {t('tools.abcxyzUi.recCZ', { n: (result.matrix.CZ ?? []).length })}</li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
