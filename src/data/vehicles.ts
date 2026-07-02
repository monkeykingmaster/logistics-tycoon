import { nanoid } from 'nanoid';
import { TRANSPORT_MODES } from '@/data/transportModes';
import type { TransportModeType, Vehicle } from '@/core/types';

export interface VehicleClassDef {
  type: TransportModeType;
  capacityTons: number;
  /** purchase price, ₽ */
  purchasePrice: number;
  /** displayed emoji */
  emoji: string;
}

export const VEHICLE_CLASSES: Record<TransportModeType, VehicleClassDef> = {
  truck: {
    type: 'truck',
    capacityTons: TRANSPORT_MODES.truck.capacityTons,
    purchasePrice: 800_000,
    emoji: '🚛',
  },
  rail: {
    type: 'rail',
    capacityTons: TRANSPORT_MODES.rail.capacityTons,
    purchasePrice: 1_800_000,
    emoji: '🚂',
  },
  sea: {
    type: 'sea',
    capacityTons: TRANSPORT_MODES.sea.capacityTons,
    purchasePrice: 4_500_000,
    emoji: '🚢',
  },
};

export function createVehicle(type: TransportModeType, homeWarehouseId: string): Vehicle {
  const def = VEHICLE_CLASSES[type];
  return {
    id: nanoid(8),
    type,
    capacityTons: def.capacityTons,
    homeWarehouseId,
    status: 'idle',
    conditionPct: 100,
    purchasePrice: def.purchasePrice,
  };
}

export function createStarterVehicles(homeWarehouseId: string): Vehicle[] {
  return [createVehicle('truck', homeWarehouseId)];
}
