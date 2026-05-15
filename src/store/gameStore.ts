import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { nanoid } from 'nanoid';
import type {
  ActiveView,
  BuildModeTool,
  GameOverReason,
  GameSpeed,
  GameState,
  GameStatus,
  PlacedObject,
  Rotation,
  Screen,
  Shipment,
  Toast,
  TransportModeType,
  Warehouse,
  WarehouseObjectType,
  WarehouseTileType,
} from '@/core/types';
import { findRouteById } from '@/data/routes';
import {
  calculateShipmentCost,
  createShipment,
  isShipmentDue,
} from '@/core/routing/shipments';
import { TRANSPORT_MODES } from '@/data/transportModes';
import { findCity } from '@/data/cities';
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
  adjustPallets: (delta: number) => void;

  showToast: (toast: Omit<Toast, 'id'> & { id?: string }) => void;
  dismissToast: (id: string) => void;
}

function freshGameState(): GameState {
  const wh = createStarterWarehouse();
  return {
    gameDate: new Date(GAME_START_DATE.getTime()),
    startDate: new Date(GAME_START_DATE.getTime()),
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
  };
}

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
        set((s) => {
          Object.assign(s, freshGameState());
          s.currentScreen = 'game';
          s.toasts = [];
          s.pauseResumeSpeed = 'normal';
          s.hasSaveOnDisk = false;
        });
        gameClock.setSpeed('normal');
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

        // Check shipment arrivals every tick (game hour), not only at midnight
        const due = get().shipments.filter((sh) => isShipmentDue(sh, nextDate));
        if (due.length > 0) {
          set((s) => {
            for (const sh of s.shipments) {
              if (isShipmentDue(sh, nextDate)) sh.status = 'delivered';
            }
          });
          for (const sh of due) {
            const from = findCity(sh.fromCityId)?.name ?? sh.fromCityId;
            const to = findCity(sh.toCityId)?.name ?? sh.toCityId;
            get().showToast({
              type: 'success',
              title: 'shipment.toast.delivered',
              params: { description: sh.cargoDescription, from, to },
            });
          }
        }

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
        const shipment: Shipment = createShipment(
          route,
          mode,
          cargoTons,
          s.gameDate,
          description,
        );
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
          storedPallets: 0,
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

      adjustPallets: (delta) =>
        set((draft) => {
          const w = draft.warehouses.find((x) => x.id === draft.activeWarehouseId);
          if (!w) return;
          const racks = w.objects.filter((o) => o.type === 'rack');
          if (racks.length === 0) return;
          if (delta > 0) {
            // Fill into the first rack with free capacity, else overflow on the last rack
            let remaining = delta;
            for (const rack of racks) {
              if (remaining <= 0) break;
              const free = Math.max(0, OBJECT_SPECS.rack.capacity - rack.storedPallets);
              const add = Math.min(free, remaining);
              rack.storedPallets += add;
              remaining -= add;
            }
            // If still remaining, dump on the last rack (overflow)
            if (remaining > 0 && racks.length > 0) {
              const last = racks[racks.length - 1];
              if (last) last.storedPallets += remaining;
            }
          } else if (delta < 0) {
            let remaining = -delta;
            // Drain in reverse to keep distribution natural
            for (let i = racks.length - 1; i >= 0 && remaining > 0; i--) {
              const rack = racks[i];
              if (!rack) continue;
              const take = Math.min(rack.storedPallets, remaining);
              rack.storedPallets -= take;
              remaining -= take;
            }
          }
        }),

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
