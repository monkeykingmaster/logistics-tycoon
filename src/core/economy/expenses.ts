import { DAILY_EXPENSES, DAYS_PER_MONTH, PALLET_OVERFLOW_PENALTY_PER_DAY } from '@/data/balance';
import { getOverflow } from '@/core/warehouse/capacity';
import { countByRole, getTotalMonthlySalary } from '@/core/employees/employees';
import type { GameState } from '@/core/types';

export interface DailyExpenseBreakdown {
  officeRent: number;
  warehouseRent: number;
  utilities: number;
  salaries: number;
  overflowPenalty: number;
  total: number;
}

/** Loader productivity bonus to overflow penalty.
 *  0 loaders → 1.0 (full base penalty); each loader cuts 15%, floor at 0.2. */
export function getOverflowPenaltyMultiplier(loaderCount: number): number {
  return Math.max(0.2, 1 - loaderCount * 0.15);
}

export function calculateDailyExpenses(
  state: Pick<GameState, 'workersCount' | 'warehouses' | 'employees'>,
): DailyExpenseBreakdown {
  const officeRent = DAILY_EXPENSES.officeRent;
  const utilities = DAILY_EXPENSES.utilities;
  const employees = state.employees ?? [];
  // Salaries: per-employee if list exists, otherwise legacy workersCount × default.
  const salaries =
    employees.length > 0
      ? getTotalMonthlySalary(employees) / DAYS_PER_MONTH
      : DAILY_EXPENSES.workerSalary * (state.workersCount ?? 0);

  const loaderCount =
    employees.length > 0 ? countByRole(employees, 'loader') : (state.workersCount ?? 0);
  const overflowMult = getOverflowPenaltyMultiplier(loaderCount);

  let warehouseRent = 0;
  let overflowPenalty = 0;
  if (state.warehouses.length === 0) {
    warehouseRent = DAILY_EXPENSES.warehouseRent;
  } else {
    for (const wh of state.warehouses) {
      warehouseRent += wh.monthlyRent / DAYS_PER_MONTH;
      overflowPenalty += getOverflow(wh) * PALLET_OVERFLOW_PENALTY_PER_DAY * overflowMult;
    }
  }

  return {
    officeRent,
    warehouseRent,
    utilities,
    salaries,
    overflowPenalty,
    total: officeRent + warehouseRent + utilities + salaries + overflowPenalty,
  };
}
