export type ProductCategory = 'A' | 'B' | 'C';
export type DemandClass = 'X' | 'Y' | 'Z';
export type EventCategory = 'natural' | 'political' | 'operational';
export type Severity = 1 | 2 | 3 | 4 | 5;
export type EventSeverity = 1 | 2 | 3 | 4 | 5;

export type EffectType =
  | 'price_increase'
  | 'route_block'
  | 'route_delay'
  | 'supplier_delay'
  | 'reliability_drop'
  | 'capacity_loss'
  | 'demand_spike'
  | 'instant_cost'
  | 'instant_revenue';

export interface EffectTarget {
  type: 'category' | 'product' | 'supplier' | 'route' | 'warehouse' | 'all';
  ids?: string[];
  /** runtime hint: collect routes whose endpoints include any of these city ids */
  routesToCity?: string[];
}

export interface EventEffect {
  type: EffectType;
  target: EffectTarget;
  /** percent (0.15 = +15%), days, or rubles depending on type */
  magnitude: number;
  /** 0 for instant; otherwise duration in days */
  durationDays: number;
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  effects: EventEffect[];
}

export interface EventTemplate {
  id: string;
  category: EventCategory;
  baseSeverity: EventSeverity;
  emoji: string;
  title: string;
  description: string;
  newsHeadline: string;
  effects: EventEffect[];
  choices?: EventChoice[];
  /** higher = more frequent in random pick */
  weight: number;
}

export interface ActiveEffect {
  id: string;
  templateId: string;
  type: EffectType;
  target: EffectTarget;
  magnitude: number;
  startDate: string;
  endDate: string;
  sourceTitle: string;
  sourceEmoji: string;
}

export interface SalesRecord {
  date: string;
  productId: string;
  cityId: string;
  quantity: number;
  revenue: number;
  contractId: string;
}

export interface EventSchedulerState {
  lastTriggerDate: string;
  nextScheduledDate: string;
  triggerCountThisMonth: number;
  lastEventId: string | null;
}
export type GameSpeed = 'paused' | 'slow' | 'normal' | 'fast' | 'ultra';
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
  /** Direct pixel position on the stylized map (1600×900 frame).
   *  Hand-tuned for a custom procedural silhouette. */
  mapX: number;
  mapY: number;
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
export type ShipmentPurpose = 'procurement' | 'contract' | 'manual';

export interface Shipment {
  id: string;
  fromCityId: string;
  toCityId: string;
  routeId: string;
  mode: TransportModeType;
  /** human-readable label for UI */
  cargoDescription: string;
  cargoTons: number;
  /** real cargo for inventory / fulfillment math */
  cargo: CargoItem[];
  purpose: ShipmentPurpose;
  /** PO id or Contract id */
  relatedOrderId?: string;
  /** warehouse to deposit cargo into on arrival (for procurement) */
  destinationWarehouseId?: string;
  /** ISO timestamp */
  departureTime: string;
  /** ISO timestamp */
  arrivalTime: string;
  status: ShipmentStatus;
  cost: number;
  /** processed flag so the tick loop only resolves each delivery once */
  resolved?: boolean;
}

export interface Product {
  id: string;
  name: string;
  nameEn: string;
  category: ProductCategory;
  xyzClass: DemandClass;
  /** wholesale price per unit (what the player pays) */
  basePrice: number;
  /** retail price per unit (what the player gets paid) */
  baseSellPrice: number;
  kgPerUnit: number;
  unitsPerPallet: number;
  emoji: string;
}

export interface Supplier {
  id: string;
  name: string;
  cityId: string;
  /** ids of products this supplier offers */
  productIds: string[];
  /** 0.7..1.3 multiplier applied to product.basePrice */
  priceMultiplier: number;
  leadTimeDays: number;
  /** 0..1 — used in events (Prompt 5) for delay probability */
  reliability: number;
  minOrderQuantity: number;
}

export interface CargoItem {
  productId: string;
  quantity: number;
}

export interface InventoryItem {
  productId: string;
  quantity: number;
  /** weighted average purchase price per unit, for valuation */
  averagePurchasePrice: number;
}

