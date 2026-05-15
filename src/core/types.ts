export type ProductCategory = 'A' | 'B' | 'C';
export type DemandClass = 'X' | 'Y' | 'Z';
export type EventCategory = 'natural' | 'political' | 'operational';
export type Severity = 1 | 2 | 3 | 4 | 5;
export type GameSpeed = 'paused' | 'normal' | 'fast' | 'ultra';
export type GameStatus = 'menu' | 'playing' | 'paused' | 'victory' | 'gameover';
export type Screen = 'menu' | 'game' | 'teacher';
export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface City {
  id: string;
  name: string;
  lat: number;
  lon: number;
  demandMultiplier: number;
  riskMultiplier: number;
  isStart?: boolean;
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

export interface Warehouse {
  id: string;
  cityId: string;
  capacity: number;
  used: number;
  monthlyRent: number;
  stock: Record<string, number>;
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
