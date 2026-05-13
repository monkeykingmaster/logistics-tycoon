export type ProductCategory = 'A' | 'B' | 'C';
export type DemandClass = 'X' | 'Y' | 'Z';
export type EventCategory = 'natural' | 'political' | 'operational';
export type Severity = 1 | 2 | 3 | 4 | 5;
export type GameSpeed = 0 | 1 | 3 | 5;
export type Screen = 'menu' | 'game' | 'teacher';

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

export interface GameState {
  player: Player;
  gameDate: Date;
  isPaused: boolean;
  speed: GameSpeed;
  warehouses: Warehouse[];
  vehicles: Vehicle[];
  employees: Employee[];
  contracts: Contract[];
  orders: Order[];
  events: GameEvent[];
  cities: City[];
  products: Product[];
}
