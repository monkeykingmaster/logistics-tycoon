import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { nanoid } from 'nanoid';
import type {
  ActiveEffect,
  ActiveView,
  BuildModeTool,
  CargoItem,
  EventEffect,
  GameOverReason,
  GameSpeed,
  GameState,
  GameStatus,
  PlacedObject,
  PurchaseOrder,
  Rotation,
  SalesContract,
  SalesRecord,
  Screen,
  Shipment,
  Toast,
  TransportModeType,
  Warehouse,
  WarehouseObjectType,
  WarehouseTileType,
} from '@/core/types';
import { findRoute, findRouteById } from '@/data/routes';
import {
  calculateShipmentCost,
  createShipment,
  isShipmentDue,
} from '@/core/routing/shipments';
import { TRANSPORT_MODES } from '@/data/transportModes';
import { findCity } from '@/data/cities';
import { getProduct } from '@/data/products';
import { getSupplier } from '@/data/suppliers';
import {
  addInventory,
  calculateCargoTons,
  getInventoryItem,
  removeInventory,
} from '@/core/inventory/inventory';
import {
  generateRandomContract,
  shouldGenerateContracts,
} from '@/core/contracts/contractGenerator';
import { getEventTemplate } from '@/data/eventTemplates';
import {
  computeNextEventDate,
  pickRandomEvent,
  shouldScheduleNextEvent,
  calculateSeverityModifier,
} from '@/core/events/eventScheduler';
import {
  dueExpiredEffects,
  expandTarget,
  getRouteTimeMultiplier,
  isRouteBlocked,
  getSupplierLeadTimeBonus,
  getSupplierReliabilityPenalty,
  randomSupplierId,
} from '@/core/events/eventEffects';
import { buildDemoSalesHistory } from '@/core/economy/abcxyz';
import { getPriceMultiplier as getPriceMultiplierEff } from '@/core/events/eventEffects';
import type { Product, Supplier } from '@/core/types';

function getPriceMultiplierFor(state: GameState, product: Product, supplier: Supplier): number {
  return getPriceMultiplierEff(state.activeEffects, product, supplier);
}
import {
  BANKRUPTCY_DAYS_LIMIT,
  BANKRUPTCY_THRESHOLD,
  DAYS_PER_MONTH,
  GAME_START_DATE,
  STARTING_ASSETS,
  STARTING_CASH,
  STARTING_WORKERS,
  TOTAL_GAME_MONTHS,
} from '@/data/balance';
import { OBJECT_SPECS, ZONE_COSTS, ERASE_REFUND_RATIO } from '@/data/warehouseObjects';
import { createStarterWarehouse } from '@/data/starterWarehouse';
import { canPlaceObject } from '@/core/warehouse/grid';
import { calculateDailyExpenses } from '@/core/economy/expenses';
import { calculateCompanyValuation, isVictory } from '@/core/economy/valuation';
import { gameClock } from '@/core/time/GameClock';
import { saveToIDB, loadFromIDB, deleteFromIDB, hasSave } from '@/store/persistStore';

interface GameStore extends GameState {
  currentScreen: Screen;
  toasts: Toast[];
  pauseResumeSpeed: GameSpeed;
  hasSaveOnDisk: boolean;
  isSaving: boolean;

  setScreen: (screen: Screen) => void;
  setSpeed: (speed: GameSpeed) => void;
  pauseGame: () => void;
  resumeGame: () => void;
  togglePause: () => void;

  startNewGame: () => Promise<void>;
  loadGame: () => Promise<boolean>;
  saveGame: () => Promise<boolean>;
  refreshHasSave: () => Promise<void>;
  deleteSave: () => Promise<void>;
  returnToMenu: () => void;

  tick: () => void;

  // Map / shipments
  setActiveView: (view: ActiveView) => void;
  openCityModal: (cityId: string) => void;
  closeCityModal: () => void;
  openRouteModal: (routeId: string) => void;
  closeRouteModal: () => void;
  dispatchShipment: (params: {
    routeId: string;
    mode: TransportModeType;
    cargoTons: number;
    description: string;
  }) => { ok: boolean; reason?: string };

  // Procurement
  placePurchaseOrder: (
    supplierId: string,
    productId: string,
    quantity: number,
  ) => { ok: boolean; reason?: string };

  // Sales contracts
  acceptSalesContract: (contractId: string) => boolean;
  fulfillContract: (
    contractId: string,
    fromWarehouseId: string,
    mode: TransportModeType,
  ) => { ok: boolean; reason?: string };
  cancelSalesContract: (contractId: string) => void;

  // Cargo shipments (manual from RouteModal)
  dispatchCargoShipment: (params: {
    routeId: string;
    mode: TransportModeType;
    cargo: CargoItem[];
    fromWarehouseId: string;
    description: string;
  }) => { ok: boolean; reason?: string };

  // Events
  triggerEvent: (templateId?: string) => void;
  resolveEvent: (templateId: string, choiceId: string) => void;
  closeEventModal: () => void;
  /** DEV: instantly fill salesHistory with synthetic data for ABC/XYZ demo. */
  injectDemoSales: () => void;

  // Tutorial
  startTutorial: () => void;
  nextTutorialStep: () => void;
  prevTutorialStep: () => void;
  skipTutorial: () => void;
  finishTutorial: () => void;

  // Warehouse build mode
  enterBuildMode: () => void;
  exitBuildMode: () => void;
  selectTool: (tool: BuildModeTool) => void;
  placeObject: (
    type: WarehouseObjectType,
    position: { x: number; y: number },
    rotation: Rotation,
  ) => boolean;
  removeObject: (objectId: string) => boolean;
  paintTile: (x: number, y: number, tileType: WarehouseTileType) => boolean;
  eraseTile: (x: number, y: number) => void;

  showToast: (toast: Omit<Toast, 'id'> & { id?: string }) => void;
  dismissToast: (id: string) => void;
}

