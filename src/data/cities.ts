import type { City } from '@/core/types';

export const CITIES: City[] = [
  { id: 'msk', name: 'Москва', lat: 55.75, lon: 37.62, demandMultiplier: 3.0, riskMultiplier: 1.0, isStart: true },
  { id: 'spb', name: 'Санкт-Петербург', lat: 59.93, lon: 30.31, demandMultiplier: 2.0, riskMultiplier: 1.0 },
  { id: 'ekb', name: 'Екатеринбург', lat: 56.84, lon: 60.61, demandMultiplier: 1.3, riskMultiplier: 1.0 },
  { id: 'nsk', name: 'Новосибирск', lat: 55.03, lon: 82.92, demandMultiplier: 1.2, riskMultiplier: 1.1 },
  { id: 'kzn', name: 'Казань', lat: 55.79, lon: 49.12, demandMultiplier: 1.1, riskMultiplier: 1.0 },
  { id: 'rnd', name: 'Ростов-на-Дону', lat: 47.22, lon: 39.72, demandMultiplier: 1.0, riskMultiplier: 1.1 },
  { id: 'kgd', name: 'Калининград', lat: 54.71, lon: 20.51, demandMultiplier: 0.8, riskMultiplier: 1.5 },
  { id: 'vvo', name: 'Владивосток', lat: 43.13, lon: 131.91, demandMultiplier: 0.9, riskMultiplier: 1.3 },
];
