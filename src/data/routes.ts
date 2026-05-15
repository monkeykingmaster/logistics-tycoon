import { CITIES } from './cities';
import { calculateRoadDistance, haversineDistance } from '@/core/routing/distance';
import type { Route, TransportModeType } from '@/core/types';

function modesFor(aId: string, bId: string, aHasRail: boolean, bHasRail: boolean): TransportModeType[] {
  const modes: TransportModeType[] = [];

  // Truck on every land-connected route except Kaliningrad ↔ Vladivostok
  // (multiple international borders make it unrealistic for the MVP).
  const isKgdVvo =
    (aId === 'kaliningrad' && bId === 'vladivostok') ||
    (aId === 'vladivostok' && bId === 'kaliningrad');
  if (!isKgdVvo) modes.push('truck');

  // Rail if both endpoints are wired into the rail network
  if (aHasRail && bHasRail) modes.push('rail');

  // Sea limited to Kaliningrad ↔ St. Petersburg (Baltic coastal)
  const isKgdSpb =
    (aId === 'kaliningrad' && bId === 'spb') ||
    (aId === 'spb' && bId === 'kaliningrad');
  if (isKgdSpb) modes.push('sea');

  return modes;
}

function generateRoutes(): Route[] {
  const routes: Route[] = [];
  // Inter-city routes
  for (let i = 0; i < CITIES.length; i++) {
    for (let j = i + 1; j < CITIES.length; j++) {
      const a = CITIES[i]!;
      const b = CITIES[j]!;
      const dist = calculateRoadDistance(haversineDistance(a.lat, a.lon, b.lat, b.lon));
      routes.push({
        id: `${a.id}-${b.id}`,
        fromCityId: a.id,
        toCityId: b.id,
        distanceKm: Math.round(dist),
        availableModes: modesFor(a.id, b.id, a.hasRail, b.hasRail),
      });
    }
  }
  // Self-routes: 0 km, truck only. Lets in-city procurement work
  // (e.g. sup-moscow → Moscow warehouse) without special-casing in the store.
  for (const c of CITIES) {
    routes.push({
      id: `${c.id}-${c.id}`,
      fromCityId: c.id,
      toCityId: c.id,
      distanceKm: 0,
      availableModes: ['truck'],
    });
  }
  return routes;
}

export const ROUTES: Route[] = generateRoutes();

export function findRoute(fromId: string, toId: string): Route | undefined {
  return ROUTES.find(
    (r) =>
      (r.fromCityId === fromId && r.toCityId === toId) ||
      (r.fromCityId === toId && r.toCityId === fromId),
  );
}

export function findRouteById(id: string): Route | undefined {
  return ROUTES.find((r) => r.id === id);
}

export function routesFromCity(cityId: string): Route[] {
  return ROUTES.filter((r) => r.fromCityId === cityId || r.toCityId === cityId);
}
