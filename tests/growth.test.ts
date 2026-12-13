import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/balance';
import { bathComplete, feed, finishGame, pet, playYarn, startGame, startWheel } from '../src/game/actions';
import { devNextCareDay, devSetCareStats, devTriggerPoorly } from '../src/game/dev';
import { advance } from '../src/game/sim';
import { careShares, xpToNext } from '../src/game/progress';
import type { GameState } from '../src/game/types';
import { at, H, hatched, M, refresh, sproutling } from './helpers';

function feedAndPlay(s: GameState, t: number): GameState {
  s.needs.tummy = 50;
  s.sleep.asleep = false;
  s = feed(s, t, 'pea-flakes').state;
  s.inventory.items['yarn-ball'] = 1;
  s.yarn.cooldownUntil = 0;
  return playYarn(s, t + 1000).state;
}

describe('care days', () => {
  it('completes once fed and played with, at most once a calendar day', () => {
    const t = at(10);
    let s = hatched(t);
    s = feedAndPlay(s, t);
    expect(s.care.careDays).toBe(1);
    s.inventory.food['pea-flakes'] = 5;
    s = feedAndPlay(s, t + 2 * H);
    expect(s.care.careDays).toBe(1);
    // Next day, after a daily reset, it can complete again.
    s = refresh(advance(s, at(10, 0, 1)).state);
    s = feedAndPlay(s, at(10, 0, 1));
    expect(s.care.careDays).toBe(2);
  });

  it('petting is not play', () => {
    const t = at(10);
    let s = hatched(t);
    s.needs.tummy = 50;
    s = feed(s, t, 'pea-flakes').state;
    s = pet(s, t + 1000).state;
    expect(s.care.careDays).toBe(0);
  });

  it('missed days never undo progress', () => {
    const t = at(10);
    let s = feedAndPlay(hatched(t), t);
    s = advance(s, at(10, 0, 5)).state;
    expect(s.care.careDays).toBe(1);
  });

  it('becomes a Sproutling when care day 3 completes', () => {
    const t = at(10);
    let s = hatched(t);
    for (let d = 0; d < 3; d++) {
      const td = at(10, 0, d);
      s = refresh(advance(s, td).state);
      s.inventory.food['pea-flakes'] = 5;
      s = feedAndPlay(s, td);
      expect(s.pip.stage).toBe(d < 2 ? 'pipling' : 'sproutling');
    }
  });

  it('cannot complete while poorly, but can once cured', () => {
    const t = at(10);
    let s = devTriggerPoorly(hatched(t), t).state;
    s = feedAndPlay(s, t);
    expect(s.care.careDays).toBe(0);
    s.inventory.food['chamomile-tonic'] = 1;
    s = feed(s, t + M, 'chamomile-tonic').state;
    expect(s.poorly.is).toBe(false);
    expect(s.care.careDays).toBe(1);
  });
});

describe('care stats', () => {
  it('only count during the Sproutling stage', () => {
    const t = at(10);
    let s = hatched(t);
    s.needs.tummy = 10;
    s = feed(s, t, 'pea-flakes').state;
    expect(s.care.stats.appetite).toBe(0);
    let sp = sproutling(t);
    sp.needs.tummy = 10;
    sp = feed(sp, t, 'pea-flakes').state;
    expect(sp.care.stats.appetite).toBe(BALANCE.appetitePerFood);
  });

  it('a care-stat boost makes gains bigger', () => {
    const t = at(10);
    let s = sproutling(t);
    s.inventory.items['lemon-tree'] = 1;
    s.placed.home.push({ uid: 'lemon', item: 'lemon-tree', x: 115, y: 375 }); // Appetite ++
    s.needs.tummy = 10;
    s = feed(s, t, 'pea-flakes').state;
    expect(s.care.stats.appetite).toBeCloseTo(BALANCE.appetitePerFood * 1.2);
  });

  it('shares add up to 100%', () => {
    const s = sproutling();
    s.care.stats = { affection: 1, appetite: 1, rest: 1 };
    const sh = careShares(s);
    expect(sh.affection + sh.appetite + sh.rest).toBe(100);
  });

  it('petting Affection is capped at 10 a day', () => {
    const t = at(10);
    let s = sproutling(t);
    for (let i = 0; i < 15; i++) s = pet(s, t + i * (BALANCE.pet.cooldownMs + 1000)).state;
    expect(s.care.stats.affection).toBe(BALANCE.pet.affectionCapPerDay);
  });
});

