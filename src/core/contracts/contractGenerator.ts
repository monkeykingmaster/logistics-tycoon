import { nanoid } from 'nanoid';
import { CITIES } from '@/data/cities';
import { getProductsByCategory } from '@/data/products';
import { getDemandSpike } from '@/core/events/eventEffects';
import type { ActiveEffect, ProductCategory, SalesContract } from '@/core/types';

// D.4: contracts arrive every 5 in-game days (was 2). Slower pace lets the
// player react with real planning instead of triaging a fresh batch every
// other day.
export const CONTRACT_GENERATION_INTERVAL_DAYS = 5;
export const MAX_ACTIVE_CONTRACTS = 10;

export interface ContractGeneratorOptions {
  /** Manager soft-effect: +N days to acceptDeadline. */
  acceptDeadlineBonusDays?: number;
  /** Player reputation 0..100. Unlocks premium at >75, penalises at <30. */
  reputation?: number;
  /** A.6: products that the player can actually source from currently-unlocked
   *  suppliers. Generator skips products outside this set so day-1 contracts
   *  aren't asking for goods only Vladivostok carries. */
  availableProductIds?: Set<string>;
  /** D.5: products the player recently sold but is currently understocked on.
   *  Contracts on these products get a 1-2 day deadline + urgent flag. */
  urgentProductIds?: Set<string>;
  /** Onboarding mode (seed contracts on a fresh game). Forces a long fulfill
   *  window so the first-ever player can buy→ship without losing. */
  onboarding?: boolean;
}

/** rep > 75 → 30% chance the next contract is "premium" (better terms). */
export const PREMIUM_REPUTATION_THRESHOLD = 75;
export const PREMIUM_ROLL_CHANCE = 0.3;
/** rep < 30 → all generated contracts have ×0.7 price. */
export const POOR_REPUTATION_THRESHOLD = 30;
export const POOR_REPUTATION_PRICE_MULT = 0.7;

export function generateRandomContract(
  currentTime: Date,
  activeEffects: ActiveEffect[] = [],
  options: ContractGeneratorOptions | number = {},
): SalesContract | null {
  // Backwards compat: old call sites pass the bonus days as a plain number.
  const opts: ContractGeneratorOptions =
    typeof options === 'number' ? { acceptDeadlineBonusDays: options } : options;
  const acceptDeadlineBonusDays = opts.acceptDeadlineBonusDays ?? 0;
  const reputation = opts.reputation ?? 50;
  const candidates = CITIES.filter((c) => c.id !== 'moscow');
  if (candidates.length === 0) return null;
  const city = candidates[Math.floor(Math.random() * candidates.length)];
  if (!city) return null;

  const r = Math.random();
  const cat: ProductCategory = r < 0.25 ? 'A' : r < 0.6 ? 'B' : 'C';
  let products = getProductsByCategory(cat);
  if (opts.availableProductIds) {
    products = products.filter((p) => opts.availableProductIds!.has(p.id));
  }
  // If the chosen category has nothing available, fall back to any sourceable.
  if (products.length === 0 && opts.availableProductIds) {
    for (const fallbackCat of ['A', 'B', 'C'] as ProductCategory[]) {
      const fallback = getProductsByCategory(fallbackCat).filter((p) =>
        opts.availableProductIds!.has(p.id),
      );
      if (fallback.length > 0) {
        products = fallback;
        break;
      }
    }
  }
  if (products.length === 0) return null;
  const product = products[Math.floor(Math.random() * products.length)];
  if (!product) return null;

  const baseQuantity = cat === 'A' ? 50 : cat === 'B' ? 100 : 500;
  const spike = getDemandSpike(activeEffects, cat);
  const rawQty = Math.round(baseQuantity * city.demandMultiplier * spike * (0.7 + Math.random() * 0.6));
  // D.2: cap C-category at 800 so one lucky spike can't snowball into a
  // 30% lottery-win contract.
  const cap = cat === 'C' ? 800 : Infinity;
  const quantity = Math.max(1, Math.min(cap, rawQty));

  // Reputation-driven premium / poor-grade price multiplier.
  const isPremium =
    reputation > PREMIUM_REPUTATION_THRESHOLD && Math.random() < PREMIUM_ROLL_CHANCE;
  let repPriceMult = 1;
  if (isPremium) repPriceMult = 1.4;
  else if (reputation < POOR_REPUTATION_THRESHOLD) repPriceMult = POOR_REPUTATION_PRICE_MULT;

  const pricePerUnit = Math.max(
    1,
    Math.round(
      product.baseSellPrice *
        city.demandMultiplier *
        (0.95 + Math.random() * 0.2) *
        repPriceMult,
    ),
  );
  const totalRevenue = pricePerUnit * quantity;

  // 4-7 days: enough that a player can buy from a distant supplier (lead 5-7 d)
  // before the contract evaporates. Each manager adds an extra day.
  const acceptDeadline = new Date(currentTime);
  acceptDeadline.setDate(
    acceptDeadline.getDate() + 4 + Math.floor(Math.random() * 4) + acceptDeadlineBonusDays,
  );

  // D.2: tighter deadlines force the player to pre-stock. Standard regular
  // contracts run 2-4 days — usually shorter than supplier lead (2-7 d), so
  // the only reliable way to fulfill them is to already have inventory.
  // Premium contracts (rare, rep > 75) get a generous 7-10-day window as a
  // veterans' bonus. Mass C-category orders get 5-7 days because they pull
  // a lot of units and need realistic ramp-up time.
  // D.5: urgent contracts (player was selling X recently but is now below SS)
  // get a 1-2 day deadline — customers see you can't restock fast enough.
  // Onboarding overrides everything else with a long fulfillable window.
  const isOnboarding = opts.onboarding === true;
  const isUrgent = !isOnboarding && (opts.urgentProductIds?.has(product.id) ?? false);
  let fulfillDays: number;
  if (isOnboarding) {
    fulfillDays = 8 + Math.floor(Math.random() * 2); // 8-9, longer than any tier-0 supplier lead
  } else if (isUrgent) {
    fulfillDays = 1 + Math.floor(Math.random() * 2); // 1-2
  } else if (isPremium) {
    fulfillDays = 7 + Math.floor(Math.random() * 4); // 7-10
  } else if (cat === 'C' && quantity >= 300) {
    fulfillDays = 5 + Math.floor(Math.random() * 3); // 5-7
  } else {
    fulfillDays = 2 + Math.floor(Math.random() * 3); // 2-4
  }
  // Premium contracts have 1.5× penalty for failure (high stakes).
  const basePenalty = Math.round(totalRevenue * (0.3 + Math.random() * 0.3));
  const penaltyForFailure = isPremium ? Math.round(basePenalty * 1.5) : basePenalty;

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
    isPremium: isOnboarding ? false : isPremium,
    isUrgent,
    isOnboarding,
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
