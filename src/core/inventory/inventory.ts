import { getProduct } from '@/data/products';
import type { CargoItem, InventoryItem, Warehouse } from '@/core/types';

export function getInventoryItem(
  warehouse: Warehouse,
  productId: string,
): InventoryItem | undefined {
  return warehouse.inventory.find((i) => i.productId === productId);
}

/** Mutating helper — caller should be inside an immer draft. */
export function addInventory(
  warehouse: Warehouse,
  productId: string,
  quantity: number,
  pricePerUnit: number,
): void {
  if (quantity <= 0) return;
  const existing = getInventoryItem(warehouse, productId);
  if (existing) {
    const totalValue =
      existing.quantity * existing.averagePurchasePrice + quantity * pricePerUnit;
    existing.quantity += quantity;
    existing.averagePurchasePrice = totalValue / existing.quantity;
  } else {
    warehouse.inventory.push({
      productId,
      quantity,
      averagePurchasePrice: pricePerUnit,
    });
  }
}

/** Mutating. Returns false if there isn't enough stock (does NOT decrement). */
export function removeInventory(
  warehouse: Warehouse,
  productId: string,
  quantity: number,
): boolean {
  const item = getInventoryItem(warehouse, productId);
  if (!item || item.quantity < quantity) return false;
  item.quantity -= quantity;
  if (item.quantity === 0) {
    warehouse.inventory = warehouse.inventory.filter((i) => i.productId !== productId);
  }
  return true;
}

export function calculateUsedPallets(warehouse: Warehouse): number {
  let total = 0;
  for (const item of warehouse.inventory) {
    const product = getProduct(item.productId);
    if (!product) continue;
    total += item.quantity / product.unitsPerPallet;
  }
  return Math.ceil(total);
}

export function calculateInventoryValue(warehouse: Warehouse): number {
  let total = 0;
  for (const item of warehouse.inventory) {
    total += item.quantity * item.averagePurchasePrice;
  }
  return total;
}

export function calculateCargoTons(cargo: CargoItem[]): number {
  let total = 0;
  for (const item of cargo) {
    const product = getProduct(item.productId);
    if (!product) continue;
    total += (item.quantity * product.kgPerUnit) / 1000;
  }
  return total;
}

export function calculateCargoPallets(cargo: CargoItem[]): number {
  let total = 0;
  for (const item of cargo) {
    const product = getProduct(item.productId);
    if (!product) continue;
    total += item.quantity / product.unitsPerPallet;
  }
  return Math.ceil(total);
}

/** Sum of inventory values across all warehouses. */
export function totalInventoryValue(warehouses: Warehouse[]): number {
  let total = 0;
  for (const w of warehouses) total += calculateInventoryValue(w);
  return total;
}
