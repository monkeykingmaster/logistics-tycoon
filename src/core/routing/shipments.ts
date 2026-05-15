import { nanoid } from 'nanoid';
import { TRANSPORT_MODES } from '@/data/transportModes';
import type { Route, Shipment, TransportModeType } from '@/core/types';

export function calculateShipmentCost(
  route: Route,
  mode: TransportModeType,
  cargoTons: number,
): number {
  const m = TRANSPORT_MODES[mode];
  return Math.round(m.fixedCost + m.costPerKmTon * route.distanceKm * cargoTons);
}

/** Game-hours required for the trip. */
export function calculateShipmentDuration(route: Route, mode: TransportModeType): number {
  const m = TRANSPORT_MODES[mode];
  return Math.ceil(route.distanceKm / m.speed);
}

export function createShipment(
  route: Route,
  mode: TransportModeType,
  cargoTons: number,
  currentGameTime: Date,
  cargoDescription: string,
): Shipment {
  const duration = calculateShipmentDuration(route, mode);
  const arrivalTime = new Date(currentGameTime.getTime() + duration * 60 * 60 * 1000);
  return {
    id: nanoid(8),
    fromCityId: route.fromCityId,
    toCityId: route.toCityId,
    routeId: route.id,
    mode,
    cargoTons,
    cargoDescription,
    departureTime: currentGameTime.toISOString(),
    arrivalTime: arrivalTime.toISOString(),
    status: 'in-transit',
    cost: calculateShipmentCost(route, mode, cargoTons),
  };
}

/** 0..1 progress along the trip. */
export function getShipmentProgress(shipment: Shipment, currentGameTime: Date): number {
  const dep = new Date(shipment.departureTime).getTime();
  const arr = new Date(shipment.arrivalTime).getTime();
  const span = arr - dep;
  if (span <= 0) return 1;
  return Math.max(0, Math.min(1, (currentGameTime.getTime() - dep) / span));
}

export function isShipmentDue(shipment: Shipment, currentGameTime: Date): boolean {
  return shipment.status === 'in-transit' && currentGameTime.getTime() >= new Date(shipment.arrivalTime).getTime();
}
