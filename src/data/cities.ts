import type { CityNode } from '@/core/types';
import { latLonToMap } from '@/core/routing/mapProjection';

// City pixel positions are computed from real (lat, lon) via the same EDCP
// projection the background SVG uses — see mapProjection.ts. Single source of
// truth: edit lat/lon, the dot moves accordingly.
type CityDef = Omit<CityNode, 'mapX' | 'mapY'>;

const CITY_DEFS: CityDef[] = [
  {
    id: 'moscow',
    name: 'Москва',
    nameEn: 'Moscow',
    lat: 55.75,
    lon: 37.62,
    demandMultiplier: 3.0,
    riskLevel: 0.1,
    hasRail: true,
    hasPort: false,
    isPlayerHub: true,
  },
  {
    id: 'spb',
    name: 'Санкт-Петербург',
    nameEn: 'St. Petersburg',
    lat: 59.93,
    lon: 30.31,
    demandMultiplier: 2.0,
    riskLevel: 0.15,
    hasRail: true,
    hasPort: true,
    isPlayerHub: false,
  },
  {
    id: 'yekaterinburg',
    name: 'Екатеринбург',
    nameEn: 'Yekaterinburg',
    lat: 56.84,
    lon: 60.61,
    demandMultiplier: 1.3,
    riskLevel: 0.2,
    hasRail: true,
    hasPort: false,
    isPlayerHub: false,
  },
  {
    id: 'novosibirsk',
    name: 'Новосибирск',
    nameEn: 'Novosibirsk',
    lat: 55.03,
    lon: 82.92,
    demandMultiplier: 1.2,
    riskLevel: 0.25,
    hasRail: true,
    hasPort: false,
    isPlayerHub: false,
  },
  {
    id: 'kazan',
    name: 'Казань',
    nameEn: 'Kazan',
    lat: 55.79,
    lon: 49.12,
    demandMultiplier: 1.1,
    riskLevel: 0.15,
    hasRail: true,
    hasPort: false,
    isPlayerHub: false,
  },
  {
    id: 'rostov',
    name: 'Ростов-на-Дону',
    nameEn: 'Rostov-on-Don',
    lat: 47.22,
    lon: 39.72,
    demandMultiplier: 1.0,
    riskLevel: 0.2,
    hasRail: true,
    hasPort: false,
    isPlayerHub: false,
  },
  {
    id: 'kaliningrad',
    name: 'Калининград',
    nameEn: 'Kaliningrad',
    lat: 54.71,
    lon: 20.51,
    demandMultiplier: 0.8,
    riskLevel: 0.45,
    hasRail: false,
    hasPort: true,
    isPlayerHub: false,
  },
  {
    id: 'vladivostok',
    name: 'Владивосток',
    nameEn: 'Vladivostok',
    lat: 43.13,
    lon: 131.91,
    demandMultiplier: 0.9,
    riskLevel: 0.3,
    hasRail: true,
    hasPort: true,
    isPlayerHub: false,
  },
];

export const CITIES: CityNode[] = CITY_DEFS.map((c) => {
  const { x, y } = latLonToMap(c.lat, c.lon);
  return { ...c, mapX: x, mapY: y };
});

export function findCity(id: string): CityNode | undefined {
  return CITIES.find((c) => c.id === id);
}

export const PLAYER_HUB_CITY_ID = 'moscow';
