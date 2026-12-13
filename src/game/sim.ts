// The simulation: replays time in steps. Live play (every second), offline
// catch-up and the tests all run this same code.
import { BALANCE, HOUR_MS, MINUTE } from '../balance';
import { food, GARDEN_TASKS, gardenSeed, type NeedId } from '../data';
import { boostFor } from './boosts';
import { addCareStat, addXp, checkCareDay } from './progress';
import { hashString, seeded } from './rng';
import { dayKey, isNight, nextBoundary } from './time';
import type { DailyTaskProgress, GameEvent, GameState, Plot, Result } from './types';

export const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

/** Three garden tasks for the day, repeatable from the day key. Different actions where possible. */
export function pickGardenTasks(key: string): DailyTaskProgress[] {
  const rand = seeded(hashString(`garden:${key}`));
  const pool = [...GARDEN_TASKS];
  const picked: typeof pool = [];
  while (picked.length < BALANCE.gardenTasksPerDay && pool.length) {
    const fresh = pool.filter((t) => !picked.some((p) => p.action === t.action));
    const from = fresh.length ? fresh : pool;
    const choice = from[Math.floor(rand() * from.length)];
    picked.push(choice);
    pool.splice(pool.indexOf(choice), 1);
  }
  return picked.map((t) => ({ id: t.id, progress: 0, done: false }));
}

export function growMs(crop: string, phase: Plot['phase']): number {
  const def = gardenSeed(crop);
  const mins =
    phase === 'regrow'
      ? (BALANCE.gardenRegrowMinutes[crop] ?? def?.regrowMinutes ?? 60)
      : (BALANCE.gardenGrowMinutes[crop] ?? def?.growMinutes ?? 60);
  return mins * MINUTE;
}

function drainPerMs(need: NeedId): number {
  return 100 / (BALANCE.drainHoursAwake[need] * HOUR_MS);
}

/** Reset everything that is "per day". */
export function dailyReset(s: GameState, t: number): void {
  const key = dayKey(t);
  s.dayKey = key;
  s.care.fedToday = false;
  s.care.playedToday = false;
  s.care.petAffectionToday = 0;
  s.sleep.restCountToday = 0;
  s.garden.tasks = pickGardenTasks(key);
  s.places.taskProgress = {};
  s.places.taskDone = {};
  s.games.playedToday = [];
}

export function wakeUp(s: GameState): void {
  s.sleep.asleep = false;
  s.sleep.dozed = false;
  s.sleep.restPaid = false;
}

export function stopWheel(s: GameState, t: number, events: GameEvent[]): void {
  if (!s.wheel.running) return;
  s.wheel.running = false;
  const ran = t - s.wheel.startedAt;
  if (ran >= BALANCE.wheel.minRunMs) {
    addCareStat(s, 'affection', BALANCE.wheel.affectionPerRun, t);
    addXp(s, BALANCE.xp.wheelRun, events);
    s.care.playedToday = true;
    checkCareDay(s, t, events);
  }
}

function stepNeeds(s: GameState, t: number, dt: number): void {
  const n = s.needs;
  const asleep = s.sleep.asleep;
  const sleepF = asleep ? BALANCE.sleepDrainFactor : 1;
  n.tummy = clamp(n.tummy - drainPerMs('tummy') * dt * sleepF);
  n.joy = clamp(n.joy - drainPerMs('joy') * dt * sleepF * (1 - boostFor(s, 'joy', t)));
  n.clean = clamp(n.clean - drainPerMs('clean') * dt * sleepF * (1 - boostFor(s, 'clean', t)));
  if (asleep) {
    n.energy = clamp(n.energy + (100 / (BALANCE.energyRefillHours * HOUR_MS)) * dt);
  } else {
    n.energy = clamp(n.energy - drainPerMs('energy') * dt);
  }
  if (s.wheel.running) {
    n.joy = clamp(n.joy + (BALANCE.wheel.joyPerMin / MINUTE) * dt);
    n.energy = clamp(n.energy - (BALANCE.wheel.energyPerMin / MINUTE) * dt);
  }
}

