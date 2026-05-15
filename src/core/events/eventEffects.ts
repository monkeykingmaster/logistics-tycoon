import type {
  ActiveEffect,
  EffectTarget,
  EventTemplate,
  GameState,
  Product,
  Supplier,
} from '@/core/types';
import { ROUTES } from '@/data/routes';
import { SUPPLIERS } from '@/data/suppliers';
import { calculateSeverityModifier } from './eventScheduler';

/**
 * Expand runtime-deferred targets. EVENT_TEMPLATES leave `ids: []` plus
 * a `routesToCity` hint for "all routes touching X" — resolve them here.
 */
export function expandTarget(target: EffectTarget): EffectTarget {
  if (target.type === 'route' && target.routesToCity && target.routesToCity.length > 0) {
    const expanded = new Set<string>(target.ids ?? []);
    for (const r of ROUTES) {
      if (
        target.routesToCity.includes(r.fromCityId) ||
        target.routesToCity.includes(r.toCityId)
      ) {
        expanded.add(r.id);
      }
    }
    return { ...target, ids: [...expanded] };
  }
  // For warehouse with routesToCity, ids stays empty (filled at runtime
  // because warehouse ids are not stable). Keep the hint for the
  // capacity getter to match by `city`.
  return target;
}

/** Pick a random supplier for an effect that targets a "random supplier" choice. */
export function randomSupplierId(): string {
  const i = Math.floor(Math.random() * SUPPLIERS.length);
  return SUPPLIERS[i]?.id ?? 'sup-moscow';
}

// --- Selectors used by store/UI to read active modifiers ---

export function getPriceMultiplier(
  effects: ActiveEffect[],
  product: Product,
  supplier: Supplier,
): number {
  let m = 1;
  for (const e of effects) {
    if (e.type !== 'price_increase') continue;
    const t = e.target;
    if (t.type === 'category' && t.ids?.includes(product.category)) m *= 1 + e.magnitude;
    else if (t.type === 'product' && t.ids?.includes(product.id)) m *= 1 + e.magnitude;
    else if (t.type === 'supplier' && t.ids?.includes(supplier.id)) m *= 1 + e.magnitude;
    else if (t.type === 'all') m *= 1 + e.magnitude;
  }
  return m;
}

export function getRouteTimeMultiplier(effects: ActiveEffect[], routeId: string): number {
  let m = 1;
  for (const e of effects) {
    if (e.type !== 'route_delay') continue;
    if (e.target.type !== 'route' || !e.target.ids?.includes(routeId)) continue;
    m *= 1 + e.magnitude;
  }
  return m;
}

export function isRouteBlocked(effects: ActiveEffect[], routeId: string): boolean {
  return effects.some(
    (e) =>
      e.type === 'route_block' &&
      e.target.type === 'route' &&
      (e.target.ids?.includes(routeId) ?? false),
  );
}

export function getSupplierLeadTimeBonus(effects: ActiveEffect[], supplierId: string): number {
  let bonus = 0;
  for (const e of effects) {
    if (e.type !== 'supplier_delay') continue;
    if (e.target.type !== 'supplier') continue;
    if (e.target.ids?.includes(supplierId)) bonus += e.magnitude;
  }
  return bonus;
}

export function getSupplierReliabilityPenalty(
  effects: ActiveEffect[],
  supplierId: string,
): number {
  let p = 0;
  for (const e of effects) {
    if (e.type !== 'reliability_drop') continue;
    const t = e.target;
    if (t.type === 'supplier' && t.ids?.includes(supplierId)) p += e.magnitude;
    else if (t.type === 'all') p += e.magnitude;
  }
  return Math.min(1, p);
}

/**
 * Warehouse capacity multiplier. The capacity_loss effect targets warehouses
 * either by id (`target.ids`) or by hint city (`routesToCity`). The store
 * passes the warehouse's id and city so this helper can match either.
 */
export function getWarehouseCapacityMultiplier(
  effects: ActiveEffect[],
  warehouseId: string,
  warehouseCity: string,
): number {
  let m = 1;
  for (const e of effects) {
    if (e.type !== 'capacity_loss') continue;
    const t = e.target;
    const matchesById = t.ids?.includes(warehouseId);
    const matchesByCity = t.routesToCity?.includes(warehouseCity);
    if (matchesById || matchesByCity) m *= 1 - e.magnitude;
  }
  return Math.max(0.05, m);
}

export function getDemandSpike(effects: ActiveEffect[], category: 'A' | 'B' | 'C'): number {
  let m = 1;
  for (const e of effects) {
    if (e.type !== 'demand_spike') continue;
    if (e.target.type !== 'category' || !e.target.ids?.includes(category)) continue;
    m *= e.magnitude;
  }
  return m;
}

/** Effects whose endDate has passed. */
export function dueExpiredEffects(effects: ActiveEffect[], now: Date): ActiveEffect[] {
  return effects.filter((e) => new Date(e.endDate).getTime() <= now.getTime());
}

/** Pretty label for an active effect (UI). */
export function describeEffect(e: ActiveEffect): string {
  const pct = Math.round(e.magnitude * 100);
  switch (e.type) {
    case 'price_increase':
      return `Цены +${pct}%`;
    case 'route_block':
      return 'Маршрут заблокирован';
    case 'route_delay':
      return `Маршрут +${pct}% времени`;
    case 'supplier_delay':
      return `Поставщик +${e.magnitude} дн`;
    case 'reliability_drop':
      return `Надёжность −${pct}%`;
    case 'capacity_loss':
      return `Вместимость −${pct}%`;
    case 'demand_spike':
      return `Спрос ×${e.magnitude.toFixed(1)}`;
    case 'instant_cost':
      return `Разовый расход`;
    case 'instant_revenue':
      return `Разовый доход`;
    default:
      return e.type;
  }
}

export function calculateAppliedMagnitude(
  template: EventTemplate,
  effectIndex: number,
  state: Pick<GameState, 'cash' | 'assets' | 'warehouses'>,
): number {
  const eff = template.effects[effectIndex];
  if (!eff) return 0;
  const sev = calculateSeverityModifier(state);
  if (eff.type === 'instant_cost' || eff.type === 'price_increase') {
    return eff.magnitude * sev;
  }
  return eff.magnitude;
}
