import { nanoid } from 'nanoid';
import type { PlacedObject, Warehouse, WarehouseTileType } from '@/core/types';
import { WAREHOUSE_GRID_H, WAREHOUSE_GRID_W } from '@/data/balance';

function emptyTiles(): WarehouseTileType[][] {
  const rows: WarehouseTileType[][] = [];
  for (let y = 0; y < WAREHOUSE_GRID_H; y++) {
    const row: WarehouseTileType[] = [];
    for (let x = 0; x < WAREHOUSE_GRID_W; x++) row.push('empty');
    rows.push(row);
  }
  return rows;
}

function rack(x: number, y: number): PlacedObject {
  return {
    id: nanoid(8),
    type: 'rack',
    position: { x, y },
    rotation: 0,
    storedPallets: 0,
  };
}

export function createStarterWarehouse(): Warehouse {
  const objects: PlacedObject[] = [
    // 5 racks — left-top cluster
    rack(3, 3),
    rack(3, 6),
    rack(3, 9),
    rack(5, 3),
    rack(5, 6),
    // 1 dock — bottom-right (2x2 footprint starting at 17,12)
    {
      id: nanoid(8),
      type: 'dock',
      position: { x: 17, y: 12 },
      rotation: 0,
      storedPallets: 0,
    },
  ];

  return {
    id: nanoid(8),
    name: 'Главный склад в Москве',
    city: 'moscow',
    gridWidth: WAREHOUSE_GRID_W,
    gridHeight: WAREHOUSE_GRID_H,
    tiles: emptyTiles(),
    objects,
    monthlyRent: 80_000,
  };
}
