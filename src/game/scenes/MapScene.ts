import Phaser from 'phaser';
import { CITIES } from '@/data/cities';
import { ROUTES } from '@/data/routes';
import { latLonToMap, MAP_HEIGHT, MAP_WIDTH } from '@/core/routing/mapProjection';
import { CAMERA_PAN_SPEED, CAMERA_ZOOM_MAX, CAMERA_ZOOM_MIN } from '@/data/balance';
import { TRANSPORT_ICONS } from '@/data/transportModes';
import { getShipmentProgress } from '@/core/routing/shipments';
import { useGameStore } from '@/store/gameStore';
import type { Shipment } from '@/core/types';

const BG_COLOR = '#F5F0E5';
const RUSSIA_FILL = 0xe8e4dc;
const RUSSIA_STROKE = 0xd8cfb8;
const ROUTE_COLOR = 0x404040;
const ROUTE_ALPHA = 0.25;
const ROUTE_HOVER_ALPHA = 0.85;
const HUB_COLOR = 0xff8b3d;
const CITY_COLOR = 0x2b4570;

// Programmatic silhouette of Russia. Walks the perimeter: Baltic → arctic east
// → far east → southern border → Caucasus → Baltic. Approximate but recognizable.
const RUSSIA_OUTLINE: Array<[number, number]> = [
  [54.7, 19.6],
  [60.0, 28.0],
  [69.0, 33.0],
  [70.0, 50.0],
  [73.0, 70.0],
  [76.0, 90.0],
  [77.0, 105.0],
  [73.0, 130.0],
  [70.0, 145.0],
  [60.0, 165.0],
  [55.0, 162.0],
  [50.0, 156.0],
  [44.0, 140.0],
  [43.0, 132.0],
  [47.0, 130.0],
  [50.0, 118.0],
  [50.0, 105.0],
  [50.0, 85.0],
  [52.0, 75.0],
  [50.0, 62.0],
  [47.0, 50.0],
  [43.0, 47.0],
  [44.0, 39.0],
  [48.0, 38.0],
  [50.0, 32.0],
  [54.0, 26.0],
  [55.0, 22.0],
];

interface RouteLineEntry {
  routeId: string;
  graphics: Phaser.GameObjects.Graphics;
  hitArea: Phaser.Geom.Polygon;
}

export class MapScene extends Phaser.Scene {
  private mapLayer!: Phaser.GameObjects.Container;
  private routeLayer!: Phaser.GameObjects.Container;
  private cityLayer!: Phaser.GameObjects.Container;
  private shipmentLayer!: Phaser.GameObjects.Container;
  private routeLines: RouteLineEntry[] = [];
  private unsubShipments?: () => void;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private hoveredRouteId: string | null = null;

  constructor() {
    super('MapScene');
  }

  create() {
    this.cameras.main.setBackgroundColor(BG_COLOR);

    this.mapLayer = this.add.container(0, 0);
    this.routeLayer = this.add.container(0, 0);
    this.cityLayer = this.add.container(0, 0);
    this.shipmentLayer = this.add.container(0, 0);
    this.shipmentLayer.setDepth(1000);

    this.drawRussiaSilhouette();
    this.drawRoutes();
    this.drawCities();
    this.renderShipments();

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys('W,A,S,D') as typeof this.wasd;
    }
    this.cameras.main.setBounds(-200, -200, MAP_WIDTH + 400, MAP_HEIGHT + 400);
    this.cameras.main.centerOn(MAP_WIDTH / 2, MAP_HEIGHT / 2);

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