function freshGameState(): GameState {
  const wh = createStarterWarehouse();
  const startDate = new Date(GAME_START_DATE.getTime());
  // Seed 3 contracts so the player has visible work from minute one.
  const seedContracts: SalesContract[] = [];
  for (let i = 0; i < 3; i++) {
    const c = generateRandomContract(startDate);
    if (c) seedContracts.push(c);
  }
  return {
    gameDate: new Date(GAME_START_DATE.getTime()),
    startDate,
    cash: STARTING_CASH,
    speed: 'normal',
    status: 'playing',
    daysInBankruptcy: 0,
    workersCount: STARTING_WORKERS,
    assets: { ...STARTING_ASSETS },
    monthsCompleted: 0,
    gameOverReason: null,
    warehouses: [wh],
    activeWarehouseId: wh.id,
    buildMode: {
      isActive: false,
      selectedTool: null,
      previousSpeed: null,
    },
    activeView: 'warehouse',
    shipments: [],
    selectedCityId: null,
    selectedRouteId: null,
    purchaseOrders: [],
    salesContracts: seedContracts,
    contractGeneratorLastTick: startDate.toISOString(),
    activeEffects: [],
    eventScheduler: {
      lastTriggerDate: startDate.toISOString(),
      nextScheduledDate: new Date(startDate.getTime() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      triggerCountThisMonth: 0,
      lastEventId: null,
    },
    salesHistory: [],
    pendingEventModal: null,
    tutorial: { isActive: false, currentStep: 0 },
  };
}

const TUTORIAL_COMPLETED_KEY = 'tt-tutorial-completed';

function findActiveWarehouse<T extends { warehouses: Warehouse[]; activeWarehouseId: string }>(
  s: T,
): Warehouse | undefined {
  return s.warehouses.find((w) => w.id === s.activeWarehouseId);
}

export const useGameStore = create<GameStore>()(
  subscribeWithSelector(
    immer((set, get) => ({
      ...freshGameState(),
      speed: 'paused',
      status: 'menu',
      currentScreen: 'menu',
      toasts: [],
      pauseResumeSpeed: 'normal',
      hasSaveOnDisk: false,
      isSaving: false,

      setScreen: (currentScreen) =>
        set((s) => {
          s.currentScreen = currentScreen;
        }),

      setSpeed: (speed) => {
        set((s) => {
          if (s.status !== 'playing' && s.status !== 'paused') return;
          s.speed = speed;
          s.status = speed === 'paused' ? 'paused' : 'playing';
          if (speed !== 'paused') s.pauseResumeSpeed = speed;
        });
        gameClock.setSpeed(get().speed);
      },

      pauseGame: () => get().setSpeed('paused'),

      resumeGame: () => {
        const prev = get().pauseResumeSpeed;
        get().setSpeed(prev === 'paused' ? 'normal' : prev);
      },

      togglePause: () => {
        const s = get();
        if (s.speed === 'paused') get().resumeGame();
        else get().pauseGame();
      },

      startNewGame: async () => {
        await deleteFromIDB();
        const tutorialDone =
          typeof window !== 'undefined' &&
          window.localStorage.getItem(TUTORIAL_COMPLETED_KEY) === 'true';
        set((s) => {
          Object.assign(s, freshGameState());
          s.currentScreen = 'game';
          s.toasts = [];
          s.pauseResumeSpeed = 'normal';
          s.hasSaveOnDisk = false;
          if (!tutorialDone) {
            s.tutorial.isActive = true;
            s.tutorial.currentStep = 0;
            // Pause game while tutorial overlays the UI
            s.speed = 'paused';
            s.status = 'paused';
          }
        });
        gameClock.setSpeed(get().speed);
      },

      loadGame: async () => {
        const result = await loadFromIDB();
        if (!result) {
          get().showToast({ type: 'error', title: 'toast.loadFailed' });
          return false;
        }
        set((s) => {
          Object.assign(s, result.state);
          s.currentScreen = 'game';
          s.status = 'paused';
          s.speed = 'paused';
          s.pauseResumeSpeed =
            result.state.speed === 'paused' ? 'normal' : result.state.speed;
          s.toasts = [];
          s.hasSaveOnDisk = true;
          // Graceful migration: ensure warehouses exist
          if (!s.warehouses || s.warehouses.length === 0) {
            const wh = createStarterWarehouse();
            s.warehouses = [wh];
            s.activeWarehouseId = wh.id;
          }
          if (!s.buildMode) {
            s.buildMode = { isActive: false, selectedTool: null, previousSpeed: null };
          } else {
            // Never restore an active build mode
            s.buildMode.isActive = false;
            s.buildMode.selectedTool = null;
            s.buildMode.previousSpeed = null;
          }
          // Migration: shipments / activeView / selections
          if (!s.activeView) s.activeView = 'warehouse';
          if (!Array.isArray(s.shipments)) s.shipments = [];
          s.selectedCityId = null;
          s.selectedRouteId = null;
          if (!Array.isArray(s.purchaseOrders)) s.purchaseOrders = [];
          if (!Array.isArray(s.salesContracts)) s.salesContracts = [];
          if (!s.contractGeneratorLastTick) {
            s.contractGeneratorLastTick = s.gameDate.toISOString();
          }
          for (const w of s.warehouses) {
            if (!Array.isArray(w.inventory)) w.inventory = [];
          }
          // P5 migration
          if (!Array.isArray(s.activeEffects)) s.activeEffects = [];
          if (!Array.isArray(s.salesHistory)) s.salesHistory = [];
          if (!s.eventScheduler) {
            s.eventScheduler = {
              lastTriggerDate: s.gameDate.toISOString(),
              nextScheduledDate: new Date(
                s.gameDate.getTime() + 20 * 24 * 60 * 60 * 1000,
              ).toISOString(),
              triggerCountThisMonth: 0,
              lastEventId: null,
            };
          }
          if (s.pendingEventModal === undefined) s.pendingEventModal = null;
          if (!s.tutorial) s.tutorial = { isActive: false, currentStep: 0 };
          else {
            // Never restore active tutorial across loads
            s.tutorial.isActive = false;
          }
        });
        gameClock.setSpeed('paused');
        get().showToast({ type: 'success', title: 'toast.loaded' });
        return true;
      },

      saveGame: async () => {
        const state = get();
        set((s) => {
          s.isSaving = true;
        });
        try {
          const snapshot: GameState = {
            gameDate: state.gameDate,
            startDate: state.startDate,
            cash: state.cash,
            speed: state.speed,
            status: state.status,
            daysInBankruptcy: state.daysInBankruptcy,
            workersCount: state.workersCount,
            assets: state.assets,
            monthsCompleted: state.monthsCompleted,
            gameOverReason: state.gameOverReason,
            warehouses: state.warehouses,
            activeWarehouseId: state.activeWarehouseId,
            buildMode: {
              isActive: false,
              selectedTool: null,
              previousSpeed: null,
            },
            activeView: state.activeView,
            shipments: state.shipments,
            selectedCityId: null,
            selectedRouteId: null,
            purchaseOrders: state.purchaseOrders,
            salesContracts: state.salesContracts,
            contractGeneratorLastTick: state.contractGeneratorLastTick,
            activeEffects: state.activeEffects,
            eventScheduler: state.eventScheduler,
            salesHistory: state.salesHistory,
            pendingEventModal: state.pendingEventModal,
            tutorial: { isActive: false, currentStep: 0 },
          };
          await saveToIDB(snapshot);
          set((s) => {
            s.hasSaveOnDisk = true;
          });
          return true;
        } catch (err) {
          console.error('[saveGame]', err);
          get().showToast({ type: 'error', title: 'toast.saveFailed' });
          return false;
        } finally {
          set((s) => {
            s.isSaving = false;
          });
        }
      },

      refreshHasSave: async () => {
        const exists = await hasSave();
        set((s) => {
          s.hasSaveOnDisk = exists;
        });
      },

      deleteSave: async () => {
        await deleteFromIDB();
        set((s) => {
          s.hasSaveOnDisk = false;
        });
      },

      returnToMenu: () => {
        set((s) => {
          s.currentScreen = 'menu';
          s.speed = 'paused';
        });
        gameClock.setSpeed('paused');
      },

      tick: () => {
        const before = get();
        if (before.status !== 'playing') return;

        const nextDate = new Date(before.gameDate.getTime() + 60 * 60 * 1000);
        const crossedMidnight =
          nextDate.getDate() !== before.gameDate.getDate() ||
          nextDate.getMonth() !== before.gameDate.getMonth() ||
          nextDate.getFullYear() !== before.gameDate.getFullYear();

        set((s) => {
          s.gameDate = nextDate;
        });

        // Resolve any shipments whose arrival time has passed (every hour).
        resolveDueShipments(set, get, nextDate);

        // Expire effects whose endDate has passed (every hour).
        expireEffects(set, get, nextDate);

        if (!crossedMidnight) return;

        const after = get();
        const breakdown = calculateDailyExpenses(after);

        set((s) => {
          s.cash -= breakdown.total;
          if (s.cash < BANKRUPTCY_THRESHOLD) {
            s.daysInBankruptcy += 1;
          } else {
            s.daysInBankruptcy = 0;
          }
        });

        const daysSinceStart = Math.floor(
          (get().gameDate.getTime() - get().startDate.getTime()) / (24 * 60 * 60 * 1000),
        );
        const dayOfRun = daysSinceStart + 1;
        const monthsDone = Math.floor(daysSinceStart / DAYS_PER_MONTH);

        set((s) => {
          s.monthsCompleted = monthsDone;
        });

        get().showToast({
          type: 'info',
          title: 'toast.dayStart',
          params: { day: dayOfRun },
        });

        if (get().daysInBankruptcy >= BANKRUPTCY_DAYS_LIMIT) {
          finalizeGameOver(set, 'gameover', 'bankruptcy');
          void saveSnapshot(get);
          return;
        }

        if (monthsDone >= TOTAL_GAME_MONTHS) {
          const won = isVictory(get());
          finalizeGameOver(set, won ? 'victory' : 'gameover', won ? null : 'timeUp');
          void saveSnapshot(get);
          return;
        }

        const ds = get().daysInBankruptcy;
        if (ds > 0 && ds < BANKRUPTCY_DAYS_LIMIT) {
          get().showToast({
            type: 'warning',
            title: 'toast.bankruptcyDay',
            params: { day: ds, total: BANKRUPTCY_DAYS_LIMIT },
          });
        }

        // Contract lifecycle: expire/fail/generate
        processContractLifecycle(set, get, nextDate);

        // Event scheduling
        if (shouldScheduleNextEvent(get())) {
          get().triggerEvent();
        }

        void saveSnapshot(get);
      },

      // ----- Map / shipments -----

      setActiveView: (view) =>
        set((s) => {
          s.activeView = view;
          // Leaving warehouse view also cancels build mode
          if (view !== 'warehouse' && s.buildMode.isActive) {
            s.buildMode.isActive = false;
            s.buildMode.selectedTool = null;
            const prev = s.buildMode.previousSpeed;
            s.buildMode.previousSpeed = null;
            if (prev && prev !== 'paused') {
              s.speed = prev;
              s.status = 'playing';
              gameClock.setSpeed(prev);
            }
          }
        }),

      openCityModal: (cityId) =>
        set((s) => {
          s.selectedCityId = cityId;
        }),

      closeCityModal: () =>
        set((s) => {
          s.selectedCityId = null;
        }),

      openRouteModal: (routeId) =>
        set((s) => {
          s.selectedRouteId = routeId;
          s.selectedCityId = null;
        }),

      closeRouteModal: () =>
        set((s) => {
          s.selectedRouteId = null;
        }),

      dispatchShipment: ({ routeId, mode, cargoTons, description }) => {
        const s = get();
        const route = findRouteById(routeId);
        if (!route) return { ok: false, reason: 'route-not-found' };
        if (!route.availableModes.includes(mode)) {
          get().showToast({
            type: 'error',
            title: 'shipment.toast.modeUnavailable',
          });
          return { ok: false, reason: 'mode-unavailable' };
        }
        const m = TRANSPORT_MODES[mode];
        if (cargoTons <= 0) return { ok: false, reason: 'no-cargo' };
        if (cargoTons > m.capacityTons) {
          get().showToast({
            type: 'error',
            title: 'shipment.toast.overCapacity',
            params: { max: m.capacityTons },
          });
          return { ok: false, reason: 'over-capacity' };
        }
        const cost = calculateShipmentCost(route, mode, cargoTons);
        if (s.cash < cost) {
          get().showToast({
            type: 'error',
            title: 'shipment.toast.notEnoughCash',
          });
          return { ok: false, reason: 'no-cash' };
        }
        const shipment: Shipment = createShipment({
          route,
          mode,
          cargoTons,
          currentGameTime: s.gameDate,
          cargoDescription: description,
          purpose: 'manual',
        });
        set((draft) => {
          draft.shipments.push(shipment);
          draft.cash -= cost;
        });
        const from = findCity(route.fromCityId)?.name ?? route.fromCityId;
        const to = findCity(route.toCityId)?.name ?? route.toCityId;
        get().showToast({
          type: 'success',
          title: 'shipment.toast.dispatched',
          params: { from, to, cost },
        });
        return { ok: true };
      },

      // ----- Procurement -----

      placePurchaseOrder: (supplierId, productId, quantity) => {
        const s = get();
        const supplier = getSupplier(supplierId);
        const product = getProduct(productId);
        if (!supplier || !product) return { ok: false, reason: 'not-found' };
        if (!supplier.productIds.includes(productId)) {
          get().showToast({ type: 'error', title: 'procurement.toast.notInCatalog' });
          return { ok: false, reason: 'not-in-catalog' };
        }
        if (quantity < supplier.minOrderQuantity) {
          get().showToast({
            type: 'error',
            title: 'procurement.toast.belowMin',
            params: { min: supplier.minOrderQuantity },
          });
          return { ok: false, reason: 'below-min' };
        }
        const priceMod = getPriceMultiplierFor(s, product, supplier);
        const pricePerUnit = Math.round(
          product.basePrice * supplier.priceMultiplier * priceMod,
        );
        const totalCost = pricePerUnit * quantity;
        if (s.cash < totalCost) {
          get().showToast({ type: 'error', title: 'procurement.toast.notEnoughCash' });
          return { ok: false, reason: 'no-cash' };
        }
        const destWh = s.warehouses.find((w) => w.id === s.activeWarehouseId);
        if (!destWh) return { ok: false, reason: 'no-warehouse' };
        const hasDockInDest = destWh.objects.some((o) => o.type === 'dock');
        if (!hasDockInDest) {
          get().showToast({ type: 'error', title: 'procurement.toast.noDock' });
          return { ok: false, reason: 'no-dock' };
        }
        // Route supplier → player hub (Moscow)
        const route = findRoute(supplier.cityId, destWh.city);
        if (!route) {
          get().showToast({ type: 'error', title: 'procurement.toast.noRoute' });
          return { ok: false, reason: 'no-route' };
        }
        const mode: TransportModeType = route.availableModes.includes('truck')
          ? 'truck'
          : (route.availableModes[0] ?? 'truck');
        const cargo: CargoItem[] = [{ productId, quantity }];
        const cargoTons = Math.max(0.1, (product.kgPerUnit * quantity) / 1000);

        if (isRouteBlocked(s.activeEffects, route.id)) {
          get().showToast({ type: 'error', title: 'procurement.toast.routeBlocked' });
          return { ok: false, reason: 'route-blocked' };
        }
        const supplierLeadBonus = getSupplierLeadTimeBonus(s.activeEffects, supplier.id);
        const routeMult = getRouteTimeMultiplier(s.activeEffects, route.id);
        const baseShipment = createShipment({
          route,
          mode,
          cargoTons,
          currentGameTime: s.gameDate,
          cargoDescription: `${product.emoji} ${product.name} × ${quantity}`,
          cargo,
          purpose: 'procurement',
          destinationWarehouseId: destWh.id,
          fromCityId: supplier.cityId,
          toCityId: destWh.city,
          processingDays: supplier.leadTimeDays + supplierLeadBonus,
        });
        const dep = new Date(baseShipment.departureTime).getTime();
        const arr = new Date(baseShipment.arrivalTime).getTime();
        const processingMs = (supplier.leadTimeDays + supplierLeadBonus) * 24 * 60 * 60 * 1000;
        const transitMs = (arr - dep - processingMs) * routeMult;
        // Reliability dice: effective = supplier.reliability - effect penalty.
        // On miss, add 12-48 game hours of random delay.
        const reliabilityPenalty = getSupplierReliabilityPenalty(s.activeEffects, supplier.id);
        const effectiveReliability = Math.max(0.2, supplier.reliability - reliabilityPenalty);
        const reliabilityDelayMs =
          Math.random() > effectiveReliability
            ? (12 + Math.random() * 36) * 60 * 60 * 1000
            : 0;
        if (reliabilityDelayMs > 0) {
          get().showToast({
            type: 'warning',
            title: 'procurement.toast.delayed',
            params: { hours: Math.round(reliabilityDelayMs / 3_600_000), supplier: supplier.name },
          });
        }
        const shipment = {
          ...baseShipment,
          arrivalTime: new Date(dep + processingMs + transitMs + reliabilityDelayMs).toISOString(),
        };

        const orderId = nanoid(8);
        const po: PurchaseOrder = {
          id: orderId,
          supplierId,
          productId,
          quantity,
          pricePerUnit,
          totalCost,
          orderDate: s.gameDate.toISOString(),
          expectedArrival: shipment.arrivalTime,
          shipmentId: shipment.id,
          destinationWarehouseId: destWh.id,
          status: 'in-transit',
        };
        // Link shipment back to PO
        shipment.relatedOrderId = orderId;

        set((draft) => {
          draft.cash -= totalCost;
          draft.purchaseOrders.push(po);
          draft.shipments.push(shipment);
        });
        get().showToast({
          type: 'success',
          title: 'procurement.toast.placed',
          params: { product: product.name, qty: quantity, supplier: supplier.name },
        });
        return { ok: true };
      },

      // ----- Sales contracts -----

      acceptSalesContract: (contractId) => {
        const s = get();
        const c = s.salesContracts.find((x) => x.id === contractId);
        if (!c || c.status !== 'available') return false;
        const fulfillDeadline = new Date(s.gameDate);
        fulfillDeadline.setDate(fulfillDeadline.getDate() + c.fulfillDays);
        set((draft) => {
          const target = draft.salesContracts.find((x) => x.id === contractId);
          if (!target) return;
          target.status = 'accepted';
          target.acceptedDate = draft.gameDate.toISOString();
          target.fulfillDeadline = fulfillDeadline.toISOString();
        });
        const product = getProduct(c.productId);
        const city = findCity(c.cityId);
        get().showToast({
          type: 'success',
          title: 'contract.toast.accepted',
          params: { qty: c.quantity, product: product?.name ?? c.productId, city: city?.name ?? c.cityId },
        });
        return true;
      },

      fulfillContract: (contractId, fromWarehouseId, mode) => {
        const s = get();
        const contract = s.salesContracts.find((x) => x.id === contractId);
        if (!contract || contract.status !== 'accepted') {
          return { ok: false, reason: 'not-accepted' };
        }
        const wh = s.warehouses.find((w) => w.id === fromWarehouseId);
        if (!wh) return { ok: false, reason: 'no-warehouse' };
        const inv = getInventoryItem(wh, contract.productId);
        if (!inv || inv.quantity < contract.quantity) {
          get().showToast({ type: 'error', title: 'contract.toast.notEnoughStock' });
          return { ok: false, reason: 'not-enough-stock' };
        }
        const route = findRoute(wh.city, contract.cityId);
        if (!route || !route.availableModes.includes(mode)) {
          get().showToast({ type: 'error', title: 'contract.toast.noRoute' });
          return { ok: false, reason: 'no-route' };
        }
        if (isRouteBlocked(s.activeEffects, route.id)) {
          get().showToast({ type: 'error', title: 'contract.toast.routeBlocked' });
          return { ok: false, reason: 'route-blocked' };
        }
        const product = getProduct(contract.productId);
        if (!product) return { ok: false, reason: 'no-product' };
        const cargoTons = Math.max(0.1, (product.kgPerUnit * contract.quantity) / 1000);
        const modeCfg = TRANSPORT_MODES[mode];
        if (cargoTons > modeCfg.capacityTons) {
          get().showToast({
            type: 'error',
            title: 'shipment.toast.overCapacity',
            params: { max: modeCfg.capacityTons },
          });
          return { ok: false, reason: 'over-capacity' };
        }
        const shipCost = calculateShipmentCost(route, mode, cargoTons);
        if (s.cash < shipCost) {
          get().showToast({ type: 'error', title: 'shipment.toast.notEnoughCash' });
          return { ok: false, reason: 'no-cash' };
        }
        const cargo: CargoItem[] = [{ productId: contract.productId, quantity: contract.quantity }];
        const baseShip = createShipment({
          route,
          mode,
          cargoTons,
          currentGameTime: s.gameDate,
          cargoDescription: `${product.emoji} ${product.name} × ${contract.quantity}`,
          cargo,
          purpose: 'contract',
          relatedOrderId: contract.id,
          fromCityId: wh.city,
          toCityId: contract.cityId,
        });
        const routeMult = getRouteTimeMultiplier(s.activeEffects, route.id);
        const dep = new Date(baseShip.departureTime).getTime();
        const arr = new Date(baseShip.arrivalTime).getTime();
        const shipment = {
          ...baseShip,
          arrivalTime: new Date(dep + (arr - dep) * routeMult).toISOString(),
        };

        set((draft) => {
          const w = draft.warehouses.find((x) => x.id === fromWarehouseId);
          if (!w) return;
          removeInventory(w, contract.productId, contract.quantity);
          draft.cash -= shipCost;
          draft.shipments.push(shipment);
          const target = draft.salesContracts.find((x) => x.id === contractId);
          if (target) target.fulfilledByShipmentId = shipment.id;
        });
        get().showToast({
          type: 'success',
          title: 'contract.toast.dispatched',
          params: { product: product.name, qty: contract.quantity },
        });
        return { ok: true };
      },

      cancelSalesContract: (contractId) => {
        const s = get();
        const c = s.salesContracts.find((x) => x.id === contractId);
        if (!c) return;
        if (c.status === 'available') {
          set((draft) => {
            draft.salesContracts = draft.salesContracts.filter((x) => x.id !== contractId);
          });
          return;
        }
        if (c.status === 'accepted') {
          const penalty = Math.round(c.penaltyForFailure * 0.5);
          set((draft) => {
            const target = draft.salesContracts.find((x) => x.id === contractId);
            if (!target) return;
            target.status = 'failed';
            draft.cash -= penalty;
          });
          get().showToast({
            type: 'warning',
            title: 'contract.toast.cancelled',
            params: { penalty },
          });
        }
      },

      // ----- Manual cargo dispatch from RouteModal -----

      dispatchCargoShipment: ({ routeId, mode, cargo, fromWarehouseId, description }) => {
        const s = get();
        const route = findRouteById(routeId);
        if (!route) return { ok: false, reason: 'no-route' };
        if (!route.availableModes.includes(mode)) {
          get().showToast({ type: 'error', title: 'shipment.toast.modeUnavailable' });
          return { ok: false, reason: 'mode-unavailable' };
        }
        const wh = s.warehouses.find((w) => w.id === fromWarehouseId);
        if (!wh) return { ok: false, reason: 'no-warehouse' };
        // Verify inventory
        for (const c of cargo) {
          const inv = getInventoryItem(wh, c.productId);
          if (!inv || inv.quantity < c.quantity) {
            get().showToast({ type: 'error', title: 'contract.toast.notEnoughStock' });
            return { ok: false, reason: 'not-enough-stock' };
          }
        }
        const cargoTons = calculateCargoTons(cargo);
        if (cargoTons <= 0) return { ok: false, reason: 'no-cargo' };
        const modeCfg = TRANSPORT_MODES[mode];
        if (cargoTons > modeCfg.capacityTons) {
          get().showToast({
            type: 'error',
            title: 'shipment.toast.overCapacity',
            params: { max: modeCfg.capacityTons },
          });
          return { ok: false, reason: 'over-capacity' };
        }
        const shipCost = calculateShipmentCost(route, mode, cargoTons);
        if (s.cash < shipCost) {
          get().showToast({ type: 'error', title: 'shipment.toast.notEnoughCash' });
          return { ok: false, reason: 'no-cash' };
        }
        if (isRouteBlocked(s.activeEffects, route.id)) {
          get().showToast({ type: 'error', title: 'contract.toast.routeBlocked' });
          return { ok: false, reason: 'route-blocked' };
        }
        const baseShipment = createShipment({
          route,
          mode,
          cargoTons,
          currentGameTime: s.gameDate,
          cargoDescription: description,
          cargo,
          purpose: 'manual',
          fromCityId: wh.city,
          toCityId: route.fromCityId === wh.city ? route.toCityId : route.fromCityId,
        });
        const routeMult = getRouteTimeMultiplier(s.activeEffects, route.id);
        const depMs = new Date(baseShipment.departureTime).getTime();
        const arrMs = new Date(baseShipment.arrivalTime).getTime();
        const shipment = {
          ...baseShipment,
          arrivalTime: new Date(depMs + (arrMs - depMs) * routeMult).toISOString(),
        };
        set((draft) => {
          const w = draft.warehouses.find((x) => x.id === fromWarehouseId);
          if (!w) return;
          for (const c of cargo) removeInventory(w, c.productId, c.quantity);
          draft.cash -= shipCost;
          draft.shipments.push(shipment);
        });
        get().showToast({
          type: 'success',
          title: 'shipment.toast.dispatched',
          params: {
            from: findCity(shipment.fromCityId)?.name ?? shipment.fromCityId,
            to: findCity(shipment.toCityId)?.name ?? shipment.toCityId,
            cost: shipCost,
          },
        });
        return { ok: true };
      },

      // ----- Build mode actions -----

      enterBuildMode: () => {
        const s = get();
        if (s.status !== 'playing' && s.status !== 'paused') return;
        const prev = s.speed;
        set((draft) => {
          draft.buildMode.isActive = true;
          draft.buildMode.previousSpeed = prev;
          draft.buildMode.selectedTool = null;
          if (prev !== 'paused') {
            draft.speed = 'paused';
            draft.status = 'paused';
          }
        });
        gameClock.setSpeed('paused');
      },

      exitBuildMode: () => {
        const prev = get().buildMode.previousSpeed;
        set((draft) => {
          draft.buildMode.isActive = false;
          draft.buildMode.selectedTool = null;
          draft.buildMode.previousSpeed = null;
          if (prev && prev !== 'paused') {
            draft.speed = prev;
            draft.status = 'playing';
          }
        });
        if (prev && prev !== 'paused') gameClock.setSpeed(prev);
      },

      selectTool: (tool) =>
        set((s) => {
          s.buildMode.selectedTool = tool;
        }),

      placeObject: (type, position, rotation) => {
        const s = get();
        const wh = findActiveWarehouse(s);
        if (!wh) return false;
        const spec = OBJECT_SPECS[type];
        if (!canPlaceObject(wh, spec, position, rotation)) {
          get().showToast({
            type: 'error',
            title: 'warehouse.toast.cantPlace',
          });
          return false;
        }
        if (s.cash < spec.cost) {
          get().showToast({
            type: 'error',
            title: 'warehouse.toast.notEnoughCash',
          });
          return false;
        }
        const obj: PlacedObject = {
          id: nanoid(8),
          type,
          position,
          rotation,
        };
        set((draft) => {
          const w = draft.warehouses.find((x) => x.id === draft.activeWarehouseId);
          if (!w) return;
          w.objects.push(obj);
          draft.cash -= spec.cost;
        });
        get().showToast({
          type: 'success',
          title: 'warehouse.toast.placed',
          params: { name: spec.name },
        });
        return true;
      },

      removeObject: (objectId) => {
        const s = get();
        const wh = findActiveWarehouse(s);
        if (!wh) return false;
        const obj = wh.objects.find((o) => o.id === objectId);
        if (!obj) return false;
        const spec = OBJECT_SPECS[obj.type];
        const refund = Math.round(spec.cost * ERASE_REFUND_RATIO);
        set((draft) => {
          const w = draft.warehouses.find((x) => x.id === draft.activeWarehouseId);
          if (!w) return;
          w.objects = w.objects.filter((o) => o.id !== objectId);
          draft.cash += refund;
        });
        get().showToast({
          type: 'info',
          title: 'warehouse.toast.removed',
          params: { name: spec.name },
        });
        return true;
      },

      paintTile: (x, y, tileType) => {
        const s = get();
        const wh = findActiveWarehouse(s);
        if (!wh) return false;
        if (x < 0 || y < 0 || x >= wh.gridWidth || y >= wh.gridHeight) return false;
        let cost = 0;
        if (tileType === 'wall') cost = ZONE_COSTS.wall;
        else if (tileType === 'zone-a' || tileType === 'zone-b' || tileType === 'zone-c')
          cost = ZONE_COSTS[tileType];
        if (s.cash < cost) {
          get().showToast({
            type: 'error',
            title: 'warehouse.toast.notEnoughCash',
          });
          return false;
        }
        set((draft) => {
          const w = draft.warehouses.find((x2) => x2.id === draft.activeWarehouseId);
          if (!w) return;
          const row = w.tiles[y];
          if (!row) return;
          row[x] = tileType;
          draft.cash -= cost;
        });
        return true;
      },

      eraseTile: (x, y) =>
        set((draft) => {
          const w = draft.warehouses.find((x2) => x2.id === draft.activeWarehouseId);
          if (!w) return;
          const row = w.tiles[y];
          if (!row) return;
          if (x < 0 || y < 0 || x >= w.gridWidth || y >= w.gridHeight) return;
          row[x] = 'empty';
        }),

      // ----- Events -----

      triggerEvent: (templateId) => {
        const s = get();
        const template = templateId
          ? getEventTemplate(templateId)
          : pickRandomEvent(s.eventScheduler.lastEventId);
        if (!template) return;
        // Reschedule
        const monthN = selectCurrentMonth(s);
        const next = computeNextEventDate(s.gameDate, monthN);
        set((draft) => {
          draft.eventScheduler.lastEventId = template.id;
          draft.eventScheduler.lastTriggerDate = draft.gameDate.toISOString();
          draft.eventScheduler.nextScheduledDate = next.toISOString();
          draft.eventScheduler.triggerCountThisMonth += 1;
        });
        if (template.choices && template.choices.length > 0) {
          // Pause game until player decides
          set((draft) => {
            draft.pendingEventModal = template.id;
            if (draft.speed !== 'paused') {
              draft.buildMode.previousSpeed = draft.speed;
              draft.speed = 'paused';
              draft.status = 'paused';
            }
          });
          gameClock.setSpeed('paused');
        } else {
          // Apply auto effects
          applyTemplateEffects(set, get, template, null);
        }
        get().showToast({
          type: 'info',
          title: 'event.toast.triggered',
          description: template.newsHeadline,
          rawDescription: true,
        });
      },

      resolveEvent: (templateId, choiceId) => {
        const template = getEventTemplate(templateId);
        if (!template) return;
        applyTemplateEffects(set, get, template, choiceId);
        set((draft) => {
          draft.pendingEventModal = null;
          // Restore speed if we paused for the modal
          const prev = draft.buildMode.previousSpeed;
          if (prev && prev !== 'paused') {
            draft.speed = prev;
            draft.status = 'playing';
            draft.buildMode.previousSpeed = null;
          }
        });
        const speedNow = get().speed;
        if (speedNow !== 'paused') gameClock.setSpeed(speedNow);
      },

      closeEventModal: () =>
        set((s) => {
          s.pendingEventModal = null;
        }),

      injectDemoSales: () => {
        if (!import.meta.env.DEV) return;
        const now = get().gameDate;
        const demo = buildDemoSalesHistory(now);
        set((draft) => {
          draft.salesHistory = demo as unknown as SalesRecord[];
        });
      },

      // ----- Tutorial -----

      startTutorial: () => {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(TUTORIAL_COMPLETED_KEY);
        }
        set((s) => {
          s.tutorial.isActive = true;
          s.tutorial.currentStep = 0;
        });
      },
      nextTutorialStep: () =>
        set((s) => {
          s.tutorial.currentStep += 1;
        }),
      prevTutorialStep: () =>
        set((s) => {
          s.tutorial.currentStep = Math.max(0, s.tutorial.currentStep - 1);
        }),
      skipTutorial: () => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(TUTORIAL_COMPLETED_KEY, 'true');
        }
        set((s) => {
          s.tutorial.isActive = false;
          s.tutorial.currentStep = 0;
        });
      },
      finishTutorial: () => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(TUTORIAL_COMPLETED_KEY, 'true');
        }
        set((s) => {
          s.tutorial.isActive = false;
          s.tutorial.currentStep = 0;
        });
      },

      showToast: ({ id, type, title, description, params, rawDescription }) =>
        set((s) => {
          const newId = id ?? nanoid(8);
          s.toasts.push({ id: newId, type, title, description, params, rawDescription });
          if (s.toasts.length > 40) s.toasts.shift();
        }),

      dismissToast: (id) =>
        set((s) => {
          s.toasts = s.toasts.filter((t) => t.id !== id);
        }),
    })),
  ),
);

