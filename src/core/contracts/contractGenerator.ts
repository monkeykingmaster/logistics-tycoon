import { nanoid } from 'nanoid';
import { CITIES } from '@/data/cities';
import { getProductsByCategory } from '@/data/products';
import { getDemandSpike } from '@/core/events/eventEffects';
import type { ActiveEffect, ProductCategory, SalesContract } from '@/core/types';

export const CONTRACT_GENERATION_INTERVAL_DAYS = 2;
export const MAX_ACTIVE_CONTRACTS = 12;

export function generateRandomContract(
  currentTime: Date,
  activeEffects: ActiveEffect[] = [],
): SalesContract | null {
  const candidates = CITIES.filter((c) => c.id !== 'moscow');
  if (candidates.length === 0) return null;
  const city = candidates[Math.floor(Math.random() * candidates.length)];
  if (!city) return null;

  const r = Math.random();
  const cat: ProductCategory = r < 0.25 ? 'A' : r < 0.6 ? 'B' : 'C';
  const products = getProductsByCategory(cat);
  if (products.length === 0) return null;
  const product = products[Math.floor(Math.random() * products.length)];
  if (!product) return null;

  const baseQuantity = cat === 'A' ? 50 : cat === 'B' ? 100 : 500;
  const spike = getDemandSpike(activeEffects, cat);
  const quantity = Math.max(
    1,
    Math.round(baseQuantity * city.demandMultiplier * spike * (0.7 + Math.random() * 0.6)),
  );

  const pricePerUnit = Math.max(
    1,
    Math.round(product.baseSellPrice * city.demandMultiplier * (0.95 + Math.random() * 0.2)),
  );
  const totalRevenue = pricePerUnit * quantity;

  // 4-7 days: enough that a player can buy from a distant supplier (lead 5-7 d)
  // before the contract evaporates.
  const acceptDeadline = new Date(currentTime);
  acceptDeadline.setDate(acceptDeadline.getDate() + 4 + Math.floor(Math.random() * 4));

  const fulfillDays = 5 + Math.floor(Math.random() * 6);
  const penaltyForFailure = Math.round(totalRevenue * (0.3 + Math.random() * 0.3));

  return {
    id: nanoid(8),
    cityId: city.id,
    productId: product.id,
    quantity,
    pricePerUnit,
    totalRevenue,
    penaltyForFailure,
    postedDate: currentTime.toISOString(),
    acceptDeadline: acceptDeadline.toISOString(),
    fulfillDeadline: '',
    fulfillDays,
    status: 'available',
  };
}

export function shouldGenerateContracts(
  lastTickIso: string,
  currentTime: Date,
  activeCount: number,
): boolean {
  if (activeCount >= MAX_ACTIVE_CONTRACTS) return false;
  const last = new Date(lastTickIso);
  const daysSince = (currentTime.getTime() - last.getTime()) / (1000 * 60 * 60 * 24);
  return daysSince >= CONTRACT_GENERATION_INTERVAL_DAYS;
}
