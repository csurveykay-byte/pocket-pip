import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/balance';
import { buy, feed, goToSleep, harvest, plant, startGame, water } from '../src/game/actions';
import { advance, pickGardenTasks } from '../src/game/sim';
import { dayKey } from '../src/game/time';
import type { GameState } from '../src/game/types';
import { devTriggerPoorly } from '../src/game/dev';
import { at, H, hatched, M } from './helpers';

describe('poorly', () => {
  it('starts after Tummy has been at 0 for 6 awake hours', () => {
    const t0 = at(8);
    const s = hatched(t0);
    s.needs.tummy = 0;
    s.needs.joy = 100;
    s.needs.clean = 100;
    // A mealworm at 3 h keeps Pip awake for the whole six hours.
    const mid = advance(s, t0 + 3 * H).state;
    mid.needs.energy = 100;
    expect(advance(mid, t0 + 5.9 * H).state.poorly.is).toBe(false);
    const r = advance(mid, t0 + 6.05 * H);
    expect(r.state.poorly.is).toBe(true);
    expect(r.events.some((e) => e.type === 'poorly')).toBe(true);
  });

  it('Energy at 0 alone never makes Pip poorly', () => {
    const t0 = at(8);
    const s = hatched(t0);
    s.needs.energy = 0;
    expect(advance(s, t0 + 8 * H).state.poorly.is).toBe(false);
  });

  it('the timer pauses while Pip sleeps', () => {
    const t0 = at(22);
    let s = hatched(t0);
    s.needs.tummy = 0;
    s = goToSleep(s, t0).state;
    const r = advance(s, at(6, 30, 1)).state;
    expect(r.sleep.asleep).toBe(true);
    expect(r.poorly.is).toBe(false);
    expect(r.poorly.zeroMs).toBe(0);
  });

  it('locks mini-games and is cured by one tonic', () => {
    const t0 = at(8);
    let s = devTriggerPoorly(hatched(t0), t0 + 7 * H).state;
    expect(startGame(s, t0 + 7 * H, 'seed-shower').error).toMatch(/sniffles/);
    s.seeds = 100;
    s = buy(s, t0 + 7 * H, 'food', 'chamomile-tonic').state;
    expect(s.seeds).toBe(60);
    s = feed(s, t0 + 7 * H + M, 'chamomile-tonic').state;
    expect(s.poorly.is).toBe(false);
    expect(s.inventory.food['chamomile-tonic']).toBe(0);
  });

  it('Molly sends one free tonic a day when the player is short of seeds', () => {
    const t0 = at(8);
    let s = hatched(t0);
    s.seeds = 10;
    const r = devTriggerPoorly(s, t0 + H);
    s = r.state;
    expect(r.events.some((e) => e.type === 'molly')).toBe(true);
    expect(s.inventory.food['chamomile-tonic']).toBe(1);
    expect(s.molly.cardPending).toBe(true);
    // Using it and getting poorly again the same day: no second tonic.
    s = feed(s, t0 + H, 'chamomile-tonic').state;
    expect(s.poorly.is).toBe(false);
    s = devTriggerPoorly(s, at(20)).state;
    expect(s.inventory.food['chamomile-tonic']).toBe(0);
    // The next day she sends another.
    s = advance(s, at(1, 0, 1)).state;
    expect(s.inventory.food['chamomile-tonic']).toBe(1);
  });

  it('no Molly tonic if the player can afford one', () => {
    const t0 = at(8);
    const s = hatched(t0);
    s.seeds = 200;
    expect(devTriggerPoorly(s, t0 + 7 * H).state.inventory.food['chamomile-tonic'] ?? 0).toBe(0);
  });
});

