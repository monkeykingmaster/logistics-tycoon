import { get, set, del } from 'idb-keyval';
import type { GameState, SaveData, SerializedGameState } from '@/core/types';

const SAVE_KEY = 'trucks-troubles-save-v1';
export const SAVE_VERSION = 7;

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

/** Forward-compatible upgrade from older save shapes. Fields the new shape
 *  expects but the old one lacks are filled here so loadGame's draft-level
 *  migrations can stay focused on runtime-only fixups (e.g. clearing UI flags). */
function upgradeSerialized(
  raw: SerializedGameState & {
    employees?: unknown;
    vehicles?: unknown;
    reputation?: unknown;
    reputationHistory?: unknown;
  },
  version: number,
): SerializedGameState {
  const upgraded: SerializedGameState = { ...raw } as SerializedGameState;
  if (version < 2) {
    if (!Array.isArray((upgraded as unknown as { employees: unknown }).employees)) {
      (upgraded as unknown as { employees: unknown[] }).employees = [];
    }
  }
  if (version < 3) {
    if (!Array.isArray((upgraded as unknown as { vehicles: unknown }).vehicles)) {
      (upgraded as unknown as { vehicles: unknown[] }).vehicles = [];
    }
  }
  if (version < 4) {
    const u = upgraded as unknown as { reputation: unknown; reputationHistory: unknown };
    if (typeof u.reputation !== 'number') u.reputation = 50;
    if (!Array.isArray(u.reputationHistory)) u.reputationHistory = [];
  }
  if (version < 5) {
    const u = upgraded as unknown as { alerts: unknown };
    if (!Array.isArray(u.alerts)) u.alerts = [];
  }
  if (version < 6) {
    const u = upgraded as unknown as { questClaimed: unknown };
    if (!u.questClaimed || typeof u.questClaimed !== 'object') u.questClaimed = {};
  }
  if (version < 7) {
    const u = upgraded as unknown as { toolUsage: unknown };
    if (!u.toolUsage || typeof u.toolUsage !== 'object') {
      u.toolUsage = { eoq: 0, abcxyz: 0, ss: 0 };
    }
  }
  return upgraded;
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
  if (payload.version > SAVE_VERSION) {
    // Future-version save we can't read.
    return null;
  }
  const upgraded = upgradeSerialized(payload.state, payload.version);
  return { state: deserialize(upgraded), timestamp: payload.timestamp };
}

export async function deleteFromIDB(): Promise<void> {
  await del(SAVE_KEY);
}

export async function hasSave(): Promise<boolean> {
  return (await get(SAVE_KEY)) !== undefined;
}
