import { DAILY_EXPENSES, DAYS_PER_MONTH, PALLET_OVERFLOW_PENALTY_PER_DAY } from '@/data/balance';
import { getOverflow } from '@/core/warehouse/capacity';
import type { GameState } from '@/core/types';

export interface DailyExpenseBreakdown {
  officeRent: number;
  warehouseRent: number;
  utilities: number;
  salaries: number;
  overflowPenalty: number;
  total: number;
}

export function calculateDailyExpenses(
  state: Pick<GameState, 'workersCount' | 'warehouses'>,
): DailyExpenseBreakdown {
  const officeRent = DAILY_EXPENSES.officeRent;
  const utilities = DAILY_EXPENSES.utilities;
  const salaries = DAILY_EXPENSES.workerSalary * state.workersCount;

  let warehouseRent = 0;
  let overflowPenalty = 0;
  if (state.warehouses.length === 0) {
    // graceful fallback for legacy saves
    warehouseRent = DAILY_EXPENSES.warehouseRent;
  } else {
    for (const wh of state.warehouses) {
      warehouseRent += wh.monthlyRent / DAYS_PER_MONTH;
      overflowPenalty += getOverflow(wh) * PALLET_OVERFLOW_PENALTY_PER_DAY;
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
