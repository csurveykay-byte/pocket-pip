// The one save module. IndexedDB, a versioned schema and migrations.
import { gardenSeedPacketId } from '../data';
import { fromSpots } from '../game/decor';
import { SCHEMA_VERSION } from '../game/newGame';
import type { GameState } from '../game/types';

const DB_NAME = 'pocket-pip';
const STORE = 'saves';
const KEY = 'main';

interface Envelope {
  schemaVersion: number;
  savedAt: number;
  state: GameState;
}

/** migrations[n] upgrades a save from schema n to n + 1. */
export const migrations: Record<number, (s: any) => any> = {
  // 1 → 2: decor is placed freely (slot → item maps become placed things at those spots, the spot id as
  // the uid so veggie-bed plot ids still match), and the garden has two starter plots instead of three.
  1: (s) => {
    s.placed = { home: fromSpots('home', s.placed?.home), garden: fromSpots('garden', s.placed?.garden) };
    const plots = s.garden?.plots ?? {};
    const third = plots['plot-3'];
    delete plots['plot-3'];
    if (third) {
      // A crop in the old third plot moves to a free plot, or goes back into its seed packet.
      const free = ['plot-1', 'plot-2'].find((k) => plots[k] === null);
      if (free) plots[free] = third;
      else {
        const k = gardenSeedPacketId(third.crop);
        s.inventory.gardenSeeds[k] = (s.inventory.gardenSeeds[k] ?? 0) + 1;
      }
    }
    return s;
  },
};

export function migrate(env: { schemaVersion: number; state: any }): GameState {
  let v = env.schemaVersion ?? 1;
  let s = env.state;
  while (v < SCHEMA_VERSION) {
    const m = migrations[v];
    if (!m) throw new Error(`No migration from save schema ${v}`);
    s = m(s);
    v += 1;
  }
  s.schemaVersion = SCHEMA_VERSION;
  return s as GameState;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    t.onerror = () => reject(t.error);
  });
}

export async function loadGame(): Promise<GameState | null> {
  try {
    const env = await tx<Envelope | undefined>('readonly', (s) => s.get(KEY));
    if (!env) return null;
    return migrate(env);
  } catch (e) {
    console.warn('Could not load the save', e);
    return null;
  }
}

export async function saveGame(state: GameState): Promise<void> {
  const env: Envelope = { schemaVersion: SCHEMA_VERSION, savedAt: Date.now(), state };
  await tx('readwrite', (s) => s.put(env, KEY));
}

export async function resetSave(): Promise<void> {
  await tx('readwrite', (s) => s.delete(KEY));
}

/** Ask the browser not to evict the save. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* not supported */
  }
  return false;
}