function stepSleep(s: GameState, t1: number, events: GameEvent[]): void {
  if (!s.sleep.asleep) {
    if (s.needs.energy <= 0) {
      stopWheel(s, t1, events);
      s.sleep = { ...s.sleep, asleep: true, since: t1, dozed: true, restPaid: false };
      events.push({ type: 'dozed' });
    }
    return;
  }
  // Rest is paid per sleep, not per hour, so overnight sleep can't win by default.
  if (!s.sleep.restPaid && t1 - s.sleep.since >= BALANCE.restSleepMinMs) {
    s.sleep.restPaid = true;
    if (s.sleep.restCountToday < BALANCE.restSleepsPerDay) {
      s.sleep.restCountToday += 1;
      addCareStat(s, 'rest', BALANCE.restPerSleep, t1);
      addXp(s, BALANCE.xp.sleep, events);
    }
  }
  // 7 am to 9 pm: wake when Energy is full. At night Pip sleeps on until tapped or morning.
  if (!isNight(t1) && s.needs.energy >= 100) {
    wakeUp(s);
    events.push({ type: 'woke' });
  }
}

function stepPoorly(s: GameState, t1: number, dt: number, events: GameEvent[]): void {
  if (s.poorly.is) return;
  if (s.sleep.asleep) return; // the timer pauses while Pip sleeps
  const n = s.needs;
  if (n.tummy <= 0 || n.joy <= 0 || n.clean <= 0) {
    s.poorly.zeroMs += dt;
    if (s.poorly.zeroMs >= BALANCE.poorlyAfterMs) {
      s.poorly.is = true;
      s.poorly.since = t1;
      stopWheel(s, t1, events);
      events.push({ type: 'poorly' });
    }
  } else {
    s.poorly.zeroMs = 0;
  }
}

/** Molly sends one free tonic a day when Pip is poorly and the player can't afford one. */
export function checkMolly(s: GameState, t: number, events: GameEvent[]): void {
  if (!s.poorly.is) return;
  const today = dayKey(t);
  const tonic = food('chamomile-tonic');
  const price = tonic?.price ?? 0;
  if (s.seeds >= price) return;
  if ((s.inventory.food['chamomile-tonic'] ?? 0) > 0) return;
  if (s.molly.lastTonicDay === today) return;
  s.inventory.food['chamomile-tonic'] = 1;
  s.molly.lastTonicDay = today;
  s.molly.cardPending = true;
  events.push({ type: 'molly' });
}

function stepGarden(s: GameState, dt: number, events: GameEvent[]): void {
  for (const [id, p] of Object.entries(s.garden.plots)) {
    if (!p || p.ready || p.needsWater) continue;
    const total = growMs(p.crop, p.phase);
    p.grownMs += dt;
    if (p.phase === 'grow' && !p.halfwayAsked && p.grownMs >= total / 2) {
      p.grownMs = total / 2;
      p.halfwayAsked = true;
      p.needsWater = true;
      continue;
    }
    if (p.grownMs >= total) {
      p.grownMs = total;
      p.ready = true;
      events.push({ type: 'cropReady', plot: id, crop: p.crop });
    }
  }
}

/** Advance the game to `to`, in order: needs, sleep and the 7 am wake-up, the
 *  poorly timer, garden growth and daily resets. Mutates `s`. */
export function advanceMut(s: GameState, to: number, events: GameEvent[]): void {
  if (to - s.lastTick > BALANCE.maxCatchUpMs) s.lastTick = to - BALANCE.maxCatchUpMs;
  let t = s.lastTick;
  const hatched = s.pip.stage !== 'seed';
  while (t < to) {
    let step = Math.min(BALANCE.simStepMs, to - t, nextBoundary(t) - t);
    if (s.wheel.running) step = Math.min(step, Math.max(1, s.wheel.startedAt + BALANCE.wheel.maxRunMs - t));
    const t1 = t + step;
    if (hatched) {
      stepNeeds(s, t, step);
      if (s.wheel.running && (t1 >= s.wheel.startedAt + BALANCE.wheel.maxRunMs || s.needs.energy <= BALANCE.wheel.stopAtEnergy)) {
        stopWheel(s, t1, events);
      }
      stepSleep(s, t1, events);
      stepPoorly(s, t1, step, events);
      checkMolly(s, t1, events);
    }
    stepGarden(s, step, events);
    if (dayKey(t1) !== s.dayKey) {
      dailyReset(s, t1);
      if (hatched) checkMolly(s, t1, events);
    }
    t = t1;
  }
  s.lastTick = Math.max(s.lastTick, to);
}

export function advance(state: GameState, to: number): Result {
  const s = structuredClone(state);
  const events: GameEvent[] = [];
  advanceMut(s, to, events);
  return { state: s, events };
}
