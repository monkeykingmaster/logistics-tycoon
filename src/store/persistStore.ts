import { get, set, del } from 'idb-keyval';
import type { GameState, SaveData, SerializedGameState } from '@/core/types';

const SAVE_KEY = 'trucks-troubles-save-v1';
const SAVE_VERSION = 1;

function serialize(state: GameState): SerializedGameState {
  return {
    ...state,
    gameDate: state.gameDate.toISOString(),
    startDate: state.startDate.toISOString(),
  };
}

function deserialize(serialized: SerializedGameState): GameState {
  return {
    ...serialized,
    gameDate: new Date(serialized.gameDate),
    startDate: new Date(serialized.startDate),
  };
}

export async function saveToIDB(state: GameState): Promise<void> {
  const payload: SaveData = {
    version: SAVE_VERSION,
    timestamp: Date.now(),
    state: serialize(state),
  };
  await set(SAVE_KEY, payload);
}

export async function loadFromIDB(): Promise<{ state: GameState; timestamp: number } | null> {
  const payload = await get<SaveData>(SAVE_KEY);
  if (!payload) return null;
  if (payload.version !== SAVE_VERSION) {
    // Future migrations live here; for now reject incompatible saves.
    return null;
  }
  return { state: deserialize(payload.state), timestamp: payload.timestamp };
}

export async function deleteFromIDB(): Promise<void> {
  await del(SAVE_KEY);
}

export async function hasSave(): Promise<boolean> {
  return (await get(SAVE_KEY)) !== undefined;
}
