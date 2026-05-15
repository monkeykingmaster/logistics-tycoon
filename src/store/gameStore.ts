import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { nanoid } from 'nanoid';
import type {
  GameOverReason,
  GameSpeed,
  GameState,
  GameStatus,
  Screen,
  Toast,
} from '@/core/types';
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

  showToast: (toast: Omit<Toast, 'id'> & { id?: string }) => void;
  dismissToast: (id: string) => void;
}

function freshGameState(): GameState {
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
  };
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

        // 1 game hour
        const nextDate = new Date(before.gameDate.getTime() + 60 * 60 * 1000);
        const crossedMidnight =
          nextDate.getDate() !== before.gameDate.getDate() ||
          nextDate.getMonth() !== before.gameDate.getMonth() ||
          nextDate.getFullYear() !== before.gameDate.getFullYear();

        set((s) => {
          s.gameDate = nextDate;
        });

        if (!crossedMidnight) return;

        const after = get();
        const breakdown = calculateDailyExpenses(after);

        // Apply daily expenses
        set((s) => {
          s.cash -= breakdown.total;
          if (s.cash < BANKRUPTCY_THRESHOLD) {
            s.daysInBankruptcy += 1;
          } else {
            s.daysInBankruptcy = 0;
          }
        });

        const day = get().gameDate.getDate();
        const daysSinceStart = Math.floor(
          (get().gameDate.getTime() - get().startDate.getTime()) / (24 * 60 * 60 * 1000),
        );
        const dayOfRun = daysSinceStart + 1;
        const monthsDone = Math.floor(daysSinceStart / DAYS_PER_MONTH);

        set((s) => {
          s.monthsCompleted = monthsDone;
        });

        // Daily toast (info, lightweight)
        get().showToast({
          type: 'info',
          title: 'toast.dayStart',
          params: { day: dayOfRun },
        });

        // Bankruptcy check
        if (get().daysInBankruptcy >= BANKRUPTCY_DAYS_LIMIT) {
          finalizeGameOver(set, 'gameover', 'bankruptcy');
          void saveSnapshot(get);
          return;
        }

        // Month rollover / win condition
        if (monthsDone >= TOTAL_GAME_MONTHS) {
          const won = isVictory(get());
          finalizeGameOver(set, won ? 'victory' : 'gameover', won ? null : 'timeUp');
          void saveSnapshot(get);
          return;
        }

        // Bankruptcy warning toast (mid-stress)
        const ds = get().daysInBankruptcy;
        if (ds > 0 && ds < BANKRUPTCY_DAYS_LIMIT) {
          get().showToast({
            type: 'warning',
            title: 'toast.bankruptcyDay',
            params: { day: ds, total: BANKRUPTCY_DAYS_LIMIT },
          });
        }

        // Auto-save at end of each day
        if (day === 1 || day % 1 === 0) {
          void saveSnapshot(get);
        }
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

// ----- helpers below the store factory -----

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

// Wire clock to store
gameClock.setOnTick(() => useGameStore.getState().tick());

// Derived selectors (snapshot-safe)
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
