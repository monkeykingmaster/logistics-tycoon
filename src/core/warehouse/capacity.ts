import type { Warehouse } from '@/core/types';
import { OBJECT_SPECS } from '@/data/warehouseObjects';
import { calculateUsedPallets } from '@/core/inventory/inventory';

export function getTotalCapacity(warehouse: Warehouse): number {
  let total = 0;
  for (const obj of warehouse.objects) {
    if (obj.type === 'rack') total += OBJECT_SPECS.rack.capacity;
  }
  return total;
}

export function getOccupiedCapacity(warehouse: Warehouse): number {
  return calculateUsedPallets(warehouse);
}

export function getOverflow(warehouse: Warehouse): number {
  return Math.max(0, getOccupiedCapacity(warehouse) - getTotalCapacity(warehouse));
}

export function hasDock(warehouse: Warehouse): boolean {
  return warehouse.objects.some((o) => o.type === 'dock');
}

/** How many docks the warehouse has. Drives inbound throughput in D.1. */
export function getDockCount(warehouse: Warehouse): number {
  let n = 0;
  for (const obj of warehouse.objects) if (obj.type === 'dock') n += 1;
  return n;
}

/** Each dock takes ~12 in-game hours to handle one inbound truck before
 *  the next one can start unloading. Higher = more inbound congestion. */
export const DOCK_PROCESSING_HOURS = 12;

/** Count tiles of each ABC-zone in the warehouse. Drives the D.2 bonus —
 *  organised storage of category X cuts shipping cost for X-products. */
export function getZoneCounts(warehouse: Warehouse): { A: number; B: number; C: number } {
  const out = { A: 0, B: 0, C: 0 };
  for (const row of warehouse.tiles) {
    if (!row) continue;
    for (const t of row) {
      if (t === 'zone-a') out.A += 1;
      else if (t === 'zone-b') out.B += 1;
      else if (t === 'zone-c') out.C += 1;
    }
  }
  return out;
}

/** −2% shipping cost per tile of matching zone, capped at −20%. */
export function getZoneShippingDiscount(
  warehouse: Warehouse,
  category: 'A' | 'B' | 'C',
): number {
  const counts = getZoneCounts(warehouse);
  const tiles = counts[category];
  return Math.min(0.2, tiles * 0.02);
}

export function getUtilization(warehouse: Warehouse): number {
  const total = getTotalCapacity(warehouse);
  if (total === 0) return 0;
  return Math.min(1, getOccupiedCapacity(warehouse) / total);
}
