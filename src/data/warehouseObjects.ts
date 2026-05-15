import type { WarehouseObjectSpec, WarehouseObjectType } from '@/core/types';

export const OBJECT_SPECS: Record<WarehouseObjectType, WarehouseObjectSpec> = {
  rack: {
    type: 'rack',
    name: 'Стеллаж',
    size: { w: 1, h: 2 },
    cost: 50_000,
    capacity: 20,
    color: '#8B6F47',
    description: 'Хранит до 20 паллет. Базовый элемент склада.',
  },
  dock: {
    type: 'dock',
    name: 'Док разгрузки',
    size: { w: 2, h: 2 },
    cost: 200_000,
    capacity: 0,
    color: '#404040',
    description: 'Точка приёма фур. Без дока разгрузка невозможна.',
  },
};

export const ZONE_COSTS = {
  'zone-a': 1_000,
  'zone-b': 1_000,
  'zone-c': 1_000,
  wall: 5_000,
} as const;

export const ERASE_REFUND_RATIO = 0.5;

export const ZONE_COLORS = {
  'zone-a': '#E63946',
  'zone-b': '#FFD166',
  'zone-c': '#2B4570',
} as const;