describe('offline catch-up', () => {
  it('closing for 12 hours and reopening applies that time, the same as playing through it', () => {
    const t0 = at(19); // 7 pm
    let s = hatched(t0);
    s.needs = { tummy: 90, joy: 90, energy: 30, clean: 90 };
    s.inventory.gardenSeeds['garden-seed.sunflower'] = 1;
    s = plant(s, t0, 'plot-1', 'sunflower').state;
    s = water(s, t0, 'plot-1').state;
    s = goToSleep(s, at(21, 30)).state;

    // Reopen 12 hours after 7 pm: one jump.
    const reopened = advance(s, t0 + 12 * H).state;
    // The same span lived second by second (well, minute by minute).
    let live = s;
    for (let t = at(21, 30) + M; t <= t0 + 12 * H; t += M) live = advance(live, t).state;

    expect(reopened.lastTick).toBe(t0 + 12 * H);
    for (const k of ['tummy', 'joy', 'energy', 'clean'] as const) expect(reopened.needs[k]).toBeCloseTo(live.needs[k], 6);
    expect(reopened.sleep.asleep).toBe(live.sleep.asleep);
    expect(reopened.dayKey).toBe(dayKey(t0 + 12 * H));
    // Asleep 9:30 pm → woke at 7 am; Energy full; Tummy drained at half speed at night.
    expect(reopened.sleep.asleep).toBe(false);
    expect(reopened.needs.energy).toBeGreaterThan(90);
    // The sunflower grew to halfway and waits for water.
    expect(reopened.garden.plots['plot-1']?.needsWater).toBe(true);
    // A new day began: daily state reset.
    expect(reopened.care.fedToday).toBe(false);
  });

  it('applies needs, sleep, poorly and the 7 am wake-up in order over a long gap', () => {
    const t0 = at(12);
    const s = hatched(t0);
    // Left awake at noon and not touched for a whole day.
    const r = advance(s, t0 + 24 * H).state;
    // Energy ran out at 6 pm and Pip dozed off; that sleep paused the poorly timer.
    expect(r.poorly.is).toBe(true);
  });
});

