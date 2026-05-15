import { EVENT_TEMPLATES } from '@/data/eventTemplates';
import { calculateCompanyValuation } from '@/core/economy/valuation';
import { TOTAL_GAME_MONTHS, DAYS_PER_MONTH } from '@/data/balance';
import type { EventTemplate, GameState } from '@/core/types';

/** Linear 1 → 4 events per month across month 1..12. */
export function eventsPerMonth(monthN: number): number {
  const m = Math.max(1, Math.min(TOTAL_GAME_MONTHS, monthN));
  return 1 + ((m - 1) * 3) / (TOTAL_GAME_MONTHS - 1);
}

export function computeNextEventDate(currentDate: Date, monthN: number): Date {
  const epm = eventsPerMonth(monthN);
  const meanDaysBetween = DAYS_PER_MONTH / epm;
  // ±30% jitter
  const actualDays = meanDaysBetween * (0.7 + Math.random() * 0.6);
  const next = new Date(currentDate);
  next.setDate(next.getDate() + Math.max(1, Math.round(actualDays)));
  return next;
}

export function shouldScheduleNextEvent(state: GameState): boolean {
  const next = new Date(state.eventScheduler.nextScheduledDate);
  return state.gameDate.getTime() >= next.getTime();
}

export function pickRandomEvent(lastEventId: string | null): EventTemplate | null {
  const candidates = EVENT_TEMPLATES.filter((t) => t.id !== lastEventId);
  if (candidates.length === 0) return EVENT_TEMPLATES[0] ?? null;
  const total = candidates.reduce((s, t) => s + t.weight, 0);
  let r = Math.random() * total;
  for (const t of candidates) {
    r -= t.weight;
    if (r <= 0) return t;
  }
  return candidates[0] ?? null;
}

/**
 * "Rich get hit harder": valuation 5M → ×1.0, valuation 50M+ → ×1.5.
 * Used for instant_cost and price_increase magnitudes.
 */
export function calculateSeverityModifier(
  state: Pick<GameState, 'cash' | 'assets' | 'warehouses'>,
): number {
  const v = calculateCompanyValuation(state);
  const norm = Math.max(0, Math.min(1, (v - 5_000_000) / 45_000_000));
  return 1.0 + 0.5 * norm;
}
