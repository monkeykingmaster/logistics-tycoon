import { create } from 'zustand';
import type { Screen } from '@/core/types';

interface GameStore {
  currentScreen: Screen;
  setScreen: (screen: Screen) => void;
  money: number;
  setMoney: (value: number) => void;
  gameDate: Date;
  setGameDate: (date: Date) => void;
  isPaused: boolean;
  setPaused: (paused: boolean) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  currentScreen: 'menu',
  setScreen: (currentScreen) => set({ currentScreen }),
  money: 5_000_000,
  setMoney: (money) => set({ money }),
  gameDate: new Date(2026, 0, 1),
  setGameDate: (gameDate) => set({ gameDate }),
  isPaused: true,
  setPaused: (isPaused) => set({ isPaused }),
}));
