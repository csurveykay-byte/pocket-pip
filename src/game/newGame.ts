import { BALANCE } from '../balance';
import { STARTER, TRAITS } from '../data';
import { pickDistinct, randInt, type Rand } from './rng';
import { dayKey } from './time';
import type { GameState } from './types';
import { fromSpots } from './decor';
import { pickGardenTasks } from './sim';

export const SCHEMA_VERSION = 2;

export function newGame(now: number, rand: Rand = Math.random): GameState {
  const items: Record<string, number> = {};
  for (const id of STARTER.owned) items[id] = 1;
  const key = dayKey(now);
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: now,
    lastTick: now,
    clockOffsetMs: 0,
    dayKey: key,
    firstRun: { stage: 'seed', taps: 0, hatchOnTap: randInt(rand, BALANCE.hatchTapMin, BALANCE.hatchTapMax) },
    pip: {
      name: 'Pip',
      pronoun: 'he',
      stage: 'seed',
      bornAt: null,
      traits: pickDistinct(rand, TRAITS, BALANCE.traitsPicked),
      coat: STARTER.coat,
      scarf: STARTER.scarf,
    },
    needs: { tummy: 80, joy: 80, energy: 100, clean: 90 },
    sleep: { asleep: false, since: 0, dozed: false, restPaid: false, restCountToday: 0 },
    poorly: { is: false, zeroMs: 0, since: null },
    care: {
      stats: { affection: 0, appetite: 0, rest: 0 },
      lastRaised: null,
      careDays: 0,
      lastCareDayKey: null,
      fedToday: false,
      playedToday: false,
      petAffectionToday: 0,
      evolvedAt: null,
    },
    level: 1,
    xp: 0,
    seeds: STARTER.seeds,
    dewdrops: STARTER.dewdrops,
    inventory: {
      food: { ...STARTER.food },
      gardenSeeds: {},
      items,
      coats: [...STARTER.ownedCoats],
      scarves: [...STARTER.ownedScarves],
    },
    placed: {
      home: fromSpots('home', STARTER.placed.home),
      garden: fromSpots('garden', STARTER.placed.garden),
    },
    wheel: { running: false, startedAt: 0 },
    yarn: { playingUntil: 0, cooldownUntil: 0 },
    pet: { cooldownUntil: 0 },
    garden: {
      plots: Object.fromEntries(Array.from({ length: BALANCE.starterPlots }, (_, i) => [`plot-${i + 1}`, null])),
      tasks: pickGardenTasks(key),
    },
    places: { visited: ['pot-house'], taskProgress: {}, taskDone: {} },
    games: { playedToday: [] },
    molly: { lastTonicDay: null, cardPending: false },
    ui: { installHintDismissed: false, pendingEvolution: null },
  };
}
