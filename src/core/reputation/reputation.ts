import type { GameState, ReputationDelta } from '@/core/types';

export const REP_MIN = 0;
export const REP_MAX = 100;
export const REP_START = 50;

/** +1..+8 for a fulfilled contract, scaled by revenue. */
export function fulfillDelta(totalRevenue: number): number {
  return Math.max(1, Math.min(8, Math.round(totalRevenue / 200_000)));
}

/** −5..−15 for a failed contract, scaled by penalty. */
export function failDelta(penaltyForFailure: number): number {
  return -Math.max(5, Math.min(15, Math.round(penaltyForFailure / 100_000)));
}

/** Constant −3 for cancelling an offered (still-available) contract. */
export function cancelOfferedDelta(): number {
  return -3;
}

export function clampReputation(value: number): number {
  return Math.max(REP_MIN, Math.min(REP_MAX, value));
}

/** Sum deltas whose `date` is within `windowDays` of `now`. */
export function sumRecentDelta(
  history: ReputationDelta[],
  now: Date,
  windowDays = 7,
): number {
  const cutoff = now.getTime() - windowDays * 24 * 60 * 60 * 1000;
  let sum = 0;
  for (const e of history) {
    if (new Date(e.date).getTime() >= cutoff) sum += e.delta;
  }
  return sum;
}

/** Trim entries older than `keepDays` so the array doesn't grow forever. */
export function pruneHistory(
  history: ReputationDelta[],
  now: Date,
  keepDays = 30,
): ReputationDelta[] {
  const cutoff = now.getTime() - keepDays * 24 * 60 * 60 * 1000;
  return history.filter((e) => new Date(e.date).getTime() >= cutoff);
}

export function selectReputation(state: GameState): number {
  return state.reputation;
}

export function selectRecentReputationDelta(state: GameState): number {
  return sumRecentDelta(state.reputationHistory, state.gameDate, 7);
}