function finalizeGameOver(
  set: (fn: (draft: GameStore) => void) => void,
  status: Extract<GameStatus, 'victory' | 'gameover'>,
  reason: GameOverReason | null,
) {
  set((s) => {
    s.status = status;
    s.speed = 'paused';
    s.gameOverReason = reason;
  });
  gameClock.setSpeed('paused');
}

async function saveSnapshot(get: () => GameStore) {
  try {
    await get().saveGame();
  } catch (err) {
    console.error('[autoSave]', err);
  }
}

/** Mark shipments whose arrival has elapsed; resolve effects exactly once. */
function resolveDueShipments(
  set: (fn: (draft: GameStore) => void) => void,
  get: () => GameStore,
  now: Date,
) {
  const due = get().shipments.filter((sh) => isShipmentDue(sh, now) && !sh.resolved);
  if (due.length === 0) return;

  set((draft) => {
    for (const sh of draft.shipments) {
      if (!isShipmentDue(sh, now) || sh.resolved) continue;
      sh.status = 'delivered';
      sh.resolved = true;

      if (sh.purpose === 'procurement' && sh.destinationWarehouseId) {
        const wh = draft.warehouses.find((w) => w.id === sh.destinationWarehouseId);
        const po = draft.purchaseOrders.find((p) => p.id === sh.relatedOrderId);
        if (wh && po) {
          for (const c of sh.cargo) {
            addInventory(wh, c.productId, c.quantity, po.pricePerUnit);
          }
          po.status = 'delivered';
        }
      } else if (sh.purpose === 'contract' && sh.relatedOrderId) {
        const c = draft.salesContracts.find((x) => x.id === sh.relatedOrderId);
        if (c && c.status === 'accepted') {
          c.status = 'fulfilled';
          c.fulfilledDate = now.toISOString();
          c.fulfilledByShipmentId = sh.id;
          draft.cash += c.totalRevenue;
          // Record sale for ABC/XYZ analytics
          const rec: SalesRecord = {
            date: now.toISOString(),
            productId: c.productId,
            cityId: c.cityId,
            quantity: c.quantity,
            revenue: c.totalRevenue,
            contractId: c.id,
          };
          draft.salesHistory.push(rec);
          if (draft.salesHistory.length > 5000) draft.salesHistory.shift();
        }
      }
    }
  });

  // Emit toasts after the immer transaction
  const state = get();
  for (const sh of due) {
    const from = findCity(sh.fromCityId)?.name ?? sh.fromCityId;
    const to = findCity(sh.toCityId)?.name ?? sh.toCityId;
    if (sh.purpose === 'contract') {
      const c = state.salesContracts.find((x) => x.id === sh.relatedOrderId);
      state.showToast({
        type: 'success',
        title: 'contract.toast.fulfilled',
        params: { revenue: c?.totalRevenue ?? 0 },
      });
    } else if (sh.purpose === 'procurement') {
      state.showToast({
        type: 'success',
        title: 'procurement.toast.delivered',
        params: { description: sh.cargoDescription },
      });
    } else {
      state.showToast({
        type: 'success',
        title: 'shipment.toast.delivered',
        params: { description: sh.cargoDescription, from, to },
      });
    }
  }
}

