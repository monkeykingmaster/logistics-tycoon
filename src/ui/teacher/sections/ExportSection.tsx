import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FileSpreadsheet, FileText, FileJson, Link } from 'lucide-react';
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

interface ExportLogEntry {
  date: string;
  format: string;
  name: string;
  size: string;
}

const LOG_INIT: ExportLogEntry[] = [
  { date: '14 мая, 09:32', format: 'Excel', name: 'group_l21_grades.xlsx', size: '24 КБ' },
  { date: '12 мая, 14:11', format: 'PDF', name: 'kuznetsova_anna_report.pdf', size: '341 КБ' },
  { date: '08 мая, 11:05', format: 'CSV', name: 'sessions_export.csv', size: '12 КБ' },
];

export function ExportSection() {
  const { t } = useTranslation();
  const [log, setLog] = useState(LOG_INIT);
  const [busy, setBusy] = useState<string | null>(null);

  const handleExport = async (format: string, fileName: string) => {
    setBusy(format);
    await new Promise((r) => setTimeout(r, 1500));
    setBusy(null);
    toast.success(`Файл готов: ${fileName} (демо)`);
    setLog((prev) => [
      {
        date: 'сейчас',
        format,
        name: fileName,
        size: `${10 + Math.floor(Math.random() * 500)} КБ`,
      },
      ...prev,
    ].slice(0, 5));
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-brand-blue">{t('teacher.export.title')}</h1>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ExportCard
          icon={<FileSpreadsheet className="h-8 w-8 text-brand-green" />}
          title="Excel: Отчёт по группе"
          desc="Таблица оценок, метрик и активности по группе"
          actionLabel="Скачать"
          busy={busy === 'Excel'}
          onClick={() => handleExport('Excel', 'group_report.xlsx')}
        />
        <ExportCard
          icon={<FileText className="h-8 w-8 text-brand-red" />}
          title="PDF: Профиль студента"
          desc="Аналитический отчёт с графиками и рекомендациями"
          actionLabel="Сгенерировать"
          busy={busy === 'PDF'}
          onClick={() => handleExport('PDF', 'student_report.pdf')}
        />
        <ExportCard
          icon={<FileJson className="h-8 w-8 text-brand-orange" />}
          title="CSV: Сырые данные"
          desc="Для интеграции в Moodle / Сбер.eduRussia"
          actionLabel="Скачать"
          busy={busy === 'CSV'}
          onClick={() => handleExport('CSV', 'sessions.csv')}
        />
        <ExportCard
          icon={<Link className="h-8 w-8 text-brand-blue" />}
          title="LTI 1.3: Прямая синхронизация в LMS"
          desc="Push оценок в подключённую LMS"
          actionLabel="Подключить"
          badge="Pro-версия"
          disabled
          busy={false}
          onClick={() => toast.info('Доступно в Pro-версии')}
        />
      </div>

      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-brand-blue">
          {t('teacher.export.logHeader')}
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Дата</TableHead>
              <TableHead>Формат</TableHead>
              <TableHead>Файл</TableHead>
              <TableHead className="text-right">Размер</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {log.map((e, i) => (
              <TableRow key={i}>
                <TableCell className="text-xs">{e.date}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{e.format}</Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">{e.name}</TableCell>
                <TableCell className="text-right tabular-nums">{e.size}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

function ExportCard({
  icon,
  title,
  desc,
  actionLabel,
  busy,
  onClick,
  badge,
  disabled,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  actionLabel: string;
  busy: boolean;
  onClick: () => void;
  badge?: string;
  disabled?: boolean;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">{icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-brand-blue">{title}</span>
            {badge && <Badge variant="outline">{badge}</Badge>}
          </div>
          <p className="mt-1 text-xs text-brand-blue/70">{desc}</p>
        </div>
      </div>
      <Button
        variant={disabled ? 'outline' : 'default'}
        size="sm"
        className="mt-3 w-full"
        onClick={onClick}
        disabled={busy || disabled}
      >
        {busy ? '…' : actionLabel}
      </Button>
    </Card>
  );
}
