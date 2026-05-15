import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, X } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/ui/components/card';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { formatMoney } from '@/lib/format';

interface MockScenario {
  id: string;
  name: string;
  description: string;
  months: number;
  startingCash: number;
  cities: string[];
  events: string[];
  builtin: boolean;
}

const BUILTIN: MockScenario[] = [
  {
    id: 'base',
    name: 'Базовый сценарий (по умолчанию)',
    description: 'Первый месяц для новых студентов: спокойная экономика, базовые контракты.',
    months: 12,
    startingCash: 5_000_000,
    cities: ['moscow', 'spb', 'kazan'],
    events: ['truck_breakdown', 'm7_accident'],
    builtin: true,
  },
  {
    id: 'crisis_2024',
    name: 'Кризис 2024: санкции и шторм',
    description: 'Высокая частота политических и природных событий, узкие маршруты.',
    months: 12,
    startingCash: 5_000_000,
    cities: ['moscow', 'spb', 'kaliningrad', 'vladivostok'],
    events: ['sanctions_electronics', 'storm_baltic', 'devaluation', 'customs_kaliningrad'],
    builtin: true,
  },
  {
    id: 'season_peak',
    name: 'Сезонный пик: Новый год',
    description: 'Резкий рост спроса на C-категорию, важен страховой запас и EOQ.',
    months: 6,
    startingCash: 8_000_000,
    cities: ['moscow', 'spb', 'kazan', 'rostov'],
    events: ['warehouse_fire_nearby', 'm7_accident', 'truck_breakdown'],
    builtin: true,
  },
  {
    id: 'siberia',
    name: 'Расширение в Сибирь',
    description: 'Старт с расширения хаба, события зимы, длинные маршруты.',
    months: 12,
    startingCash: 6_000_000,
    cities: ['moscow', 'yekaterinburg', 'novosibirsk'],
    events: ['winter_siberia', 'truck_breakdown'],
    builtin: true,
  },
];

export function ScenariosSection() {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<MockScenario | null>(null);
  const [creating, setCreating] = useState(false);

  const open = (scenario: MockScenario | null) => {
    if (scenario) setEditing(scenario);
    else setCreating(true);
  };
  const close = () => {
    setEditing(null);
    setCreating(false);
  };

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-brand-blue">
          {t('teacher.scenarios.title')}
        </h1>
        <Button onClick={() => open(null)}>
          <Plus className="mr-1 h-4 w-4" />
          {t('teacher.scenarios.create')}
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {BUILTIN.map((sc) => (
          <Card key={sc.id} className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold text-brand-blue">{sc.name}</div>
                <Badge variant="secondary" className="mt-1 text-[10px]">
                  Встроенный
                </Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={() => open(sc)}>
                <Pencil className="h-4 w-4" />
              </Button>
            </div>
            <p className="mt-2 text-sm text-brand-blue/70">{sc.description}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              <Badge variant="outline">{sc.months} мес.</Badge>
              <Badge variant="outline">{formatMoney(sc.startingCash)}</Badge>
              <Badge variant="outline">{sc.cities.length} городов</Badge>
              <Badge variant="outline">{sc.events.length} событий</Badge>
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={!!editing || creating} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{creating ? 'Новый сценарий' : editing?.name ?? ''}</span>
              <Button variant="ghost" size="icon" onClick={close}>
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-4 overflow-y-auto text-sm">
            <Field label="Название">
              <input
                type="text"
                defaultValue={editing?.name ?? ''}
                placeholder="Мой сценарий"
                className="w-full rounded-md border border-brand-blue/20 bg-white px-2 py-1.5"
              />
            </Field>
            <Field label="Описание">
              <textarea
                rows={2}
                defaultValue={editing?.description ?? ''}
                className="w-full rounded-md border border-brand-blue/20 bg-white px-2 py-1.5"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Длительность (мес)">
                <input
                  type="range"
                  min={3}
                  max={24}
                  defaultValue={editing?.months ?? 12}
                  className="w-full"
                />
              </Field>
              <Field label="Стартовый капитал">
                <input
                  type="range"
                  min={1_000_000}
                  max={50_000_000}
                  step={500_000}
                  defaultValue={editing?.startingCash ?? 5_000_000}
                  className="w-full"
                />
              </Field>
            </div>
            <Field label="Доступные города">
              <div className="flex flex-wrap gap-2">
                {['moscow', 'spb', 'kazan', 'rostov', 'yekaterinburg', 'novosibirsk', 'kaliningrad', 'vladivostok'].map((c) => (
                  <label key={c} className="flex items-center gap-1 rounded-md border border-brand-blue/20 px-2 py-1 text-xs">
                    <input
                      type="checkbox"
                      defaultChecked={editing?.cities.includes(c) ?? true}
                    />
                    {c}
                  </label>
                ))}
              </div>
            </Field>
            <Field label="Частота событий">
              <input type="range" min={0} max={2} step={1} defaultValue={1} className="w-full" />
              <div className="mt-1 flex justify-between text-[10px] text-brand-blue/60">
                <span>Редко</span>
                <span>Средне</span>
                <span>Часто</span>
              </div>
            </Field>
            <Field label="Веса оценивания (сумма = 100%)">
              <div className="space-y-1">
                {[
                  { name: 'Финансовый результат', def: 40 },
                  { name: 'Управление рисками', def: 25 },
                  { name: 'Использование инструментов', def: 20 },
                  { name: 'Скорость решений', def: 15 },
                ].map((w) => (
                  <div key={w.name} className="flex items-center gap-2 text-xs">
                    <span className="w-44">{w.name}</span>
                    <input type="range" min={0} max={100} defaultValue={w.def} className="flex-1" />
                    <span className="w-10 tabular-nums">{w.def}%</span>
                  </div>
                ))}
              </div>
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                toast.success('Сценарий сохранён (демо-режим)');
                close();
              }}
            >
              Сохранить
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                toast.success('Опубликовано для группы (демо-режим)');
                close();
              }}
            >
              Опубликовать для группы
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wider text-brand-blue/60">
        {label}
      </span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