/** At each midnight: expire available contracts past accept deadline, fail
 *  accepted contracts past fulfill deadline, generate new ones on cadence. */
function processContractLifecycle(
  set: (fn: (draft: GameStore) => void) => void,
  get: () => GameStore,
  now: Date,
) {
  const s = get();
  // Expirations / failures
  const toExpire: string[] = [];
  const toFail: Array<{ id: string; penalty: number; productId: string }> = [];
  for (const c of s.salesContracts) {
    if (c.status === 'available' && now.getTime() > new Date(c.acceptDeadline).getTime()) {
      toExpire.push(c.id);
    } else if (
      c.status === 'accepted' &&
      c.fulfillDeadline &&
      now.getTime() > new Date(c.fulfillDeadline).getTime()
    ) {
      // Grace: don't fail a contract whose shipment is already in flight —
      // the cargo is on the way, just running late. Only fail if no
      // shipment was dispatched (player forgot) OR if the shipment failed.
      if (c.fulfilledByShipmentId) {
        const sh = s.shipments.find((x) => x.id === c.fulfilledByShipmentId);
        if (sh && sh.status === 'in-transit') continue;
      }
      toFail.push({ id: c.id, penalty: c.penaltyForFailure, productId: c.productId });
    }
  }
  if (toExpire.length || toFail.length) {
    set((draft) => {
      for (const c of draft.salesContracts) {
        if (toExpire.includes(c.id)) c.status = 'expired';
        const failure = toFail.find((f) => f.id === c.id);
        if (failure) c.status = 'failed';
      }
      let totalPenalty = 0;
      for (const f of toFail) totalPenalty += f.penalty;
      draft.cash -= totalPenalty;
    });
    if (toExpire.length > 0) {
      get().showToast({
        type: 'warning',
        title: 'contract.toast.expired',
        params: { count: toExpire.length },
      });
    }
    if (toFail.length > 0) {
      const total = toFail.reduce((a, b) => a + b.penalty, 0);
      get().showToast({
        type: 'error',
        title: 'contract.toast.failed',
        params: { count: toFail.length, penalty: total },
      });
    }
  }

  // Generation cadence
  const activeAvailable = get().salesContracts.filter((c) => c.status === 'available').length;
  if (shouldGenerateContracts(get().contractGeneratorLastTick, now, activeAvailable)) {
    const count = 1 + Math.floor(Math.random() * 3);
    const newOnes: SalesContract[] = [];
    const effects = get().activeEffects;
    for (let i = 0; i < count; i++) {
      const c = generateRandomContract(now, effects);
      if (c) newOnes.push(c);
    }
    set((draft) => {
      draft.salesContracts.push(...newOnes);
      draft.contractGeneratorLastTick = now.toISOString();
    });
    if (newOnes.length > 0) {
      get().showToast({
        type: 'info',
        title: 'contract.toast.new',
        params: { count: newOnes.length },
      });
    }
  }
}

