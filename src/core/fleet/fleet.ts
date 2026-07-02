import type { GameState, Shipment, TransportModeType, Vehicle } from '@/core/types';

export function countByType(vehicles: Vehicle[], type: TransportModeType): number {
  let n = 0;
  for (const v of vehicles) if (v.type === type) n += 1;
  return n;
}

/** Number of shipments of a given mode currently in transit. */
export function countInflightForMode(
  shipments: Shipment[],
  mode: TransportModeType,
): number {
  let n = 0;
  for (const sh of shipments) {
    if (sh.status !== 'in-transit') continue;
    // Procurement uses the supplier's vehicle, not ours.
    if (sh.purpose === 'procurement') continue;
    if (sh.mode !== mode) continue;
    n += 1;
  }
  return n;
}

export function getFreeVehicleCount(
  state: Pick<GameState, 'vehicles' | 'shipments'>,
  mode: TransportModeType,
): number {
  const total = countByType(state.vehicles, mode);
  const used = countInflightForMode(state.shipments, mode);
  return Math.max(0, total - used);
}

/** Pick an idle vehicle of the given mode that can carry cargoTons. */
export function pickFreeVehicle(
  state: Pick<GameState, 'vehicles' | 'shipments'>,
  mode: TransportModeType,
  cargoTons: number,
): Vehicle | null {
  const inflight = new Set(
    state.shipments
      .filter((sh) => sh.status === 'in-transit' && sh.purpose !== 'procurement')
      .map((sh) => sh.id),
  );
  // Best-fit: prefer vehicle with smallest capacity ≥ cargoTons and highest condition.
  const candidates = state.vehicles
    .filter((v) => v.type === mode)
    .filter((v) => v.capacityTons >= cargoTons)
    .filter((v) => !v.shipmentId || !inflight.has(v.shipmentId));
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const cap = a.capacityTons - b.capacityTons;
    if (cap !== 0) return cap;
    return b.conditionPct - a.conditionPct;
  });
  return candidates[0] ?? null;
}

export function getFleetValue(vehicles: Vehicle[]): number {
  let total = 0;
  for (const v of vehicles) {
    total += Math.round(v.purchasePrice * (v.conditionPct / 100));
  }
  return total;
}

/** Wear amount applied to a vehicle on arrival. 1-3 percent per trip. */
export function rollWear(): number {
  return 1 + Math.floor(Math.random() * 3);
}

/** Probability of an in-route breakdown for a low-condition vehicle. */
export function breakdownChance(conditionPct: number): number {
  if (conditionPct >= 30) return 0;
  // 30% → 0, 0% → ~0.30 — linear ramp under the threshold.
  return Math.min(0.3, (30 - conditionPct) / 100);
}

/** Extra delay in hours when a breakdown rolls. 24-72h. */
export function rollBreakdownDelayHours(): number {
  return 24 + Math.floor(Math.random() * 49);
}

/** One-off repair cost when breakdown happens (5% of purchasePrice). */
export function breakdownCost(purchasePrice: number): number {
  return Math.round(purchasePrice * 0.05);
}
