import type { Warehouse } from '@/core/types';
import { OBJECT_SPECS } from '@/data/warehouseObjects';

export function getTotalCapacity(warehouse: Warehouse): number {
  let total = 0;
  for (const obj of warehouse.objects) {
    if (obj.type === 'rack') total += OBJECT_SPECS.rack.capacity;
  }
  return total;
}

export function getOccupiedCapacity(warehouse: Warehouse): number {
  let used = 0;
  for (const obj of warehouse.objects) {
    if (obj.type === 'rack') used += obj.storedPallets;
  }
  return used;
}

export function getOverflow(warehouse: Warehouse): number {
  return Math.max(0, getOccupiedCapacity(warehouse) - getTotalCapacity(warehouse));
}

export function hasDock(warehouse: Warehouse): boolean {
  return warehouse.objects.some((o) => o.type === 'dock');
}

/** 0..1 utilization. Caps at 1 even when overflowing (UI shows overflow separately). */
export function getUtilization(warehouse: Warehouse): number {
  const total = getTotalCapacity(warehouse);
  if (total === 0) return 0;
  return Math.min(1, getOccupiedCapacity(warehouse) / total);
}
