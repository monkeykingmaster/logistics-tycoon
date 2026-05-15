import Phaser from 'phaser';
import { useGameStore } from '@/store/gameStore';
import {
  CAMERA_PAN_SPEED,
  CAMERA_ZOOM_MAX,
  CAMERA_ZOOM_MIN,
  TILE_HEIGHT,
  TILE_WIDTH,
} from '@/data/balance';
import { OBJECT_SPECS, ZONE_COLORS } from '@/data/warehouseObjects';
import { gridToWorld, worldToGrid } from '@/core/warehouse/grid';
import { canPlaceObject } from '@/core/warehouse/grid';
import type {
  BuildModeState,
  PlacedObject,
  Warehouse,
  WarehouseObjectType,
} from '@/core/types';

const FLOOR_FILL = 0xe8e4dc;
const FLOOR_STROKE = 0x000000;
const HOVER_TINT = 0xfff3a3;
const VALID_TINT = 0x52b788;
const INVALID_TINT = 0xe63946;

interface GhostState {
  container: Phaser.GameObjects.Container;
  baseColor: number;
}

/**
 * Isometric warehouse renderer. Owns no game state — subscribes to the store
 * and rebuilds the scene whenever the active warehouse or build mode changes.
 */
export class GameScene extends Phaser.Scene {
  private floorLayer!: Phaser.GameObjects.Container;
  private zoneLayer!: Phaser.GameObjects.Container;
  private objectLayer!: Phaser.GameObjects.Container;
  private overlayLayer!: Phaser.GameObjects.Container;

  private floorTiles = new Map<string, Phaser.GameObjects.Graphics>();
  private objectGfx = new Map<string, Phaser.GameObjects.Container>();
  private hoverTile: Phaser.GameObjects.Graphics | null = null;
  private hoverGridPos: { x: number; y: number } | null = null;
  private ghost: GhostState | null = null;

  private unsubWarehouse?: () => void;
  private unsubBuildMode?: () => void;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private centerWorld = { x: 0, y: 0 };

  constructor() {
    super('GameScene');
  }

  create() {
    this.cameras.main.setBackgroundColor('#FAF4E8');

    this.floorLayer = this.add.container(0, 0);
    this.zoneLayer = this.add.container(0, 0);
    this.objectLayer = this.add.container(0, 0);
    this.overlayLayer = this.add.container(0, 0);
    this.overlayLayer.setDepth(10_000);

    const state = useGameStore.getState();
    const wh = this.getActive(state);
    if (wh) this.renderWarehouse(wh);

    // Subscriptions
    this.unsubWarehouse = useGameStore.subscribe(
      (s) => ({ warehouses: s.warehouses, activeId: s.activeWarehouseId }),
      ({ warehouses, activeId }) => {
        const found = warehouses.find((w) => w.id === activeId);
        if (found) this.renderWarehouse(found);
      },
      {
        equalityFn: (a, b) => a.warehouses === b.warehouses && a.activeId === b.activeId,
      },
    );

    this.unsubBuildMode = useGameStore.subscribe(
      (s) => s.buildMode,
      (bm) => this.handleBuildModeChange(bm),
      { equalityFn: (a, b) => a.isActive === b.isActive && a.selectedTool === b.selectedTool },
    );

    // Camera controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys('W,A,S,D') as typeof this.wasd;
    }
    this.cameras.main.setBounds(-2000, -2000, 6000, 6000);

    // Center camera on warehouse middle
    if (wh) this.centerCameraOn(wh);

    // Wheel zoom
    this.input.on(
      'wheel',
      (
        _pointer: Phaser.Input.Pointer,
        _objects: unknown,
        _dx: number,
        deltaY: number,
      ) => {
        const newZoom = Phaser.Math.Clamp(
          this.cameras.main.zoom - deltaY * 0.001,
          CAMERA_ZOOM_MIN,
          CAMERA_ZOOM_MAX,
        );
        this.cameras.main.setZoom(newZoom);
      },
    );