describe('garden', () => {
  const grow = (crop: string) => {
    const t0 = at(9);
    let s: GameState = hatched(t0);
    s.seeds = 1000;
    s = buy(s, t0, 'gardenSeed', crop, 1).state;
    s = plant(s, t0, 'plot-1', crop).state;
    return { s, t0 };
  };

  it('growth pauses until watered, again at halfway, then the crop is ready on time', () => {
    const { t0 } = grow('sunflower');
    let { s } = grow('sunflower');
    s = advance(s, t0 + 2 * H).state;
    expect(s.garden.plots['plot-1']!.grownMs).toBe(0);
    s = water(s, t0 + 2 * H, 'plot-1').state;
    s = advance(s, t0 + 2.5 * H).state;
    expect(s.garden.plots['plot-1']!.needsWater).toBe(true);
    s = advance(s, t0 + 4 * H).state;
    expect(s.garden.plots['plot-1']!.ready).toBe(false);
    s = water(s, t0 + 4 * H, 'plot-1').state;
    const r = advance(s, t0 + 4.5 * H);
    expect(r.state.garden.plots['plot-1']!.ready).toBe(true);
    expect(r.events.some((e) => e.type === 'cropReady')).toBe(true);
  });

  it('harvests a sunflower into food and seeds and empties the plot', () => {
    let { s, t0 } = grow('sunflower');
    s = water(s, t0, 'plot-1').state;
    s = advance(s, t0 + 30 * M).state;
    s = water(s, t0 + 30 * M, 'plot-1').state;
    s = advance(s, t0 + 61 * M).state;
    const seeds = s.seeds;
    const food = s.inventory.food['sunflower-seeds'] ?? 0;
    s = harvest(s, t0 + 61 * M, 'plot-1').state;
    expect(s.seeds).toBe(seeds + 5);
    expect(s.inventory.food['sunflower-seeds']).toBe(food + 5);
    expect(s.garden.plots['plot-1']).toBeNull();
  });

  it('the apple tree fruits again every 2 h with a watering before each crop', () => {
    let { s, t0 } = grow('apple-tree');
    s = water(s, t0, 'plot-1').state;
    s = advance(s, t0 + 1.5 * H).state;
    s = water(s, t0 + 1.5 * H, 'plot-1').state;
    s = advance(s, t0 + 3 * H).state;
    expect(s.garden.plots['plot-1']!.ready).toBe(true);
    s = harvest(s, t0 + 3 * H, 'plot-1').state;
    expect(s.garden.plots['plot-1']).not.toBeNull();
    expect(s.garden.plots['plot-1']!.needsWater).toBe(true);
    s = water(s, t0 + 3 * H, 'plot-1').state;
    s = advance(s, t0 + 4.9 * H).state;
    expect(s.garden.plots['plot-1']!.ready).toBe(false);
    s = advance(s, t0 + 5 * H + M).state;
    expect(s.garden.plots['plot-1']!.ready).toBe(true);
  });

  it('a placed veggie bed adds 2 plots', async () => {
    const { placeThing } = await import('../src/game/actions');
    let { s, t0 } = grow('sunflower');
    s = buy(s, t0, 'item', 'veggie-bed').state;
    s = placeThing(s, t0, 'garden', null, 'veggie-bed', 66.5, 522.2).state;
    expect(Object.keys(s.garden.plots).length).toBe(BALANCE.starterPlots + BALANCE.plotsPerVeggieBed);
  });

  it('garden tasks complete and pay 10 seeds each', () => {
    let { s, t0 } = grow('sunflower');
    s.garden.tasks = [
      { id: 'water-3', progress: 0, done: false },
      { id: 'plant-1', progress: 0, done: false },
      { id: 'harvest-1', progress: 0, done: false },
    ];
    s.inventory.gardenSeeds['garden-seed.sunflower'] = 2;
    const seeds = s.seeds;
    s = plant(s, t0, 'plot-2', 'sunflower').state;
    expect(s.garden.tasks[1].done).toBe(true);
    expect(s.seeds).toBe(seeds + BALANCE.gardenTaskSeeds);
    s = water(s, t0, 'plot-1').state;
    s = water(s, t0, 'plot-2').state;
    s = advance(s, t0 + 30 * M).state;
    s = water(s, t0 + 30 * M, 'plot-1').state;
    expect(s.garden.tasks[0].done).toBe(true);
  });
});

describe('daily resets', () => {
  it('reset at local midnight: care-day flags, tasks, first-round bonuses and sleep Rest count', () => {
    const t0 = at(23);
    const s = hatched(t0);
    s.care.fedToday = true;
    s.care.playedToday = true;
    s.care.petAffectionToday = 10;
    s.sleep.restCountToday = 2;
    s.games.playedToday = ['seed-shower'];
    s.places.taskProgress = { 'lily-pond': 2 };
    s.places.taskDone = { 'lily-pond': true };
    s.garden.tasks[0].done = true;
    const before = advance(s, at(23, 59)).state;
    expect(before.care.fedToday).toBe(true);
    const r = advance(s, at(0, 1, 1)).state;
    expect(r.dayKey).toBe(dayKey(at(0, 1, 1)));
    expect(r.care.fedToday).toBe(false);
    expect(r.care.playedToday).toBe(false);
    expect(r.care.petAffectionToday).toBe(0);
    expect(r.sleep.restCountToday).toBe(0);
    expect(r.games.playedToday).toEqual([]);
    expect(r.places.taskProgress).toEqual({});
    expect(r.places.taskDone).toEqual({});
    expect(r.garden.tasks.every((t) => !t.done && t.progress === 0)).toBe(true);
    expect(r.garden.tasks).toEqual(pickGardenTasks(dayKey(at(0, 1, 1))));
  });

  it('picks 3 garden tasks a day', () => {
    expect(pickGardenTasks('2026-12-13')).toHaveLength(3);
  });
});
