import { DAILY_EXPENSES } from '@/data/balance';
import type { GameState } from '@/core/types';

export interface DailyExpenseBreakdown {
  officeRent: number;
  warehouseRent: number;
  utilities: number;
  salaries: number;
  total: number;
}

export function calculateDailyExpenses(state: Pick<GameState, 'workersCount'>): DailyExpenseBreakdown {
  const officeRent = DAILY_EXPENSES.officeRent;
  const warehouseRent = DAILY_EXPENSES.warehouseRent;
  const utilities = DAILY_EXPENSES.utilities;
  const salaries = DAILY_EXPENSES.workerSalary * state.workersCount;
  return {
    officeRent,
    warehouseRent,
    utilities,
    salaries,
    total: officeRent + warehouseRent + utilities + salaries,
  };
}
