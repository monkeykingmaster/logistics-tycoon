import type {
  PlacedObject,
  Rotation,
  Warehouse,
  WarehouseObjectSpec,
} from '@/core/types';
import { OBJECT_SPECS } from '@/data/warehouseObjects';

/** Pure isometric forward projection. World space is centered at (0,0). */
export function gridToWorld(
  gridX: number,
  gridY: number,
  tileW: number,
  tileH: number,
): { x: number; y: number } {
  return {
    x: (gridX - gridY) * (tileW / 2),
    y: (gridX + gridY) * (tileH / 2),
  };
}

/** Pure isometric inverse projection. Returns float grid coordinates. */
export function worldToGrid(
  worldX: number,
  worldY: number,
  tileW: number,
  tileH: number,
): { x: number; y: number } {
  const halfW = tileW / 2;
  const halfH = tileH / 2;
  return {
    x: worldY / (2 * halfH) + worldX / (2 * halfW),
    y: worldY / (2 * halfH) - worldX / (2 * halfW),
  };
}

/** Snap floating grid coords to the nearest integer tile (rhombus-aware). */
export function floorGridCoord(
  gridXFloat: number,
  gridYFloat: number,
): { x: number; y: number } {
  return {
    x: Math.floor(gridXFloat),
    y: Math.floor(gridYFloat),
  };
}

/**
 * For a placed (or to-be-placed) object, list all tile coords it occupies,
 * respecting `size` and `rotation`. Rotation 90/270 swap w/h.
 */
export function getOccupiedTilesFor(
  spec: WarehouseObjectSpec,
  position: { x: number; y: number },
  rotation: Rotation,
): Array<{ x: number; y: number }> {
  const swapped = rotation === 90 || rotation === 270;
  const w = swapped ? spec.size.h : spec.size.w;
  const h = swapped ? spec.size.w : spec.size.h;
  const out: Array<{ x: number; y: number }> = [];
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      out.push({ x: position.x + dx, y: position.y + dy });
    }
  }
  return out;
}

export function getOccupiedTiles(obj: PlacedObject): Array<{ x: number; y: number }> {
  return getOccupiedTilesFor(OBJECT_SPECS[obj.type], obj.position, obj.rotation);
}

/** Find the placed object occupying a given tile, or null. */
export function isTileOccupied(
  warehouse: Warehouse,
  x: number,
  y: number,
): PlacedObject | null {
  for (const obj of warehouse.objects) {
    const tiles = getOccupiedTiles(obj);
    for (const t of tiles) {
      if (t.x === x && t.y === y) return obj;
    }
  }
  return null;
}

export function isInBounds(warehouse: Warehouse, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < warehouse.gridWidth && y < warehouse.gridHeight;
}

/**
 * Validation for placing a new object. Caller still checks cash separately.
 * Object may sit on zone tiles but not on wall tiles or on other objects.
 *
 * Docks have an extra constraint: at least one of their footprint tiles must
 * touch the warehouse border (truck has to reach them from outside).
 */
export function canPlaceObject(
  warehouse: Warehouse,
  spec: WarehouseObjectSpec,
  position: { x: number; y: number },
  rotation: Rotation,
): boolean {
  const tiles = getOccupiedTilesFor(spec, position, rotation);
  let touchesEdge = false;
  for (const { x, y } of tiles) {
    if (!isInBounds(warehouse, x, y)) return false;
    const tileRow = warehouse.tiles[y];
    if (!tileRow) return false;
    if (tileRow[x] === 'wall') return false;
    if (isTileOccupied(warehouse, x, y)) return false;
    if (
      x === 0 ||
      y === 0 ||
      x === warehouse.gridWidth - 1 ||
      y === warehouse.gridHeight - 1
    ) {
      touchesEdge = true;
    }
  }
  if (spec.type === 'dock' && !touchesEdge) return false;
  return true;
}
