import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Card } from '@/ui/components/card';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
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
import { Separator } from '@/ui/components/separator';
import { useTeacherStore } from '@/store/teacherStore';

export function SettingsSection() {
  const { t } = useTranslation();
  const students = useTeacherStore((s) => s.students);
  const regenerate = useTeacherStore((s) => s.regenerateMockData);
  const reset = useTeacherStore((s) => s.resetToDefault);
  const importCSV = useTeacherStore((s) => s.importStudentsFromCSV);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [csvText, setCsvText] = useState('');

  const group1 = students.filter((s) => s.groupId === 'Л-21-1');
  const group2 = students.filter((s) => s.groupId === 'Л-21-2');

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-brand-blue">{t('teacher.settings.title')}</h1>
      </header>

      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-brand-blue">
          {t('teacher.settings.profile')}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ReadOnlyField label="Имя" value="Кудряшов Алексей Викторович" />
          <ReadOnlyField label="Кафедра" value="Логистика и УЦП" />
          <ReadOnlyField label="Email" value="kudriashov.av@university.edu" />
        </div>
      </Card>

      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-brand-blue">
          {t('teacher.settings.groups')}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <GroupCard name="Л-21-1" count={group1.length} />
          <GroupCard name="Л-21-2" count={group2.length} />
        </div>
      </Card>

      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-brand-blue">
          {t('teacher.settings.integrations')}
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span>LMS (LTI 1.3)</span>
            <div className="flex items-center gap-2">
              <Badge variant="outline">Не подключено</Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.info('LTI 1.3 в Pro-версии (демо)')}
              >
                Подключить
              </Button>
            </div>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span>Email-уведомления</span>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" defaultChecked /> Низкая успеваемость
            </label>
          </div>
          <div className="flex items-center justify-between">
            <span> </span>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" /> Еженедельный дайджест
            </label>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-brand-blue">
          📥 Импорт студентов из CSV
        </div>
        <p className="mb-2 text-xs text-brand-blue/70">
          Формат: <code>ФИО,группа,оценка</code> — по одной строке на студента.
          Заголовок необязателен, разделитель: запятая / точка-запятая / табуляция.
        </p>
        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder={'Иванов Иван Иванович,Л-22-1,4\nПетров Пётр Петрович,Л-22-1,5'}
          rows={5}
          className="w-full rounded-md border border-brand-blue/20 bg-white px-3 py-2 font-mono text-xs"
        />
        <div className="mt-2 flex gap-2">
          <Button
            onClick={async () => {
              const result = await importCSV(csvText);
              if (result.ok) {
                toast.success(`Импортировано: ${result.count} ст. ${result.errors.length > 0 ? `(${result.errors.length} ошибок)` : ''}`);
                setCsvText('');
              } else {
                toast.error(`Не удалось: ${result.errors[0] ?? 'unknown'}`);
              }
            }}
            disabled={csvText.trim().length === 0}
          >
            Импортировать
          </Button>
          <Button variant="ghost" onClick={() => setCsvText('')}>
            Очистить
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-brand-blue">
          {t('teacher.settings.demoData')}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              await regenerate();
              toast.success('Демо-данные перегенерированы');
            }}
          >
            🔄 {t('teacher.settings.regenerate')}
          </Button>
          <Button
            variant="outline"
            onClick={() => toast.info('Тестовый класс загружен (демо)')}
          >
            📥 {t('teacher.settings.loadDemoClass')}
          </Button>
          <Button variant="destructive" onClick={() => setConfirmResetOpen(true)}>
            ⚠️ {t('teacher.settings.factoryReset')}
          </Button>
        </div>
      </Card>

      <AlertDialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Сбросить всё к заводским?</AlertDialogTitle>
            <AlertDialogDescription>
              Демо-данные будут восстановлены к seed=42. Прогресс редактирования удалится.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                setConfirmResetOpen(false);
                await reset();
                toast.success('Сброшено к заводским настройкам');
              }}
            >
              Сбросить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
        {label}
      </div>
      <div className="mt-1 rounded-md border border-brand-blue/10 bg-brand-cream/40 px-3 py-1.5 text-sm text-brand-blue">
        {value}
      </div>
    </div>
  );
}

function GroupCard({ name, count }: { name: string; count: number }) {
  return (
    <div className="rounded-md border border-brand-blue/10 bg-brand-cream/40 p-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-brand-blue">{name}</span>
        <Badge variant="secondary">{count} студентов</Badge>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="mt-2 w-full"
        onClick={() => toast.info('Добавление студентов в Pro-версии (демо)')}
      >
        + Добавить студента
      </Button>
    </div>
  );
}
