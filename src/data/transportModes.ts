import type { TransportMode, TransportModeType } from '@/core/types';

export const TRANSPORT_MODES: Record<TransportModeType, TransportMode> = {
  truck: {
    type: 'truck',
    speed: 60,
    costPerKmTon: 8,
    capacityTons: 20,
    fixedCost: 5_000,
    reliability: 0.92,
  },
  rail: {
    type: 'rail',
    speed: 50,
    // D.1 tuning: ×0.5 so rail/sea are economically viable on long hauls.
    costPerKmTon: 1.5,
    capacityTons: 60,
    fixedCost: 15_000,
    reliability: 0.95,
  },
  sea: {
    type: 'sea',
    speed: 30,
    // D.1 tuning: ×0.5 to reward patient long-distance shipping via sea.
    costPerKmTon: 0.75,
    capacityTons: 200,
    fixedCost: 50_000,
    reliability: 0.88,
  },
};

export const TRANSPORT_ICONS: Record<TransportModeType, string> = {
  truck: '🚛',
  rail: '🚂',
  sea: '🚢',
};