describe('evolution', () => {
  const toDayTen = (stats: GameState['care']['stats'], last: 'affection' | 'appetite' | 'rest') => {
    const t = at(10);
    let s = sproutling(t);
    s.care.careDays = 9;
    s = devSetCareStats(s, t, stats, last).state;
    return feedAndPlay(s, t);
  };

  it('evolves into the form of the highest care stat when care day 10 completes', () => {
    expect(toDayTen({ affection: 30, appetite: 10, rest: 10 }, 'rest').pip.stage).toBe('blossom');
    expect(toDayTen({ affection: 10, appetite: 40, rest: 10 }, 'rest').pip.stage).toBe('berry');
    expect(toDayTen({ affection: 10, appetite: 10, rest: 50 }, 'affection').pip.stage).toBe('forest');
  });

  it('a tie goes to the stat raised most recently', () => {
    // feedAndPlay raises appetite (+2) then affection (+2) last.
    const s = toDayTen({ affection: 20, appetite: 20, rest: 10 }, 'rest');
    expect(s.care.stats.affection).toBe(s.care.stats.appetite);
    expect(s.pip.stage).toBe('blossom');
  });

  it('care stats stop changing after evolution, care days carry on', () => {
    let s = toDayTen({ affection: 30, appetite: 10, rest: 10 }, 'affection');
    const before = { ...s.care.stats };
    s = refresh(advance(s, at(10, 0, 1)).state);
    s.inventory.food['pea-flakes'] = 5;
    s = feedAndPlay(s, at(10, 0, 1));
    expect(s.care.stats).toEqual(before);
    expect(s.care.careDays).toBe(11);
  });

  it('the dev panel can raise Pip to each final form', () => {
    for (const [stat, form] of [
      ['affection', 'blossom'],
      ['appetite', 'berry'],
      ['rest', 'forest'],
    ] as const) {
      const t = at(10);
      let s = hatched(t);
      for (let i = 0; i < 3; i++) s = devNextCareDay(s, t).state;
      expect(s.pip.stage).toBe('sproutling');
      s = devSetCareStats(s, t, { [stat]: 50 }, stat).state;
      for (let i = 0; i < 7; i++) s = devNextCareDay(s, t).state;
      expect(s.pip.stage).toBe(form);
      expect(s.ui.pendingEvolution).toBe(form);
    }
  });

  it('leaning into one stat through play reaches its form', () => {
    // A Sproutling week of normal care (2 feeds, 3 pets, 1 wheel-equivalent yarn, 2 naps)
    // plus 3 rounds a day of one stat's games.
    const lean = (gameId: string) => {
      let s = sproutling(at(8));
      for (let d = 0; d < 7; d++) {
        const t = at(9, 0, d);
        s = refresh(advance(s, t).state, { tummy: 40 });
        s.inventory.food['pea-flakes'] = 10;
        s = feed(s, t, 'pea-flakes').state;
        s = feed(s, t + M, 'pea-flakes').state;
        for (let p = 0; p < 3; p++) s = pet(s, t + (2 + p * 2) * M).state;
        for (let g = 0; g < 3; g++) {
          s.needs.energy = 100;
          s = startGame(s, t + (10 + g) * M, gameId).state;
          s = finishGame(s, t + (10 + g) * M + 30_000, gameId, 25).state;
        }
        s.care.stats.rest += BALANCE.restPerSleep * 2; // two naps
      }
      return s.pip.stage;
    };
    expect(lean('kite-flight')).toBe('blossom');
    expect(lean('market-rush')).toBe('berry');
    expect(lean('firefly-catch')).toBe('forest');
  });
});

describe('levels', () => {
  it('starts at Lv 1 and levels up with XP', () => {
    const s = hatched();
    expect(s.level).toBe(1);
    expect(xpToNext(1)).toBeGreaterThan(0);
  });

  it('a care day a day with a few mini-games reaches Lv 10–12 by evolution and ~15 in two weeks', () => {
    let s = hatched(at(8));
    let levelAtEvolution = 0;
    for (let d = 0; d < 14; d++) {
      const t = at(9, 0, d);
      s = refresh(advance(s, t).state, { tummy: 40, joy: 60, clean: 40 });
      s.inventory.food['pea-flakes'] = 10;
      for (let f = 0; f < 4; f++) {
        s.needs.tummy = 40;
        s = feed(s, t + f * H, 'pea-flakes').state;
      }
      for (let p = 0; p < 5; p++) s = pet(s, t + p * 2 * M).state;
      for (let w = 0; w < 2; w++) {
        s = startWheel(s, t + 6 * H + w * 5 * M).state;
        s = advance(s, t + 6 * H + w * 5 * M + 2 * M).state;
      }
      s = bathComplete(s, t + 7 * H, 40).state;
      for (let g = 0; g < 3; g++) {
        s.needs.energy = 100;
        s = startGame(s, t + 5 * H + g * M, 'seed-shower').state;
        s = finishGame(s, t + 5 * H + g * M + 30_000, 'seed-shower', 20).state;
      }
      if (s.care.careDays === 10 && !levelAtEvolution) levelAtEvolution = s.level;
    }
    expect(levelAtEvolution).toBeGreaterThanOrEqual(10);
    expect(levelAtEvolution).toBeLessThanOrEqual(12);
    expect(s.level).toBeGreaterThanOrEqual(14);
    expect(s.level).toBeLessThanOrEqual(16);
  });

  it('no XP while poorly', () => {
    const t = at(10);
    let s = devTriggerPoorly(hatched(t), t).state;
    s.needs.tummy = 40;
    const xp = s.xp;
    s = feed(s, t, 'pea-flakes').state;
    expect(s.xp).toBe(xp);
  });
});
