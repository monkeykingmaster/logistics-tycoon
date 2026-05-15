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

export function getUtilization(warehouse: Warehouse): number {
  const total = getTotalCapacity(warehouse);
  if (total === 0) return 0;
  return Math.min(1, getOccupiedCapacity(warehouse) / total);
}
