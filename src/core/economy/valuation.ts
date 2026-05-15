import { BANKRUPTCY_DAYS_LIMIT, TOTAL_GAME_MONTHS, VICTORY_VALUATION } from '@/data/balance';
import type { GameState } from '@/core/types';

export function calculateCompanyValuation(
  state: Pick<GameState, 'cash' | 'assets'>,
): number {
  const { warehouseValue, vehicleValue, inventoryValue, debts } = state.assets;
  return state.cash + warehouseValue + vehicleValue + inventoryValue - debts;
}

export function isVictory(
  state: Pick<GameState, 'cash' | 'assets' | 'monthsCompleted'>,
): boolean {
  return (
    state.monthsCompleted >= TOTAL_GAME_MONTHS &&
    calculateCompanyValuation(state) >= VICTORY_VALUATION
  );
}

export function isBankrupt(state: Pick<GameState, 'daysInBankruptcy'>): boolean {
  return state.daysInBankruptcy >= BANKRUPTCY_DAYS_LIMIT;
}

export function progressTowardsVictory(
  state: Pick<GameState, 'cash' | 'assets'>,
): number {
  return Math.max(0, Math.min(1, calculateCompanyValuation(state) / VICTORY_VALUATION));
}
