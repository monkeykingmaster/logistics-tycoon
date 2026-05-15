export type ProductCategory = 'A' | 'B' | 'C';
export type DemandClass = 'X' | 'Y' | 'Z';
export type EventCategory = 'natural' | 'political' | 'operational';
export type Severity = 1 | 2 | 3 | 4 | 5;
export type GameSpeed = 'paused' | 'normal' | 'fast' | 'ultra';
export type GameStatus = 'menu' | 'playing' | 'paused' | 'victory' | 'gameover';
export type Screen = 'menu' | 'game' | 'teacher';
export type ToastType = 'info' | 'success' | 'warning' | 'error';
export type TransportModeType = 'truck' | 'rail' | 'sea';
export type ActiveView = 'warehouse' | 'map';

export interface CityNode {
  id: string;
  name: string;
  nameEn: string;
  lat: number;
  lon: number;
  demandMultiplier: number;
  /** 0..1 — feeds into event probability later */
  riskLevel: number;
  hasRail: boolean;
  hasPort: boolean;
  isPlayerHub: boolean;
}

/** Backward-compatible alias for older code. */
export type City = CityNode;

export interface TransportMode {
  type: TransportModeType;
  /** km/h */
  speed: number;
  /** ₽ per km per ton */
  costPerKmTon: number;
  /** maximum cargo on a single run, tons */
  capacityTons: number;
  /** fixed dispatch cost, ₽ */
  fixedCost: number;
  /** 0..1 probability of on-time delivery */
  reliability: number;
}

export interface Route {
  id: string;
  fromCityId: string;
  toCityId: string;
  distanceKm: number;
  availableModes: TransportModeType[];
}

export type ShipmentStatus = 'in-transit' | 'delivered' | 'failed';

export interface Shipment {
  id: string;
  fromCityId: string;
  toCityId: string;
  routeId: string;
  mode: TransportModeType;
  cargoTons: number;
  cargoDescription: string;
  /** ISO timestamp */
  departureTime: string;
  /** ISO timestamp */
  arrivalTime: string;
  status: ShipmentStatus;
  cost: number;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  basePrice: number;
  volume: number;
  leadTimeDays: number;
  demandVariability: DemandClass;
}

export type WarehouseTileType = 'empty' | 'wall' | 'zone-a' | 'zone-b' | 'zone-c';
export type WarehouseObjectType = 'rack' | 'dock';
export type Rotation = 0 | 90 | 180 | 270;

export interface WarehouseObjectSpec {
  type: WarehouseObjectType;
  name: string;
  size: { w: number; h: number };
  cost: number;
  /** pallets capacity (0 for non-storage objects) */
  capacity: number;
  /** main fill color used by the renderer */
  color: string;
  description: string;
}

export interface PlacedObject {
  id: string;
  type: WarehouseObjectType;
  /** top-left tile in grid coords */
  position: { x: number; y: number };
  rotation: Rotation;
  /** for rack: pallets currently stored */
  storedPallets: number;
}

export interface Warehouse {
  id: string;
  name: string;
  city: string;
  gridWidth: number;
  gridHeight: number;
  /** tiles[y][x] background tile type */
  tiles: WarehouseTileType[][];
  objects: PlacedObject[];
  monthlyRent: number;
}

export type BuildModeTool =
  | null
  | WarehouseObjectType
  | 'wall'
  | 'zone-a'
  | 'zone-b'
  | 'zone-c'
  | 'erase';

export interface BuildModeState {
  isActive: boolean;
  selectedTool: BuildModeTool;
  /** speed to restore when leaving build mode */
  previousSpeed: GameSpeed | null;
}

export interface Vehicle {
  id: string;
  type: string;
  capacityTons: number;
  speedKmh: number;
  fuelPerKm: number;
  homeCityId: string;
  status: 'idle' | 'enroute' | 'maintenance';
  routeId?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: 'loader' | 'driver' | 'manager' | 'analyst';
  salary: number;
  hiredAt: Date;
}

export interface Contract {
  id: string;
  customerCity: string;
  productId: string;
  quantityPerMonth: number;
  pricePerUnit: number;
  startsAt: Date;
  endsAt: Date;
  penalty: number;
}

export interface Order {
  id: string;
  contractId?: string;
  fromCityId: string;
  toCityId: string;
  productId: string;
  quantity: number;
  status: 'pending' | 'inTransit' | 'delivered' | 'failed';
  createdAt: Date;
  deliveredAt?: Date;
}

export interface GameEvent {
  id: string;
  templateId: string;
  category: EventCategory;
  severity: Severity;
  title: string;
  description: string;
  startedAt: Date;
  durationDays: number;
  affectedCityIds?: string[];
  effects: EventEffect[];
}

export interface EventEffect {
  kind: 'priceMultiplier' | 'demandMultiplier' | 'speedMultiplier' | 'blockRoute' | 'damage';
  target?: string;
  value: number;
}

export interface Player {
  companyName: string;
  money: number;
  reputation: number;
  startedAt: Date;
}

export interface Toast {
  id: string;
  type: ToastType;
  /** i18n key for the toast title */
  title: string;
  /** i18n key for the description, or a literal string */
  description?: string;
  /** interpolation parameters for both title and description */
  params?: Record<string, string | number>;
  /** if true, description is treated as a literal (not an i18n key) */
  rawDescription?: boolean;
}

export interface CompanyAssets {
  warehouseValue: number;
  vehicleValue: number;
  inventoryValue: number;
  debts: number;
}

export type GameOverReason = 'bankruptcy' | 'timeUp';

/**
 * Single source of truth for the simulation. Phaser/React only read from this
 * shape — never write game logic outside the store.
 */
export interface GameState {
  gameDate: Date;
  startDate: Date;
  cash: number;
  speed: GameSpeed;
  status: GameStatus;
  daysInBankruptcy: number;
  workersCount: number;
  assets: CompanyAssets;
  monthsCompleted: number;
  gameOverReason: GameOverReason | null;
  warehouses: Warehouse[];
  activeWarehouseId: string;
  buildMode: BuildModeState;
  activeView: ActiveView;
  shipments: Shipment[];
  selectedCityId: string | null;
  selectedRouteId: string | null;
}

export interface SaveData {
  version: number;
  timestamp: number;
  state: SerializedGameState;
}

/** GameState with Date converted to ISO strings for IndexedDB. */
export interface SerializedGameState extends Omit<GameState, 'gameDate' | 'startDate'> {
  gameDate: string;
  startDate: string;
}