function expireEffects(
  set: (fn: (draft: GameStore) => void) => void,
  get: () => GameStore,
  now: Date,
) {
  const expired = dueExpiredEffects(get().activeEffects, now);
  if (expired.length === 0) return;
  const ids = new Set(expired.map((e) => e.id));
  set((draft) => {
    draft.activeEffects = draft.activeEffects.filter((e) => !ids.has(e.id));
  });
  for (const e of expired) {
    get().showToast({
      type: 'info',
      title: 'event.toast.expired',
      description: e.sourceTitle,
      rawDescription: true,
    });
  }
}

function applyTemplateEffects(
  set: (fn: (draft: GameStore) => void) => void,
  get: () => GameStore,
  template: { id: string; effects: EventEffect[]; choices?: { id: string; effects: EventEffect[] }[]; title: string; emoji: string },
  choiceId: string | null,
) {
  const sev = calculateSeverityModifier(get());
  const effects: EventEffect[] = choiceId
    ? template.choices?.find((c) => c.id === choiceId)?.effects ?? []
    : template.effects;
  for (const eff of effects) {
    if (eff.type === 'instant_cost') {
      const amount = Math.round(eff.magnitude * sev);
      set((draft) => {
        draft.cash -= amount;
      });
      get().showToast({
        type: 'warning',
        title: 'event.toast.cost',
        params: { amount },
      });
      continue;
    }
    if (eff.type === 'instant_revenue') {
      const amount = Math.round(eff.magnitude);
      set((draft) => {
        draft.cash += amount;
      });
      get().showToast({
        type: 'success',
        title: 'event.toast.revenue',
        params: { amount },
      });
      continue;
    }
    // duration effect
    let target = eff.target;
    if (eff.target.type === 'supplier' && (eff.target.ids?.length ?? 0) === 0) {
      const pickedId = randomSupplierId();
      target = { ...eff.target, ids: [pickedId] };
      const picked = getSupplier(pickedId);
      if (picked) {
        get().showToast({
          type: 'warning',
          title: 'event.toast.supplierAffected',
          params: { supplier: picked.name },
        });
      }
    } else {
      target = expandTarget(eff.target);
    }
    const startDate = get().gameDate;
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + eff.durationDays);
    const newEffect: ActiveEffect = {
      id: nanoid(8),
      templateId: template.id,
      type: eff.type,
      target,
      magnitude:
        eff.type === 'price_increase' ? eff.magnitude * sev : eff.magnitude,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      sourceTitle: template.title,
      sourceEmoji: template.emoji,
    };
    set((draft) => {
      draft.activeEffects.push(newEffect);
    });
  }
}

gameClock.setOnTick(() => useGameStore.getState().tick());

// Expose for dev tooling / debugging in browser console.
if (import.meta.env.DEV && typeof window !== 'undefined') {
  (window as unknown as { __store: typeof useGameStore }).__store = useGameStore;
}

export function selectValuation(state: GameState): number {
  return calculateCompanyValuation(state);
}

export function selectCurrentMonth(state: GameState): number {
  const ms = state.gameDate.getTime() - state.startDate.getTime();
  const days = Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1000)));
  return Math.min(TOTAL_GAME_MONTHS, Math.floor(days / DAYS_PER_MONTH) + 1);
}

export function selectDayOfRun(state: GameState): number {
  const ms = state.gameDate.getTime() - state.startDate.getTime();
  return Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1000))) + 1;
}

export function selectActiveWarehouse(state: GameState): Warehouse | undefined {
  return state.warehouses.find((w) => w.id === state.activeWarehouseId);
}
