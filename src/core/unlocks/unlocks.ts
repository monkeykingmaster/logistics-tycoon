import type { GameState } from '@/core/types';
import { DAYS_PER_MONTH } from '@/data/balance';

/**
 * Progressive unlocks based on in-game time. New players don't see the entire
 * supplier roster or all contracts on day 1 — they ease in.
 *
 * Tiering:
 *   Day 0 – Month 1:   2 suppliers (Moscow + SPB),   max 3 active contracts
 *   Month 1 – Month 2: 5 suppliers,                  max 7 active contracts
 *   Month 2+:          all suppliers,                12 contracts (the prior cap)
 */
export const TIER0_SUPPLIER_IDS = ['sup-moscow', 'sup-spb'] as const;
export const TIER1_SUPPLIER_IDS = [
  'sup-moscow',
  'sup-spb',
  'sup-yekat',
  'sup-kazan',
  'sup-rostov',
] as const;

export function monthsElapsed(state: Pick<GameState, 'gameDate' | 'startDate'>): number {
  const ms = state.gameDate.getTime() - state.startDate.getTime();
  const days = Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1000)));
  return Math.floor(days / DAYS_PER_MONTH);
}

export function getUnlockedSupplierIds(
  state: Pick<GameState, 'gameDate' | 'startDate'>,
): string[] | null {
  const m = monthsElapsed(state);
  if (m < 1) return [...TIER0_SUPPLIER_IDS];
  if (m < 2) return [...TIER1_SUPPLIER_IDS];
  return null; // null = all
}

/** D.4: tighter ramp so day-1 doesn't drown a new player.
 *   Day 0..30: max 2 simultaneously offered contracts
 *   Month 1..2: max 5
 *   Month 2+: max 10 (was 12) */
export function getMaxActiveContracts(
  state: Pick<GameState, 'gameDate' | 'startDate'>,
): number {
  const m = monthsElapsed(state);
  if (m < 1) return 2;
  if (m < 2) return 5;
  return 10;
}
