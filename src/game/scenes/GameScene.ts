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
    // 1×2 footprint, 3-level industrial pallet rack.
    // Iso footprint corners (deck plane at y = 0):
    //   top:    ( 0,   -h/2)
    //   right:  ( w/2,  0)
    //   bottom: ( 0,    h*1.5)
    //   left:   (-w/2,  h)
    const w = TILE_WIDTH;
    const h = TILE_HEIGHT;
    const POST_COLOR = 0x3a2a18;
    const FRAME_COLOR = 0x6b5538;
    const DECK_COLOR = 0x8b6f47;
    const DECK_EDGE = 0x4f3f2a;

    // Pallet visual capacity = 12 slots (4 per level × 3 levels).
    const PALLET_CAPACITY = 12;
    const fillRatio = stored > 0 ? stored / Math.max(1, total) : 0;
    const palletsToShow = Math.min(PALLET_CAPACITY, Math.round(fillRatio * PALLET_CAPACITY));

    // Level heights (delta from ground, in iso y).
    const LEVELS = [-h * 0.4, -h * 1.0, -h * 1.6]; // bottom shelf above ground, mid, top
    const POST_TOP_Y = -h * 1.85;

    // Footprint corners (where posts sit).
    const corners = [
      { x: 0, y: -h / 2 }, // top
      { x: w / 2, y: 0 }, // right
      { x: 0, y: h * 1.5 }, // bottom
      { x: -w / 2, y: h }, // left
    ];

    // --- Vertical posts (4 corners) ---
    const posts = this.add.graphics();
    posts.lineStyle(3, POST_COLOR, 1);
    for (const c of corners) {
      posts.beginPath();
      posts.moveTo(c.x, c.y);
      posts.lineTo(c.x, c.y + POST_TOP_Y);
      posts.strokePath();
    }
    // Front-edge posts get a slightly darker rectangle so they read as 3D.
    posts.fillStyle(POST_COLOR, 1);
    posts.fillRect(corners[1]!.x - 2, corners[1]!.y + POST_TOP_Y, 4, -POST_TOP_Y);
    posts.fillRect(corners[2]!.x - 2, corners[2]!.y + POST_TOP_Y, 4, -POST_TOP_Y);
    container.add(posts);

    // --- Horizontal shelves ---
    for (let lv = 0; lv < LEVELS.length; lv++) {
      const liftY = LEVELS[lv]!;
      const deck = this.add.graphics();
      // Deck top (filled diamond)
      deck.fillStyle(DECK_COLOR, 1);
      deck.beginPath();
      deck.moveTo(corners[0]!.x, corners[0]!.y + liftY);
      deck.lineTo(corners[1]!.x, corners[1]!.y + liftY);
      deck.lineTo(corners[2]!.x, corners[2]!.y + liftY);
      deck.lineTo(corners[3]!.x, corners[3]!.y + liftY);
      deck.closePath();
      deck.fillPath();
      // Deck front edge (slim band underneath)
      const bandH = 3;
      deck.fillStyle(DECK_EDGE, 1);
      deck.fillRect(corners[3]!.x, corners[3]!.y + liftY, w, bandH);
      deck.fillRect(corners[2]!.x, corners[2]!.y + liftY, w / 2, bandH);
      // Outline
      deck.lineStyle(1, DECK_EDGE, 0.8);
      deck.beginPath();
      deck.moveTo(corners[0]!.x, corners[0]!.y + liftY);
      deck.lineTo(corners[1]!.x, corners[1]!.y + liftY);
      deck.lineTo(corners[2]!.x, corners[2]!.y + liftY);
      deck.lineTo(corners[3]!.x, corners[3]!.y + liftY);
      deck.closePath();
      deck.strokePath();
      container.add(deck);

      // --- Cross brace on the back (decorative diagonal) ---
      const brace = this.add.graphics();
      brace.lineStyle(1, FRAME_COLOR, 0.55);
      brace.beginPath();
      brace.moveTo(corners[0]!.x, corners[0]!.y + liftY);
      brace.lineTo(corners[3]!.x, corners[3]!.y + liftY - h * 0.15);
      brace.moveTo(corners[1]!.x, corners[1]!.y + liftY);
      brace.lineTo(corners[0]!.x, corners[0]!.y + liftY - h * 0.15);
      brace.strokePath();
      container.add(brace);

      // --- Pallets on this level ---
      const palletsPerLevel = 4;
      const palletStart = lv * palletsPerLevel;
      const palletEnd = Math.min(palletStart + palletsPerLevel, palletsToShow);
      const palletsHere = palletEnd - palletStart;
      if (palletsHere <= 0) continue;

      const palletGfx = this.add.graphics();
      // 2 cols × 2 rows = 4 slots per level, iso-projected onto the deck plane
      const cols = 2;
      const rows = 2;
      for (let i = 0; i < palletsHere; i++) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        // (u,v) in [0..1] across the 1×2-tile deck
        const u = (c + 0.5) / cols; // along width
        const v = (r + 0.5) / rows; // along depth
        // Convert (u,v) iso parameters into local coords.
        // The deck axes are:
        //   u-axis (width):  from left (-w/2, h) → right (w/2, 0)   → delta (w, -h)
        //   v-axis (depth):  from top  (0,-h/2) → bottom (0, h*1.5) → delta (0, 2h)
        const ux = w * (u - 0.5);
        const uy = -h * (u - 0.5);
        const vy = 2 * h * (v - 0.5);
        const px = ux + 0; // v has no x component
        const py = uy + vy + liftY - 6; // sit a few px above deck so we see depth
        // Pallet box
        const pw = w * 0.28;
        const ph = h * 0.55;
        // Pallet body (orange brick)
        palletGfx.fillStyle(0xff8b3d, 1);
        palletGfx.fillRect(px - pw / 2, py - ph + 2, pw, ph);
        // Pallet wood slats (3 dark stripes)
        palletGfx.fillStyle(0x6b5538, 1);
        const slatH = 2;
        palletGfx.fillRect(px - pw / 2, py + 2 - slatH, pw, slatH);
        palletGfx.fillRect(px - pw / 2, py + 2 - ph * 0.45, pw, slatH);
        palletGfx.fillRect(px - pw / 2, py + 2 - ph + 1, pw, slatH);
        // Outline
        palletGfx.lineStyle(1, 0xb45a1a, 0.7);
        palletGfx.strokeRect(px - pw / 2, py - ph + 2, pw, ph);
      }
      container.add(palletGfx);
    }
  }

  private drawDock(container: Phaser.GameObjects.Container) {
    // 2×2 loading bay. Diamond corners (deck plane at y=0):
    //   top:    ( 0,   -h/2)
    //   right:  ( w,    h/2)
    //   bottom: ( 0,    h*1.5)
    //   left:   (-w,    h/2)
    const w = TILE_WIDTH;
    const h = TILE_HEIGHT;
    const DECK_DARK = 0x2f2f2f;
    const DECK_LIGHT = 0x4a4a4a;
    const STRIPE = 0xffd166;
    const RAMP = 0x6b6b6b;
    const WALL = 0x8d6e63;
    const BUMPER = 0xd97706;

    // --- Concrete deck ---
    const deck = this.add.graphics();
    deck.fillStyle(DECK_DARK, 1);
    deck.beginPath();
    deck.moveTo(0, -h / 2);
    deck.lineTo(w, h / 2);
    deck.lineTo(0, h * 1.5);
    deck.lineTo(-w, h / 2);
    deck.closePath();
    deck.fillPath();
    // Inner lighter rim (chamfered concrete look)
    deck.fillStyle(DECK_LIGHT, 0.5);
    deck.beginPath();
    deck.moveTo(0, -h / 2 + 6);
    deck.lineTo(w - 12, h / 2);
    deck.lineTo(0, h * 1.5 - 6);
    deck.lineTo(-w + 12, h / 2);
    deck.closePath();
    deck.fillPath();
    // Outline
    deck.lineStyle(2, 0x000000, 0.55);
    deck.beginPath();
    deck.moveTo(0, -h / 2);
    deck.lineTo(w, h / 2);
    deck.lineTo(0, h * 1.5);
    deck.lineTo(-w, h / 2);
    deck.closePath();
    deck.strokePath();
    container.add(deck);

    // --- Back wall (the building wall behind the bay) ---
    const wall = this.add.graphics();
    const wallH = h * 0.7;
    wall.fillStyle(WALL, 1);
    wall.beginPath();
    wall.moveTo(0, -h / 2);
    wall.lineTo(-w, h / 2);
    wall.lineTo(-w, h / 2 - wallH);
    wall.lineTo(0, -h / 2 - wallH);
    wall.closePath();
    wall.fillPath();
    // Roller-door panels (vertical lines)
    wall.lineStyle(1, 0x000000, 0.35);
    const doorPanels = 5;
    for (let i = 1; i < doorPanels; i++) {
      const t = i / doorPanels;
      const sx = 0 - w * t;
      const sy = -h / 2 + h * t;
      wall.beginPath();
      wall.moveTo(sx, sy);
      wall.lineTo(sx, sy - wallH);
      wall.strokePath();
    }
    // Door horizontal section line
    wall.lineStyle(1.5, 0x000000, 0.5);
    wall.beginPath();
    wall.moveTo(0, -h / 2 - wallH * 0.35);
    wall.lineTo(-w, h / 2 - wallH * 0.35);
    wall.strokePath();
    container.add(wall);

    // --- Outside ramp/apron (the side trucks approach from) ---
    const ramp = this.add.graphics();
    ramp.fillStyle(RAMP, 0.85);
    ramp.beginPath();
    ramp.moveTo(0, h * 1.5);
    ramp.lineTo(w, h / 2);
    ramp.lineTo(w + 12, h / 2 + 6);
    ramp.lineTo(12, h * 1.5 + 6);
    ramp.closePath();
    ramp.fillPath();
    ramp.lineStyle(1, 0x000000, 0.4);
    ramp.strokePath();
    container.add(ramp);

    // --- Yellow safety stripes along the loading edge (front, between deck and ramp) ---
    const stripes = this.add.graphics();
    stripes.lineStyle(4, STRIPE, 1);
    stripes.beginPath();
    stripes.moveTo(w, h / 2);
    stripes.lineTo(0, h * 1.5);
    stripes.strokePath();
    // Dashed chevrons inside
    stripes.lineStyle(2, STRIPE, 0.9);
    const dashes = 6;
    for (let i = 0; i < dashes; i++) {
      const t1 = i / dashes;
      const t2 = (i + 0.5) / dashes;
      const x1 = w + (0 - w) * t1;
      const y1 = h / 2 + (h * 1.5 - h / 2) * t1;
      const x2 = w + (0 - w) * t2;
      const y2 = h / 2 + (h * 1.5 - h / 2) * t2;
      stripes.beginPath();
      stripes.moveTo(x1 - 6, y1 - 3);
      stripes.lineTo(x2 - 6, y2 - 3);
      stripes.strokePath();
    }
    container.add(stripes);

    // --- Two orange rubber bumpers on the front face ---
    const bumpers = this.add.graphics();
    bumpers.fillStyle(BUMPER, 1);
    bumpers.lineStyle(1, 0x6b2c00, 0.7);
    // Bumper 1 — closer to right edge
    const b1x = w * 0.55;
    const b1y = h * 0.7;
    bumpers.fillRect(b1x, b1y, 8, 6);
    bumpers.strokeRect(b1x, b1y, 8, 6);
    const b2x = w * 0.15;
    const b2y = h * 1.05;
    bumpers.fillRect(b2x, b2y, 8, 6);
    bumpers.strokeRect(b2x, b2y, 8, 6);
    container.add(bumpers);

    // --- Inbound arrow (truck direction indicator) ---
    const arrow = this.add.graphics();
    arrow.fillStyle(STRIPE, 1);
    arrow.beginPath();
    arrow.moveTo(w * 0.55, h * 0.45);
    arrow.lineTo(w * 0.75, h * 0.65);
    arrow.lineTo(w * 0.55, h * 0.85);
    arrow.closePath();
    arrow.fillPath();
    container.add(arrow);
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
