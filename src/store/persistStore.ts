import { get, set, del } from 'idb-keyval';
import type { GameState } from '@/core/types';

const SAVE_KEY = 'logistics-tycoon:save:v1';

export async function saveGame(state: Partial<GameState>): Promise<void> {
  await set(SAVE_KEY, state);
}

export async function loadGame(): Promise<Partial<GameState> | undefined> {
  return get<Partial<GameState>>(SAVE_KEY);
}

export async function deleteSave(): Promise<void> {
  await del(SAVE_KEY);
}

export async function hasSave(): Promise<boolean> {
  return (await get(SAVE_KEY)) !== undefined;
}
