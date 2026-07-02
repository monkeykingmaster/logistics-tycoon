import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { useGameStore } from '@/store/gameStore';
import { ROLE_DEFINITIONS } from '@/data/employees';
import { formatMoney } from '@/lib/format';
import { countByRole, getFreeDriverCount, getTotalMonthlySalary } from '@/core/employees/employees';
import type { EmployeeRole } from '@/core/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ROLE_ORDER: EmployeeRole[] = ['loader', 'driver', 'manager', 'analyst'];

export function HRPanel({ open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const employees = useGameStore((s) => s.employees);
  const shipments = useGameStore((s) => s.shipments);
  const cash = useGameStore((s) => s.cash);
  const hire = useGameStore((s) => s.hireEmployee);
  const fire = useGameStore((s) => s.fireEmployee);

  const totalsByRole = useMemo(() => {
    const map = new Map<EmployeeRole, number>();
    for (const r of ROLE_ORDER) map.set(r, countByRole(employees, r));
    return map;
  }, [employees]);

  const totalMonthly = useMemo(() => getTotalMonthlySalary(employees), [employees]);
  const freeDrivers = useMemo(
    () => getFreeDriverCount({ employees, shipments }),
    [employees, shipments],
  );
  const totalDrivers = totalsByRole.get('driver') ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('hr.title')}</DialogTitle>
        </DialogHeader>

        <div className="rounded-lg bg-brand-cream/60 px-3 py-2 text-sm text-brand-blue/80">
          {t('hr.summary', {
            count: employees.length,
            salary: formatMoney(totalMonthly),
            free: freeDrivers,
            total: totalDrivers,
          })}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {ROLE_ORDER.map((role) => {
            const def = ROLE_DEFINITIONS[role];
            const count = totalsByRole.get(role) ?? 0;
            const canAfford = cash >= def.hireFee;
            return (
              <div
                key={role}
                className="rounded-lg border border-brand-blue/10 bg-white px-3 py-3 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{def.emoji}</span>
                    <div>
                      <div className="font-semibold text-brand-blue">
                        {t(`hr.role.${role}`)}
                      </div>
                      <div className="text-xs text-brand-blue/60">
                        {t(`hr.desc.${role}`)}
                      </div>
                    </div>
                  </div>
                  <Badge variant="outline" className="ml-2 shrink-0">
                    {count}
                  </Badge>
                </div>
                <div className="mt-2 text-xs text-brand-blue/70">
                  {t('hr.salaryLine', { salary: formatMoney(def.monthlySalary) })}
                  <br />
                  {t('hr.feeLine', { fee: formatMoney(def.hireFee) })}
                </div>
                <Button
                  size="sm"
                  className="mt-2 w-full"
                  disabled={!canAfford}
                  onClick={() => hire(role)}
                >
                  {t('hr.hire')}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="mt-2">
          <h3 className="mb-2 text-sm font-semibold text-brand-blue/80">
            {t('hr.list')}
          </h3>
          {employees.length === 0 ? (
            <p className="text-sm text-brand-blue/60">{t('hr.empty')}</p>
          ) : (
            <div className="max-h-72 overflow-y-auto rounded-lg border border-brand-blue/10">
              <table className="w-full text-sm">
                <thead className="bg-brand-cream/60 text-[11px] uppercase tracking-wider text-brand-blue/70">
                  <tr>
                    <th className="px-3 py-2 text-left">{t('hr.col.name')}</th>
                    <th className="px-3 py-2 text-left">{t('hr.col.role')}</th>
                    <th className="px-3 py-2 text-right">{t('hr.col.salary')}</th>
                    <th className="px-3 py-2 text-right">{t('hr.col.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((e) => {
                    const def = ROLE_DEFINITIONS[e.role];
                    return (
                      <tr key={e.id} className="border-t border-brand-blue/5">
                        <td className="px-3 py-2 font-medium text-brand-blue">
                          {def.emoji} {e.name}
                        </td>
                        <td className="px-3 py-2 text-brand-blue/80">
                          {t(`hr.role.${e.role}`)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatMoney(e.salary)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-brand-orange hover:bg-brand-orange/10"
                            onClick={() => fire(e.id)}
                          >
                            {t('hr.fire')}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
