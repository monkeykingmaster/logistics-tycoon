/**
 * All balance constants live here. Tweak from a single source of truth.
 */

// Rebalance: 3M (between original 5M and the too-tight 1.5M). Enough to
// stockpile + hire a driver, but not enough to buy everything day-1.
export const STARTING_CASH = 3_000_000;
export const VICTORY_VALUATION = 50_000_000;
export const BANKRUPTCY_THRESHOLD = -500_000;
export const BANKRUPTCY_DAYS_LIMIT = 7;
export const TOTAL_GAME_MONTHS = 12;
export const DAYS_PER_MONTH = 30;
export const HOURS_PER_DAY = 24;

/**
 * Note: warehouseRent here is the LEGACY default before Prompt 2 introduced
 * per-warehouse `monthlyRent`. After Prompt 2 the per-warehouse rent overrides
 * this; we keep the constant as a fallback when no warehouses exist.
 */
export const DAILY_EXPENSES = {
  officeRent: 30_000 / 30,
  warehouseRent: 80_000 / 30,
  workerSalary: 50_000 / 30,
  utilities: 20_000 / 30,
} as const;

// --- Warehouse / iso grid ---
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;
export const WAREHOUSE_GRID_W = 20;
export const WAREHOUSE_GRID_H = 15;

// --- Camera ---
// 0.2 lets the map zoom-to-fit on narrow viewports (1600×863 base into
// viewports < ~800 wide). 2.0 caps the upper end for legibility.
export const CAMERA_ZOOM_MIN = 0.2;
export const CAMERA_ZOOM_MAX = 2.0;
export const CAMERA_PAN_SPEED = 6;

// --- Overflow penalty ---
// Bumped 10× to make overflow a real pressure for the player: 10 pallets over
// capacity now cost 100K/day instead of 10K. Loaders can cut this back (A.1.b).
export const PALLET_OVERFLOW_PENALTY_PER_DAY = 10_000;

export const STARTING_WORKERS = 2;

export const STARTING_ASSETS = {
  warehouseValue: 2_000_000,
  vehicleValue: 800_000,
  inventoryValue: 0,
  debts: 0,
} as const;

// Halved across the board so the early-game has time to breathe. Player
// can still hit "ultra" for a montage but the default (slow) is now ×0.25
// of the original speed.
export const SPEED_MULTIPLIERS = {
  paused: 0,
  slow: 0.25,
  normal: 0.5,
  fast: 1.5,
  ultra: 3,
} as const;

export const TICK_INTERVAL_MS = 1000;

export const GAME_START_DATE = new Date(2026, 0, 1, 0, 0, 0, 0);

export const STARTING_VALUATION =
  STARTING_CASH +
  STARTING_ASSETS.warehouseValue +
  STARTING_ASSETS.vehicleValue +
  STARTING_ASSETS.inventoryValue -
  STARTING_ASSETS.debts;
