import { nanoid } from 'nanoid';
import { TRANSPORT_MODES } from '@/data/transportModes';
import type {
  CargoItem,
  Route,
  Shipment,
  ShipmentPurpose,
  TransportModeType,
} from '@/core/types';

/** Self-route (same fromCity/toCity) constants — in-city moves cost a flat fee
 *  and take a fixed handover window. Without this, intra-city procurement was
 *  free and arrived instantly, which broke supply-chain tension. */
export const SELF_ROUTE_FLAT_COST = 1500;
export const SELF_ROUTE_TRANSIT_HOURS = 6;

function isSelfRoute(route: Route): boolean {
  return route.fromCityId === route.toCityId;
}

export function calculateShipmentCost(
  route: Route,
  mode: TransportModeType,
  cargoTons: number,
): number {
  if (isSelfRoute(route)) return SELF_ROUTE_FLAT_COST;
  const m = TRANSPORT_MODES[mode];
  return Math.round(m.fixedCost + m.costPerKmTon * route.distanceKm * cargoTons);
}

/** Game-hours required for the trip. */
export function calculateShipmentDuration(route: Route, mode: TransportModeType): number {
  if (isSelfRoute(route)) return SELF_ROUTE_TRANSIT_HOURS;
  const m = TRANSPORT_MODES[mode];
  return Math.ceil(route.distanceKm / m.speed);
}

export interface CreateShipmentParams {
  route: Route;
  mode: TransportModeType;
  cargoTons: number;
  currentGameTime: Date;
  cargoDescription: string;
  cargo?: CargoItem[];
  purpose?: ShipmentPurpose;
  relatedOrderId?: string;
  destinationWarehouseId?: string;
  /** Override fromCityId (e.g. shipment goes from warehouse city, not route from) */
  fromCityId?: string;
  /** Override toCityId */
  toCityId?: string;
  /** Pre-transit processing time added to arrival (supplier lead time, customs etc.) */
  processingDays?: number;
}

export function createShipment(params: CreateShipmentParams): Shipment {
  const {
    route,
    mode,
    cargoTons,
    currentGameTime,
    cargoDescription,
    cargo,
    purpose,
    relatedOrderId,
    destinationWarehouseId,
    fromCityId,
    toCityId,
    processingDays = 0,
  } = params;
  const transitHours = calculateShipmentDuration(route, mode);
  const processingHours = Math.max(0, processingDays) * 24;
  const arrivalTime = new Date(
    currentGameTime.getTime() + (transitHours + processingHours) * 60 * 60 * 1000,
  );
  return {
    id: nanoid(8),
    fromCityId: fromCityId ?? route.fromCityId,
    toCityId: toCityId ?? route.toCityId,
    routeId: route.id,
    mode,
    cargoTons,
    cargoDescription,
    cargo: cargo ?? [],
    purpose: purpose ?? 'manual',
    relatedOrderId,
    destinationWarehouseId,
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