export type PurchaseOrderStatus = 'pending' | 'in-transit' | 'delivered' | 'cancelled';
export type ContractStatus = 'available' | 'accepted' | 'fulfilled' | 'expired' | 'failed';

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  productId: string;
  quantity: number;
  pricePerUnit: number;
  totalCost: number;
  orderDate: string;
  expectedArrival: string;
  shipmentId: string;
  destinationWarehouseId: string;
  status: PurchaseOrderStatus;
}

export interface SalesContract {
  id: string;
  cityId: string;
  productId: string;
  quantity: number;
  pricePerUnit: number;
  totalRevenue: number;
  penaltyForFailure: number;
  postedDate: string;
  acceptDeadline: string;
  /** filled when accepted; ISO empty string before */
  fulfillDeadline: string;
  fulfillDays: number;
  status: ContractStatus;
  acceptedDate?: string;
  fulfilledDate?: string;
  fulfilledByShipmentId?: string;
  /** Premium contracts unlock at reputation > 75: +40% price, −1 fulfill day, +50% penalty. */
  isPremium?: boolean;
  /** D.5: urgent contracts are issued when the player has recent sales of a
   *  product but is currently below SS — customers expect them to be ready. */
  isUrgent?: boolean;
  /** Onboarding contracts have a guaranteed-fulfillable long deadline so a
   *  first-time player can experience the buy→ship loop without losing. */
  isOnboarding?: boolean;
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
  inventory: InventoryItem[];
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

export type VehicleStatus = 'idle' | 'enroute' | 'maintenance';

export interface Vehicle {
  id: string;
  /** Mirrors TransportModeType: this vehicle only carries its-mode shipments. */
  type: TransportModeType;
  capacityTons: number;
  homeWarehouseId: string;
  status: VehicleStatus;
  /** 0..100 — 100 is brand new */
  conditionPct: number;
  /** original buy price in ₽ — used for resale and repair math */
  purchasePrice: number;
  /** id of the shipment currently using this vehicle (when status='enroute') */
  shipmentId?: string;
}

export type EmployeeRole = 'loader' | 'driver' | 'manager' | 'analyst';

export type ReputationReason = 'fulfill' | 'fail' | 'cancel' | 'event';

export type AlertKind = 'belowSS' | 'contractDueSoon' | 'noDriver' | 'vehicleBroken';

export interface Alert {
  id: string;
  kind: AlertKind;
  /** ISO timestamp when first detected */
  detectedAt: string;
  /** human-readable / i18n key context */
  productId?: string;
  warehouseId?: string;
  contractId?: string;
  /** for belowSS: current inventory units */
  currentQty?: number;
  /** for belowSS: recommended safety stock */
  recommendedSS?: number;
}

export interface ReputationDelta {
  /** ISO timestamp in game time */
  date: string;
  /** signed integer delta */
  delta: number;
  reason: ReputationReason;
  /** contract id or event id, when known */
  refId?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: EmployeeRole;
  /** monthly salary, ₽ */
  salary: number;
  /** ISO timestamp of hire */
  hiredAt: string;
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
  /** 0..100 — reputation score; gates premium contracts and price multipliers. */
  reputation: number;
  /** time-stamped reputation deltas — used for HUD trend arrow (last 7 days). */
  reputationHistory: ReputationDelta[];
  /** actionable warnings surfaced on the HUD / AlertsPanel */
  alerts: Alert[];
  /** id → claimed: completed quests the player has already redeemed for the bonus */
  questClaimed: Record<string, boolean>;
  /** Number of times the player has opened/used each academic tool. Gates
   *  large procurement orders (must use EOQ first) and surfaces feed-hints. */
  toolUsage: { eoq: number; abcxyz: number; ss: number };
  employees: Employee[];
  vehicles: Vehicle[];
  warehouses: Warehouse[];
  activeWarehouseId: string;
  buildMode: BuildModeState;
  activeView: ActiveView;
  shipments: Shipment[];
  selectedCityId: string | null;
  selectedRouteId: string | null;
  purchaseOrders: PurchaseOrder[];
  salesContracts: SalesContract[];
  /** ISO timestamp of the last contract-generator pass */
  contractGeneratorLastTick: string;
  activeEffects: ActiveEffect[];
  eventScheduler: EventSchedulerState;
  salesHistory: SalesRecord[];
  /** event template id awaiting player choice (game pauses while non-null) */
  pendingEventModal: string | null;
  tutorial: {
    isActive: boolean;
    currentStep: number;
  };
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
