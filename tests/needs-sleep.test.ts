import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/balance';
import { goToSleep, placeThing, startWheel, wake } from '../src/game/actions';
import { advance } from '../src/game/sim';
import { at, H, hatched, M } from './helpers';

describe('need drain', () => {
  it('drains each need from full to empty in its set time while awake', () => {
    const t0 = at(8);
    const s = hatched(t0);
    const half = (h: number) => advance(s, t0 + (h * H) / 2).state.needs;
    expect(half(BALANCE.drainHoursAwake.tummy).tummy).toBeCloseTo(50, 0);
    expect(half(BALANCE.drainHoursAwake.joy).joy).toBeCloseTo(50, 0);
    expect(half(BALANCE.drainHoursAwake.energy).energy).toBeCloseTo(50, 0);
    expect(half(BALANCE.drainHoursAwake.clean).clean).toBeCloseTo(50, 0);
    expect(advance(s, t0 + 3.5 * H).state.needs.tummy).toBeCloseTo(0, 5);
  });

  it('never goes below 0 or above 100', () => {
    const t0 = at(8);
    const r = advance(hatched(t0), t0 + 20 * H).state;
    for (const v of Object.values(r.needs)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });

  it('a placed Joy + plant makes Joy drain 10% slower', () => {
    const t0 = at(8);
    let s = hatched(t0);
    s.inventory.items['cactus-trio'] = 1;
    s = placeThing(s, t0, 'home', null, 'cactus-trio', 115, 375).state;
    const joy = advance(s, t0 + 2 * H).state.needs.joy;
    expect(joy).toBeCloseTo(100 - 50 * 0.9, 0);
  });

  it('boosts stack but cap at +50%', () => {
    const t0 = at(8);
    let s = hatched(t0);
    // Joy ++ twice plus two Joy + plants: 20+20+10+10 = 60%, capped at 50%.
    s.placed.home.push({ uid: 'a', item: 'bird-of-paradise', x: 115, y: 375 }, { uid: 'b', item: 'bird-of-paradise', x: 232, y: 373 });
    s.placed.garden.push({ uid: 'c', item: 'cactus-trio', x: 40, y: 418 }, { uid: 'd', item: 'fiddle-leaf-fig', x: 362, y: 606 });
    const joy = advance(s, t0 + 2 * H).state.needs.joy;
    expect(joy).toBeCloseTo(100 - 50 * 0.5, 0);
  });
});

describe('sleep and gentle nights', () => {
  it('refills Energy in 2 h and drains the rest at half speed', () => {
    const t0 = at(10);
    let s = hatched(t0);
    s.needs.energy = 0;
    s = goToSleep(s, t0).state;
    const r = advance(s, t0 + 1 * H).state;
    expect(r.sleep.asleep).toBe(true);
    expect(r.needs.energy).toBeCloseTo(50, 0);
    expect(r.needs.tummy).toBeCloseTo(100 - (100 / 3.5) * 0.5, 0);
  });

  it('wakes by itself in the day once Energy is full', () => {
    const t0 = at(10);
    let s = hatched(t0);
    s.needs.energy = 40;
    s = goToSleep(s, t0).state;
    const r = advance(s, t0 + 2 * H);
    expect(r.state.sleep.asleep).toBe(false);
    expect(r.events.some((e) => e.type === 'woke')).toBe(true);
  });

  it('sleeps through the night until 7 am', () => {
    const t0 = at(22);
    let s = hatched(t0);
    s = goToSleep(s, t0).state;
    const at3 = advance(s, at(3, 0, 1)).state;
    expect(at3.sleep.asleep).toBe(true);
    expect(at3.needs.energy).toBe(100);
    const at7 = advance(s, at(7, 5, 1)).state;
    expect(at7.sleep.asleep).toBe(false);
  });

  it('can be woken early by a tap', () => {
    const t0 = at(22);
    const s = goToSleep(hatched(t0), t0).state;
    expect(wake(s, t0 + 10 * M).state.sleep.asleep).toBe(false);
  });

  it('dozes off where he is when Energy reaches 0', () => {
    const t0 = at(8);
    const s = hatched(t0);
    s.needs.energy = 1;
    const r = advance(s, t0 + 10 * M);
    expect(r.state.sleep.asleep).toBe(true);
    expect(r.state.sleep.dozed).toBe(true);
  });

  it('pays Rest per sleep (30 min or more), at most twice a day', () => {
    const t0 = at(10);
    let s = hatched(t0);
    s.pip.stage = 'sproutling';
    s.care.careDays = 4;
    const sleepFor = (mins: number, from: number) => {
      s.needs.energy = 0;
      s = goToSleep(s, from).state;
      s = advance(s, from + mins * M).state;
      s = wake(s, from + mins * M).state;
    };
    sleepFor(20, t0);
    expect(s.care.stats.rest).toBe(0);
    sleepFor(40, t0 + 1 * H);
    expect(s.care.stats.rest).toBe(BALANCE.restPerSleep);
    sleepFor(40, t0 + 2 * H);
    sleepFor(40, t0 + 3 * H);
    expect(s.care.stats.rest).toBe(BALANCE.restPerSleep * 2);
  });

  it('overnight sleep pays the same Rest as a nap', () => {
    const t0 = at(21, 30);
    let s = hatched(t0);
    s.pip.stage = 'sproutling';
    s = goToSleep(s, t0).state;
    s = advance(s, at(7, 30, 1)).state;
    expect(s.care.stats.rest).toBe(BALANCE.restPerSleep);
  });
});

describe('wheel', () => {
  it('gives Joy +2 and costs Energy -1 a minute, then hops off after a minute', () => {
    const t0 = at(10);
    let s = hatched(t0);
    s.needs.joy = 50;
    s = startWheel(s, t0).state;
    const r = advance(s, t0 + 2 * M).state;
    expect(r.wheel.running).toBe(false);
    // 1 min of running (+2) minus 2 min of normal drain.
    expect(r.needs.joy).toBeCloseTo(50 + 2 - (100 / (4 * 60)) * 2, 1);
    expect(r.care.playedToday).toBe(true);
  });

  it('stops at Energy 10', () => {
    const t0 = at(10);
    let s = hatched(t0);
    s.needs.energy = 10.5;
    s = startWheel(s, t0).state;
    expect(advance(s, t0 + 30_000).state.wheel.running).toBe(false);
  });
});
