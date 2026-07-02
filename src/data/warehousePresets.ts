import { nanoid } from 'nanoid';
import type { PlacedObject, Warehouse, WarehouseTileType } from '@/core/types';
import { WAREHOUSE_GRID_H, WAREHOUSE_GRID_W } from '@/data/balance';
import { findCity } from '@/data/cities';

export type WarehousePreset = 'small' | 'medium' | 'large';

export interface WarehousePresetDef {
  id: WarehousePreset;
  rackCount: number;
  /** ₽ — one-off opening cost */
  openingCost: number;
  /** ₽ — monthly rent */
  monthlyRent: number;
  /** pallet capacity hint = rackCount × 20 */
  capacityHint: number;
}

export const WAREHOUSE_PRESETS: Record<WarehousePreset, WarehousePresetDef> = {
  small: {
    id: 'small',
    rackCount: 3,
    openingCost: 3_000_000,
    monthlyRent: 50_000,
    capacityHint: 60,
  },
  medium: {
    id: 'medium',
    rackCount: 5,
    openingCost: 5_000_000,
    monthlyRent: 80_000,
    capacityHint: 100,
  },
  large: {
    id: 'large',
    rackCount: 10,
    openingCost: 10_000_000,
    monthlyRent: 150_000,
    capacityHint: 200,
  },
};

function emptyTiles(): WarehouseTileType[][] {
  const rows: WarehouseTileType[][] = [];
  for (let y = 0; y < WAREHOUSE_GRID_H; y++) {
    const row: WarehouseTileType[] = [];
    for (let x = 0; x < WAREHOUSE_GRID_W; x++) row.push('empty');
    rows.push(row);
  }
  return rows;
}

/** Lay out N racks in left-cluster grid pattern that fits inside the grid. */
function defaultRacks(count: number): PlacedObject[] {
  const placed: PlacedObject[] = [];
  // Racks are 1x2, place in columns 3,5,7 and rows 3,6,9,12 etc.
  const cols = [3, 5, 7, 9, 11];
  const rows = [3, 6, 9, 12];
  outer: for (const x of cols) {
    for (const y of rows) {
      if (placed.length >= count) break outer;
      placed.push({ id: nanoid(8), type: 'rack', position: { x, y }, rotation: 0 });
    }
  }
  return placed;
}

export function createWarehouse(cityId: string, preset: WarehousePreset): Warehouse {
  const def = WAREHOUSE_PRESETS[preset];
  const city = findCity(cityId);
  const cityName = city?.name ?? cityId;
  const objects: PlacedObject[] = [
    ...defaultRacks(def.rackCount),
    {
      id: nanoid(8),
      type: 'dock',
      // Bottom-right edge: 2×2 dock touching y=14 (last row of 15-row grid).
      position: { x: 17, y: 13 },
      rotation: 0,
    },
  ];
  return {
    id: nanoid(8),
    name: `Склад в ${cityName}`,
    city: cityId,
    gridWidth: WAREHOUSE_GRID_W,
    gridHeight: WAREHOUSE_GRID_H,
    tiles: emptyTiles(),
    objects,
    monthlyRent: def.monthlyRent,
    inventory: [],
  };
}
