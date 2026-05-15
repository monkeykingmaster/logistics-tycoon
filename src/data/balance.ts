/**
 * All balance constants live here. Tweak from a single source of truth.
 */

export const STARTING_CASH = 5_000_000;
export const VICTORY_VALUATION = 50_000_000;
export const BANKRUPTCY_THRESHOLD = -500_000;
export const BANKRUPTCY_DAYS_LIMIT = 7;
export const TOTAL_GAME_MONTHS = 12;
export const DAYS_PER_MONTH = 30;
export const HOURS_PER_DAY = 24;

export const DAILY_EXPENSES = {
  officeRent: 30_000 / 30,
  warehouseRent: 80_000 / 30,
  workerSalary: 50_000 / 30,
  utilities: 20_000 / 30,
} as const;

export const STARTING_WORKERS = 2;

export const STARTING_ASSETS = {
  warehouseValue: 2_000_000,
  vehicleValue: 800_000,
  inventoryValue: 0,
  debts: 0,
} as const;

export const SPEED_MULTIPLIERS = {
  paused: 0,
  normal: 1,
  fast: 3,
  ultra: 5,
} as const;

export const TICK_INTERVAL_MS = 1000;

export const GAME_START_DATE = new Date(2026, 0, 1, 0, 0, 0, 0);

export const STARTING_VALUATION =
  STARTING_CASH +
  STARTING_ASSETS.warehouseValue +
  STARTING_ASSETS.vehicleValue +
  STARTING_ASSETS.inventoryValue -
  STARTING_ASSETS.debts;
