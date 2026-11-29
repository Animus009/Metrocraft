import { CityState, SaveSlotSummary } from './types';

const INDEX_KEY = 'metrocraft_save_index_v1';
const SLOT_PREFIX = 'metrocraft_city_v1_';
const BACKUP_PREFIX = 'metrocraft_backup_v1_';
const LAST_PLAYED_KEY = 'metrocraft_last_played_v1';

interface StoredEnvelope {
  checksum: number;
  savedAt: number;
  state: CityState;
}

function computeChecksum(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function listSavedCities(): SaveSlotSummary[] {
  const raw = safeGet(INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SaveSlotSummary[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => b.lastSavedAt - a.lastSavedAt);
  } catch {
    return [];
  }
}

function writeIndex(entries: SaveSlotSummary[]): void {
  safeSet(INDEX_KEY, JSON.stringify(entries));
}

export function getLastPlayedCityId(): string | null {
  return safeGet(LAST_PLAYED_KEY);
}

export function saveCityState(state: CityState): boolean {
  const now = Date.now();
  const stateToSave: CityState = {
    ...state,
    lastSavedAt: now,
  };
  const payloadStr = JSON.stringify(stateToSave);
  const envelope: StoredEnvelope = {
    checksum: computeChecksum(payloadStr),
    savedAt: now,
    state: stateToSave,
  };
  const serialized = JSON.stringify(envelope);
  const slotKey = `${SLOT_PREFIX}${state.id}`;
  const backupKey = `${BACKUP_PREFIX}${state.id}`;

  // Preserve previous valid save in backup slot before overwriting
  const existing = safeGet(slotKey);
  if (existing) {
    safeSet(backupKey, existing);
  }

  const ok = safeSet(slotKey, serialized);
  if (!ok) return false;

  const summary: SaveSlotSummary = {
    id: stateToSave.id,
    name: stateToSave.name,
    mapId: stateToSave.mapId,
    difficulty: stateToSave.difficulty,
    population: Math.round(stateToSave.stats.population),
    money: Math.round(stateToSave.economy.money),
    dayCount: stateToSave.dayCount,
    milestoneIndex: stateToSave.unlockedMilestone,
    prestige: Math.round(stateToSave.stats.prestige ?? 0),
    lastSavedAt: now,
  };

  const current = listSavedCities().filter((s) => s.id !== stateToSave.id);
  current.unshift(summary);
  writeIndex(current);
  safeSet(LAST_PLAYED_KEY, stateToSave.id);
  return true;
}

function parseEnvelope(raw: string | null): CityState | null {
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as StoredEnvelope;
    if (!env || !env.state) return null;
    const verify = computeChecksum(JSON.stringify(env.state));
    if (env.checksum !== verify) {
      return null;
    }
    return env.state;
  } catch {
    return null;
  }
}

export function loadCityState(cityId: string): CityState | null {
  const primary = parseEnvelope(safeGet(`${SLOT_PREFIX}${cityId}`));
  if (primary) {
    safeSet(LAST_PLAYED_KEY, cityId);
    return primary;
  }
  // Automatic recovery from backup slot if primary corrupted
  const backup = parseEnvelope(safeGet(`${BACKUP_PREFIX}${cityId}`));
  if (backup) {
    saveCityState(backup);
    return backup;
  }
  return null;
}

export function deleteSavedCity(cityId: string): void {
  safeRemove(`${SLOT_PREFIX}${cityId}`);
  safeRemove(`${BACKUP_PREFIX}${cityId}`);
  const next = listSavedCities().filter((s) => s.id !== cityId);
  writeIndex(next);
  if (getLastPlayedCityId() === cityId) {
    if (next.length > 0) {
      safeSet(LAST_PLAYED_KEY, next[0].id);
    } else {
      safeRemove(LAST_PLAYED_KEY);
    }
  }
}

export function renameSavedCity(cityId: string, newName: string): boolean {
  const trimmed = newName.trim();
  if (!trimmed) return false;
  const loaded = loadCityState(cityId);
  if (!loaded) return false;
  loaded.name = trimmed;
  return saveCityState(loaded);
}