    // Right-click drag pan + hover detection
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown && pointer.rightButtonDown()) {
        const cam = this.cameras.main;
        cam.scrollX -= (pointer.x - pointer.prevPosition.x) / cam.zoom;
        cam.scrollY -= (pointer.y - pointer.prevPosition.y) / cam.zoom;
      }
      this.handleRouteHover(pointer);
    });

    this.unsubShipments = useGameStore.subscribe(
      (s) => ({ shipments: s.shipments, gameDate: s.gameDate }),
      () => this.renderShipments(),
      {
        equalityFn: (a, b) =>
          a.shipments === b.shipments && a.gameDate === b.gameDate,
      },
    );

    this.events.on(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  override update(_time: number, delta: number) {
    const dt = delta / 16.67;
    if (!this.cursors || !this.wasd) return;
    const cam = this.cameras.main;
    const pan = CAMERA_PAN_SPEED * dt;
    if (this.cursors.left?.isDown || this.wasd.A.isDown) cam.scrollX -= pan;
    if (this.cursors.right?.isDown || this.wasd.D.isDown) cam.scrollX += pan;
    if (this.cursors.up?.isDown || this.wasd.W.isDown) cam.scrollY -= pan;
    if (this.cursors.down?.isDown || this.wasd.S.isDown) cam.scrollY += pan;
  }

  private drawRussiaSilhouette() {
    const g = this.add.graphics();
    g.fillStyle(RUSSIA_FILL, 1);
    g.lineStyle(2, RUSSIA_STROKE, 1);
    g.beginPath();
    RUSSIA_OUTLINE.forEach(([lat, lon], i) => {
      const { x, y } = latLonToMap(lat, lon);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    });
    g.closePath();
    g.fillPath();
    g.strokePath();
    this.mapLayer.add(g);
  }

  private drawRoutes() {
    for (const route of ROUTES) {
      const from = CITIES.find((c) => c.id === route.fromCityId);
      const to = CITIES.find((c) => c.id === route.toCityId);
      if (!from || !to) continue;
      const p1 = latLonToMap(from.lat, from.lon);
      const p2 = latLonToMap(to.lat, to.lon);

      const g = this.add.graphics();
      g.lineStyle(2, ROUTE_COLOR, ROUTE_ALPHA);
      g.lineBetween(p1.x, p1.y, p2.x, p2.y);

      // Hit polygon — fat-line proxy for click/hover detection
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = (-dy / len) * 6;
      const ny = (dx / len) * 6;
      const hit = new Phaser.Geom.Polygon([
        p1.x + nx,
        p1.y + ny,
        p2.x + nx,
        p2.y + ny,
        p2.x - nx,
        p2.y - ny,
        p1.x - nx,
        p1.y - ny,
      ]);
      g.setInteractive(hit, Phaser.Geom.Polygon.Contains);
      g.setData('routeId', route.id);
      g.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.button !== 0) return;
        useGameStore.getState().openRouteModal(route.id);
      });

      this.routeLayer.add(g);
      this.routeLines.push({ routeId: route.id, graphics: g, hitArea: hit });
    }
  }

  private handleRouteHover(pointer: Phaser.Input.Pointer) {
    const wp = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    let found: string | null = null;
    for (const entry of this.routeLines) {
      if (entry.hitArea.contains(wp.x, wp.y)) {
        found = entry.routeId;
        break;
      }
    }
    if (found === this.hoveredRouteId) return;
    this.hoveredRouteId = found;
    for (const entry of this.routeLines) {
      const isHovered = entry.routeId === found;
      entry.graphics.clear();
      entry.graphics.lineStyle(
        isHovered ? 3 : 2,
        ROUTE_COLOR,
        isHovered ? ROUTE_HOVER_ALPHA : ROUTE_ALPHA,
      );
      const route = ROUTES.find((r) => r.id === entry.routeId);
      if (!route) continue;
      const from = CITIES.find((c) => c.id === route.fromCityId);
      const to = CITIES.find((c) => c.id === route.toCityId);
      if (!from || !to) continue;
      const p1 = latLonToMap(from.lat, from.lon);
      const p2 = latLonToMap(to.lat, to.lon);
      entry.graphics.lineBetween(p1.x, p1.y, p2.x, p2.y);
    }
  }

  private drawCities() {
    for (const city of CITIES) {
      const { x, y } = latLonToMap(city.lat, city.lon);
      const radius = 8 + city.demandMultiplier * 4;

      const baseColor = city.isPlayerHub ? HUB_COLOR : CITY_COLOR;
      const glow = this.add.circle(x, y, radius * 2, baseColor, 0.18);

      const node = this.add.circle(x, y, radius, baseColor);
      node.setStrokeStyle(3, 0xffffff);
      node.setInteractive({ useHandCursor: true });
      node.setData('cityId', city.id);
      node.setDepth(2);

      if (city.isPlayerHub) {
        const crown = this.add.text(x, y - radius - 18, '👑', { fontSize: '20px' });
        crown.setOrigin(0.5);
        crown.setDepth(3);
        this.cityLayer.add(crown);
      }

      const label = this.add.text(x, y + radius + 8, city.name, {
        fontFamily: 'Manrope, sans-serif',
        fontSize: '14px',
        color: '#2B4570',
        backgroundColor: '#FFFFFFCC',
        padding: { x: 6, y: 2 },
      });
      label.setOrigin(0.5, 0);
      label.setDepth(3);

      node.on('pointerover', () => {
        this.tweens.add({
          targets: [node, glow],
          scale: 1.3,
          duration: 200,
          ease: 'Back.easeOut',
        });
      });
      node.on('pointerout', () => {
        this.tweens.add({
          targets: [node, glow],
          scale: 1.0,
          duration: 200,
        });
      });
      node.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.button !== 0) return;
        useGameStore.getState().openCityModal(city.id);
      });

      this.cityLayer.add([glow, node, label]);
    }
  }

  private renderShipments() {
    this.shipmentLayer.removeAll(true);
    const state = useGameStore.getState();
    for (const ship of state.shipments) {
      if (ship.status !== 'in-transit') continue;
      this.renderShipmentSprite(ship, state.gameDate);
    }
  }

  private renderShipmentSprite(ship: Shipment, gameDate: Date) {
    const from = CITIES.find((c) => c.id === ship.fromCityId);
    const to = CITIES.find((c) => c.id === ship.toCityId);
    if (!from || !to) return;
    const p1 = latLonToMap(from.lat, from.lon);
    const p2 = latLonToMap(to.lat, to.lon);
    const t = getShipmentProgress(ship, gameDate);
    const x = p1.x + (p2.x - p1.x) * t;
    const y = p1.y + (p2.y - p1.y) * t;
    const icon = TRANSPORT_ICONS[ship.mode];
    const sprite = this.add.text(x, y, icon, { fontSize: '24px' });
    sprite.setOrigin(0.5);
    this.shipmentLayer.add(sprite);
  }

  private cleanup() {
    this.unsubShipments?.();
    this.routeLines = [];
  }
}
