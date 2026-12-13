// Dev panel actions. Pure like the rest; the clock jumps live in the store.
import { BALANCE } from '../balance';
import type { CareStatId } from '../data';
import { cure } from './actions';
import { completeCareDay, evolve, isFinalStage, xpToNext } from './progress';
import { advanceMut, checkMolly, clamp, growMs } from './sim';
import type { CareStats, GameEvent, GameState, Needs, Result, StageId } from './types';

function dev(state: GameState, now: number, fn: (s: GameState, t: number, ev: GameEvent[]) => void): Result {
  const s = structuredClone(state);
  const events: GameEvent[] = [];
  advanceMut(s, now, events);
  fn(s, now, events);
  return { state: s, events };
}

export const devSetNeeds = (st: GameState, now: number, needs: Partial<Needs>) =>
  dev(st, now, (s) => {
    for (const [k, v] of Object.entries(needs)) s.needs[k as keyof Needs] = clamp(v as number);
  });

export const devAddCurrency = (st: GameState, now: number, seeds: number, dewdrops: number) =>
  dev(st, now, (s) => {
    s.seeds = Math.max(0, s.seeds + seeds);
    s.dewdrops = Math.max(0, s.dewdrops + dewdrops);
  });

export const devSetLevel = (st: GameState, now: number, level: number, xp: number) =>
  dev(st, now, (s) => {
    s.level = Math.max(1, Math.min(BALANCE.maxLevel, Math.floor(level)));
    s.xp = Math.max(0, Math.min(xpToNext(s.level) - 1, Math.floor(xp)));
  });

/** Count a care day now, as if Pip had been fed and played with, and allow another today. */
export const devNextCareDay = (st: GameState, now: number) =>
  dev(st, now, (s, t, ev) => {
    if (s.pip.stage === 'seed') return;
    if (s.poorly.is) cure(s, t, ev);
    completeCareDay(s, t, ev);
    s.care.lastCareDayKey = null;
    s.care.fedToday = false;
    s.care.playedToday = false;
  });

export const devTriggerPoorly = (st: GameState, now: number) =>
  dev(st, now, (s, t, ev) => {
    if (s.sleep.asleep) s.sleep.asleep = false;
    s.poorly = { is: true, zeroMs: BALANCE.poorlyAfterMs, since: t };
    s.wheel.running = false;
    ev.push({ type: 'poorly' });
    checkMolly(s, t, ev);
  });

export const devCurePoorly = (st: GameState, now: number) =>
  dev(st, now, (s, t, ev) => {
    if (s.poorly.is) cure(s, t, ev);
  });

export const devSetStage = (st: GameState, now: number, stage: StageId) =>
  dev(st, now, (s, t, ev) => {
    if (stage === 'seed') return;
    if (isFinalStage(stage)) {
      s.care.careDays = Math.max(s.care.careDays, BALANCE.evolveAtCareDay);
      evolve(s, stage, t, ev);
      return;
    }
    s.pip.stage = stage;
    s.care.evolvedAt = null;
    if (stage === 'pipling') s.care.careDays = Math.min(s.care.careDays, BALANCE.sproutlingAfterCareDay - 1);
    if (stage === 'sproutling')
      s.care.careDays = Math.min(Math.max(s.care.careDays, BALANCE.sproutlingAfterCareDay), BALANCE.evolveAtCareDay - 1);
  });

export const devSetCareStats = (st: GameState, now: number, stats: Partial<CareStats>, lastRaised?: CareStatId) =>
  dev(st, now, (s) => {
    Object.assign(s.care.stats, stats);
    if (lastRaised) s.care.lastRaised = lastRaised;
  });

export const devRipenAll = (st: GameState, now: number) =>
  dev(st, now, (s, _t, ev) => {
    for (const [id, p] of Object.entries(s.garden.plots)) {
      if (!p || p.ready) continue;
      p.ready = true;
      p.needsWater = false;
      p.halfwayAsked = true;
      p.grownMs = growMs(p.crop, p.phase);
      ev.push({ type: 'cropReady', plot: id, crop: p.crop });
    }
  });
