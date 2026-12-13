// A tiny store around the pure game logic: holds the state, ticks the clock,
// saves to IndexedDB and passes game events to the UI.
import { useSyncExternalStore } from 'react';
import { HOUR_MS } from './balance';
import { clock } from './game/clock';
import { newGame } from './game/newGame';
import { advance } from './game/sim';
import { fill } from './game/text';
import { dayKey, nextAtHour } from './game/time';
import type { GameEvent, GameState, Result } from './game/types';
import { loadGame, requestPersistence, resetSave, saveGame } from './save';

let state: GameState | null = null;
const listeners = new Set<() => void>();
const eventListeners = new Set<(e: GameEvent) => void>();
let saveTimer: number | undefined;

function emit() {
  for (const l of listeners) l();
}

function scheduleSave() {
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    if (state) void saveGame(state);
  }, 400);
}

export function getState(): GameState {
  if (!state) throw new Error('Game not loaded');
  return state;
}

function setState(s: GameState) {
  state = s;
  emit();
  scheduleSave();
}

export function onGameEvent(fn: (e: GameEvent) => void): () => void {
  eventListeners.add(fn);
  return () => eventListeners.delete(fn);
}

function dispatchEvents(events: GameEvent[], offline = false) {
  // After a long time away, show only a short summary.
  let list = events;
  if (offline) {
    const seen = new Set<string>();
    list = events.filter((e) => {
      if (e.type === 'float' || e.type === 'woke' || e.type === 'dozed') return false;
      const k = e.type === 'cropReady' ? `crop:${e.plot}` : e.type;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  for (const e of list) for (const l of eventListeners) l(e);
}

/** Apply an action result. Returns the error, filled with Pip's name, if any. */
export function apply(r: Result): string | undefined {
  if (r.error) return state ? fill(r.error, state.pip.name, state.pip.pronoun) : r.error;
  setState(r.state);
  dispatchEvents(r.events);
  return undefined;
}

/** Run a pure action with the game clock's now. */
export function run<A extends unknown[]>(fn: (s: GameState, now: number, ...a: A) => Result, ...args: A): string | undefined {
  return apply(fn(getState(), clock.now(), ...args));
}

export function tick() {
  if (!state) return;
  const r = advance(state, clock.now());
  const big = clock.now() - state.lastTick > 5 * 60_000;
  state = r.state;
  emit();
  if (r.events.length) {
    scheduleSave();
    dispatchEvents(r.events, big);
  }
}

export async function boot(): Promise<void> {
  void requestPersistence();
  const saved = await loadGame();
  const s = saved ?? newGame(Date.now());
  clock.setOffset(s.clockOffsetMs ?? 0);
  // Offline catch-up: replay the time that passed while the game was closed.
  const r = advance(s, clock.now());
  state = r.state;
  emit();
  void saveGame(state);
  dispatchEvents(r.events, true);
  window.setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && state) void saveGame(state);
    else tick();
  });
}

export function useGame(): GameState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state as GameState,
  );
}

export function useLoaded(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state !== null,
  );
}

export function t(text: string): string {
  if (!state) return text;
  return fill(text, state.pip.name, state.pip.pronoun);
}

// ── Dev clock jumps ──────────────────────────────────────────────────────

function setOffset(ms: number) {
  clock.setOffset(ms);
  if (state) state = { ...state, clockOffsetMs: ms };
}

/** Move the clock forward and simulate the time in between. */
export function devFastForward(hours: number) {
  setOffset(clock.offset + hours * HOUR_MS);
  tick();
  scheduleSave();
}

/** Jump to a time without simulating it (backwards jumps can't be simulated). */
function jumpTo(target: number) {
  if (!state) return;
  setOffset(clock.offset + (target - clock.now()));
  const s = structuredClone(state);
  s.lastTick = target;
  if (dayKey(target) !== s.dayKey) s.dayKey = ''; // the next tick runs the daily reset
  setState(s);
  tick();
}

/** Set the time of day: forward to the next time it's that hour, simulated. */
export function devSetHour(hour: number) {
  const now = clock.now();
  const target = nextAtHour(now, hour);
  if (target - now <= 24 * HOUR_MS) {
    setOffset(clock.offset + (target - now));
    tick();
    scheduleSave();
  } else jumpTo(target);
}

/** Set the month (for the Toboggan lock): jumps without simulating. */
export function devSetMonth(month: number) {
  const d = new Date(clock.now());
  d.setMonth(month - 1);
  jumpTo(d.getTime());
}

export function devResetClock() {
  jumpTo(Date.now());
  setOffset(0);
  scheduleSave();
}

export async function devResetSave() {
  await resetSave();
  clock.setOffset(0);
  setState(newGame(Date.now()));
}