    // Pointer move → hover
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) =>
      this.handlePointer(pointer),
    );

    // Click → action
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) =>
      this.handleClick(pointer),
    );

    this.events.on(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.scale.on('resize', this.onResize, this);
  }

  override update(_time: number, delta: number) {
    const dt = delta / 16.67; // normalize to 60fps frames
    if (!this.cursors || !this.wasd) return;
    const cam = this.cameras.main;
    const pan = CAMERA_PAN_SPEED * dt;
    if (this.cursors.left?.isDown || this.wasd.A.isDown) cam.scrollX -= pan;
    if (this.cursors.right?.isDown || this.wasd.D.isDown) cam.scrollX += pan;
    if (this.cursors.up?.isDown || this.wasd.W.isDown) cam.scrollY -= pan;
    if (this.cursors.down?.isDown || this.wasd.S.isDown) cam.scrollY += pan;
  }

  // ---- rendering ----

  private renderWarehouse(wh: Warehouse) {
    this.floorTiles.clear();
    this.floorLayer.removeAll(true);
    this.zoneLayer.removeAll(true);
    this.objectLayer.removeAll(true);
    this.objectGfx.clear();

    // Floor + zones
    for (let y = 0; y < wh.gridHeight; y++) {
      for (let x = 0; x < wh.gridWidth; x++) {
        const tile = this.makeFloorTile(x, y);
        this.floorLayer.add(tile);
        this.floorTiles.set(`${x},${y}`, tile);

        const row = wh.tiles[y];
        const tileType = row?.[x];
        if (tileType === 'wall') {
          this.drawWall(x, y);
        } else if (tileType === 'zone-a' || tileType === 'zone-b' || tileType === 'zone-c') {
          this.drawZone(x, y, tileType);
        }
      }
    }

    // Objects
    for (const obj of wh.objects) {
      this.spawnObject(obj);
    }
  }

  private makeFloorTile(x: number, y: number): Phaser.GameObjects.Graphics {
    const { x: wx, y: wy } = gridToWorld(x, y, TILE_WIDTH, TILE_HEIGHT);
    const g = this.add.graphics();
    g.fillStyle(FLOOR_FILL, 1);
    g.lineStyle(1, FLOOR_STROKE, 0.08);
    this.drawDiamond(g, 0, 0, TILE_WIDTH, TILE_HEIGHT, true, true);
    g.setPosition(wx, wy);
    return g;
  }

  private drawZone(x: number, y: number, kind: 'zone-a' | 'zone-b' | 'zone-c') {
    const { x: wx, y: wy } = gridToWorld(x, y, TILE_WIDTH, TILE_HEIGHT);
    const hex = parseInt(ZONE_COLORS[kind].slice(1), 16);
    const g = this.add.graphics();
    g.fillStyle(hex, 0.22);
    this.drawDiamond(g, 0, 0, TILE_WIDTH, TILE_HEIGHT, true, false);
    g.setPosition(wx, wy);
    this.zoneLayer.add(g);
  }

  private drawWall(x: number, y: number) {
    const { x: wx, y: wy } = gridToWorld(x, y, TILE_WIDTH, TILE_HEIGHT);
    const g = this.add.graphics();
    g.lineStyle(2, 0x1a1a1a, 0.9);
    // outline only
    g.beginPath();
    g.moveTo(0, -TILE_HEIGHT / 2);
    g.lineTo(TILE_WIDTH / 2, 0);
    g.lineTo(0, TILE_HEIGHT / 2);
    g.lineTo(-TILE_WIDTH / 2, 0);
    g.closePath();
    g.strokePath();
    g.setPosition(wx, wy);
    this.zoneLayer.add(g);
  }

  private spawnObject(obj: PlacedObject) {
    const spec = OBJECT_SPECS[obj.type];
    const container = this.add.container(0, 0);
    const { x: wx, y: wy } = gridToWorld(obj.position.x, obj.position.y, TILE_WIDTH, TILE_HEIGHT);
    container.setPosition(wx, wy);
    container.setDepth(obj.position.x + obj.position.y + spec.size.w + spec.size.h);

    if (obj.type === 'rack') {
      // Show per-rack fill proportional to overall warehouse utilization
      const wh = this.getActive(useGameStore.getState());
      let utilization = 0;
      if (wh) {
        const total = wh.objects.filter((o) => o.type === 'rack').length * spec.capacity;
        if (total > 0) {
          let used = 0;
          for (const item of wh.inventory) used += item.quantity;
          // Convert units → pallet-equivalents and clamp to rack capacity
          // (kept rough; CapacityBar shows the precise utilisation)
          const usedPallets = used > 0 ? Math.min(total, Math.ceil(used / 500)) : 0;
          utilization = usedPallets / total;
        }
      }
      const fillUnits = Math.round(utilization * spec.capacity);
      this.drawRack(container, fillUnits, spec.capacity);
    } else if (obj.type === 'dock') {
      this.drawDock(container);
    }

    // Subtle pop-in
    container.setScale(0.5);
    this.tweens.add({
      targets: container,
      scale: 1,
      duration: 200,
      ease: 'Back.easeOut',
    });

    container.setData('objectId', obj.id);
    this.objectLayer.add(container);
    this.objectGfx.set(obj.id, container);
  }

  private drawRack(container: Phaser.GameObjects.Container, stored: number, total: number) {
    // 1×2 footprint: occupies 1 tile wide (x dir) and 2 tiles deep (y dir).
    // We render a parallelepiped centered on tile (0,0) but extending into y=1.
    const g = this.add.graphics();

    // Top deck — two-tile diamond
    const w = TILE_WIDTH;
    const h = TILE_HEIGHT;
    // Top deck corners (diamond covering 1×2 tiles in iso):
    // top:    (0, -h/2)
    // right:  (w/2,  0)
    // bottom: (0,    h*1.5)  // because 1×2 deep
    // left:   (-w/2, h)
    const topDeck = [
      { x: 0, y: -h / 2 },
      { x: w / 2, y: 0 },
      { x: 0, y: h * 1.5 },
      { x: -w / 2, y: h },
    ];
    const liftY = -h; // visual rack height

    // Left face (x: 0 → -w/2)
    g.fillStyle(0x4f3f2a, 1);
    g.beginPath();
    g.moveTo(0, h * 1.5);
    g.lineTo(-w / 2, h);
    g.lineTo(-w / 2, h + liftY);
    g.lineTo(0, h * 1.5 + liftY);
    g.closePath();
    g.fillPath();

    // Right face
    g.fillStyle(0x6b5538, 1);
    g.beginPath();
    g.moveTo(0, h * 1.5);
    g.lineTo(w / 2, h);
    g.lineTo(w / 2, h + liftY);
    g.lineTo(0, h * 1.5 + liftY);
    g.closePath();
    g.fillPath();

    // Top deck
    g.fillStyle(0x8b6f47, 1);
    g.beginPath();
    g.moveTo(topDeck[0]!.x, topDeck[0]!.y + liftY);
    for (let i = 1; i < topDeck.length; i++) {
      g.lineTo(topDeck[i]!.x, topDeck[i]!.y + liftY);
    }
    g.closePath();
    g.fillPath();

    // Outline
    g.lineStyle(1, 0x2b1d10, 0.6);
    g.strokePath();

    container.add(g);

    // Pallets on top: 4×5 grid, orange. Number = stored/total * 20.
    const pallets = Math.round((stored / Math.max(1, total)) * 20);
    if (pallets > 0) {
      const palletGfx = this.add.graphics();
      palletGfx.fillStyle(0xff8b3d, 1);
      palletGfx.lineStyle(1, 0xb45a1a, 0.7);
      // Layout: 5 cols across iso width, 4 rows across iso depth (×2 tiles).
      const cols = 5;
      const rows = 4;
      const padX = w * 0.16;
      const padY = h * 0.18;
      const availW = w - padX * 2;
      const availH = h * 2 - padY * 2;
      const cellW = availW / cols;
      const cellH = availH / rows;
      for (let i = 0; i < pallets && i < cols * rows; i++) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        // Iso-space placement: top deck spans diamond. We translate via uv→iso.
        const u = (c + 0.5) / cols; // 0..1 along width
        const v = (r + 0.5) / rows; // 0..1 along depth
        // Map (u,v) to top diamond local coords
        const lx = (u - 0.5) * w; // unused direct
        const ly = -h / 2 + v * h * 2;
        // Use iso skew: each unit u shifts (w/2, h/2 relative to depth), each v shifts (-w/2, h/2)
        const isoX = (u - 0.5) * w - (v - 0.5) * 0; // simplified: pallets sit on diamond center axis
        const isoY = ly + liftY;
        palletGfx.fillRect(isoX - cellW * 0.35 + lx * 0, isoY - cellH * 0.35, cellW * 0.7, cellH * 0.65);
        palletGfx.strokeRect(isoX - cellW * 0.35 + lx * 0, isoY - cellH * 0.35, cellW * 0.7, cellH * 0.65);
      }
      container.add(palletGfx);
    }
  }

  private drawDock(container: Phaser.GameObjects.Container) {
    // 2×2 footprint
    const w = TILE_WIDTH;
    const h = TILE_HEIGHT;
    // Diamond covering 2×2 in iso:
    // top:    (0, -h/2)
    // right:  (w, h/2)
    // bottom: (0, h*1.5)
    // left:   (-w, h/2)
    const g = this.add.graphics();
    g.fillStyle(0x404040, 1);
    g.beginPath();
    g.moveTo(0, -h / 2);
    g.lineTo(w, h / 2);
    g.lineTo(0, h * 1.5);
    g.lineTo(-w, h / 2);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, 0x000000, 0.5);
    g.strokePath();

    // Yellow edge stripes along left & right edges
    g.lineStyle(4, 0xffd166, 1);
    g.beginPath();
    g.moveTo(0, -h / 2 + 6);
    g.lineTo(w - 6, h / 2);
    g.moveTo(0, -h / 2 + 6);
    g.lineTo(-w + 6, h / 2);
    g.strokePath();

    // Arrow indicating inbound
    g.fillStyle(0xffd166, 1);
    g.beginPath();
    g.moveTo(0, h * 0.35);
    g.lineTo(-12, h * 0.65);
    g.lineTo(12, h * 0.65);
    g.closePath();
    g.fillPath();

    container.add(g);
  }

  private drawDiamond(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    w: number,
    h: number,
    fill: boolean,
    stroke: boolean,
  ) {
    g.beginPath();
    g.moveTo(cx, cy - h / 2);
    g.lineTo(cx + w / 2, cy);
    g.lineTo(cx, cy + h / 2);
    g.lineTo(cx - w / 2, cy);
    g.closePath();
    if (fill) g.fillPath();
    if (stroke) g.strokePath();
  }

  // ---- interaction ----

  private handlePointer(pointer: Phaser.Input.Pointer) {
    const wp = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const { x: gx, y: gy } = worldToGrid(wp.x, wp.y, TILE_WIDTH, TILE_HEIGHT);
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);

    const state = useGameStore.getState();
    const wh = this.getActive(state);
    if (!wh) return;

    const inBounds = ix >= 0 && iy >= 0 && ix < wh.gridWidth && iy < wh.gridHeight;
    if (!inBounds) {
      this.clearHover();
      this.updateGhost(null);
      return;
    }

    if (
      !this.hoverGridPos ||
      this.hoverGridPos.x !== ix ||
      this.hoverGridPos.y !== iy
    ) {
      this.hoverGridPos = { x: ix, y: iy };
      this.renderHover(ix, iy);
      this.updateGhost({ x: ix, y: iy });
    }
  }

  private renderHover(x: number, y: number) {
    this.clearHover();
    const { x: wx, y: wy } = gridToWorld(x, y, TILE_WIDTH, TILE_HEIGHT);
    const g = this.add.graphics();
    g.fillStyle(HOVER_TINT, 0.5);
    this.drawDiamond(g, 0, 0, TILE_WIDTH, TILE_HEIGHT, true, false);
    g.setPosition(wx, wy);
    g.setDepth(20_000);
    this.tweens.add({
      targets: g,
      alpha: 0.25,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });
    this.hoverTile = g;
    this.overlayLayer.add(g);
  }

  private clearHover() {
    if (this.hoverTile) {
      this.tweens.killTweensOf(this.hoverTile);
      this.hoverTile.destroy();
      this.hoverTile = null;
    }
    this.hoverGridPos = null;
  }

  private updateGhost(pos: { x: number; y: number } | null) {
    const state = useGameStore.getState();
    const tool = state.buildMode.selectedTool;
    const wh = this.getActive(state);
    if (!pos || !wh || !state.buildMode.isActive || (tool !== 'rack' && tool !== 'dock')) {
      this.destroyGhost();
      return;
    }
    const spec = OBJECT_SPECS[tool];
    // Always rebuild the ghost in the right color (Graphics has no tint)
    this.destroyGhost();
    const valid = canPlaceObject(wh, spec, pos, 0) && state.cash >= spec.cost;
    const color = valid ? VALID_TINT : INVALID_TINT;
    const c = this.add.container(0, 0);
    c.setDepth(15_000);
    this.overlayLayer.add(c);
    this.drawFootprint(c, spec.size.w, spec.size.h, color);
    const { x: wx, y: wy } = gridToWorld(pos.x, pos.y, TILE_WIDTH, TILE_HEIGHT);
    c.setPosition(wx, wy);
    c.setAlpha(0.6);
    this.ghost = { container: c, baseColor: color };
  }

  /** Draw an iso footprint of size (w,h) tiles. Used by the ghost preview. */
  private drawFootprint(
    container: Phaser.GameObjects.Container,
    w: number,
    h: number,
    color: number,
  ) {
    const tw = TILE_WIDTH;
    const th = TILE_HEIGHT;
    // Footprint diamond covering w×h tiles
    const top = { x: 0, y: -th / 2 };
    const right = { x: (w * tw) / 2, y: (w * th) / 2 - th / 2 };
    const bottom = { x: ((w - h) * tw) / 2, y: ((w + h) * th) / 2 - th / 2 };
    const left = { x: -(h * tw) / 2, y: (h * th) / 2 - th / 2 };
    const g = this.add.graphics();
    g.fillStyle(color, 1);
    g.lineStyle(2, color, 1);
    g.beginPath();
    g.moveTo(top.x, top.y);
    g.lineTo(right.x, right.y);
    g.lineTo(bottom.x, bottom.y);
    g.lineTo(left.x, left.y);
    g.closePath();
    g.fillPath();
    g.strokePath();
    container.add(g);
  }

  private destroyGhost() {
    if (this.ghost) {
      this.ghost.container.destroy();
      this.ghost = null;
    }
  }

  private handleClick(pointer: Phaser.Input.Pointer) {
    if (pointer.button !== 0) return; // left only
    const wp = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const { x: gx, y: gy } = worldToGrid(wp.x, wp.y, TILE_WIDTH, TILE_HEIGHT);
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);

    const store = useGameStore.getState();
    const wh = this.getActive(store);
    if (!wh) return;
    if (ix < 0 || iy < 0 || ix >= wh.gridWidth || iy >= wh.gridHeight) return;

    const tool = store.buildMode.selectedTool;
    if (!store.buildMode.isActive || tool === null) return;

    if (tool === 'rack' || tool === 'dock') {
      store.placeObject(tool as WarehouseObjectType, { x: ix, y: iy }, 0);
      return;
    }
    if (tool === 'erase') {
      const target = wh.objects.find((o) => {
        // erase if the click tile is inside object footprint
        const spec = OBJECT_SPECS[o.type];
        return (
          ix >= o.position.x &&
          ix < o.position.x + spec.size.w &&
          iy >= o.position.y &&
          iy < o.position.y + spec.size.h
        );
      });
      if (target) {
        store.removeObject(target.id);
      } else {
        // also erase zone/wall tile
        store.eraseTile(ix, iy);
      }
      return;
    }
    if (tool === 'wall' || tool === 'zone-a' || tool === 'zone-b' || tool === 'zone-c') {
      store.paintTile(ix, iy, tool);
    }
  }

  private handleBuildModeChange(_bm: BuildModeState) {
    if (!_bm.isActive || (_bm.selectedTool !== 'rack' && _bm.selectedTool !== 'dock')) {
      this.destroyGhost();
    } else if (this.hoverGridPos) {
      this.updateGhost(this.hoverGridPos);
    }
  }

  // ---- helpers ----

  private getActive(state: ReturnType<typeof useGameStore.getState>): Warehouse | undefined {
    return state.warehouses.find((w) => w.id === state.activeWarehouseId);
  }

  private centerCameraOn(wh: Warehouse) {
    const cw = ((wh.gridWidth - 1) - 0) * (TILE_WIDTH / 2);
    const ch = ((wh.gridHeight - 1) + 0) * (TILE_HEIGHT / 2);
    this.centerWorld = { x: 0, y: (wh.gridWidth + wh.gridHeight) * (TILE_HEIGHT / 4) };
    this.cameras.main.centerOn(this.centerWorld.x, this.centerWorld.y);
    // Reference cw to avoid lint warning (used for future bound tightening)
    void cw;
    void ch;
  }

  private onResize() {
    // RESIZE scale mode keeps coords stable; just re-center if needed
  }

  private cleanup() {
    this.unsubWarehouse?.();
    this.unsubBuildMode?.();
    this.destroyGhost();
    this.clearHover();
  }
}
