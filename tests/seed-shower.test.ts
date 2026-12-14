import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/balance';
import { finishGame, startGame } from '../src/game/actions';
import { seeded } from '../src/game/rng';
import * as SS from '../src/game/seedShower';
import { closeEyes, recolour } from '../src/sprites/svgEdit';
import { at, hatched } from './helpers';

const B = BALANCE.seedShower;

/** Run a round with a simple player: shake ripe flowers, chase the lowest seed, stash when full. */
function play(rand = seeded(7), stashAt: number = B.cheekSlots) {
  const r = SS.newRound(rand);
  let stashes = 0;
  while (!r.over) {
    r.flowers.forEach((f, i) => f.state === 'ripe' && SS.tapFlower(r, i));
    const next = r.fallers.filter((s) => s.kind !== 'petal' && !s.spilled && s.landedAt === null && s.y < B.catchLineY).sort((a, b) => b.y - a.y)[0];
    if (next) SS.setTarget(r, next.x);
    if (r.cheeks.slots >= stashAt && SS.stash(r)) stashes += 1;
    SS.step(r, 16);
  }
  return { r, stashes };
}

describe('Seed Shower', () => {
  it('ripens flowers, shakes only ripe ones and drops seeds', () => {
    const r = SS.newRound(seeded(1));
    expect(SS.tapFlower(r, 0)).toBe(false); // not ripe yet
    for (let i = 0; i < 200 && r.flowers[0].state !== 'ripe'; i++) SS.step(r, 16);
    expect(r.flowers[0].state).toBe('ripe');
    expect(SS.tapFlower(r, 0)).toBe(true);
    expect(r.flowers[0].state).toBe('shake');
    for (let i = 0; i < 70; i++) SS.step(r, 16);
    expect(r.fallers.filter((s) => s.kind !== 'petal').length).toBeGreaterThanOrEqual(B.seedsPerShake[0]);
    expect(r.flowers[0].state).toBe('picked');
  });

  it('finds the flower under a tap', () => {
    const r = SS.newRound();
    expect(SS.flowerAt(r, B.flowerX[1] + 10, B.headY - 10)).toBe(1);
    expect(SS.flowerAt(r, B.flowerX[1], B.headY + 200)).toBe(-1);
  });

  it('catches seeds into the cheeks, stashes them in the basket and ends after 45 seconds', () => {
    const { r, stashes } = play();
    expect(r.t).toBeGreaterThanOrEqual(B.durationMs);
    expect(r.caughtValue).toBeGreaterThan(20);
    expect(stashes).toBeGreaterThan(0);
    // Everything caught ends up in the basket (cheeks are emptied at the end), and nothing else.
    expect(r.basket).toBe(r.caughtValue);
    expect(r.basketShown).toBe(r.basket);
    expect(r.cheeks.slots).toBe(0);
  });

  it('spills seeds that hit full cheeks, and loses nothing else', () => {
    const { r } = play(seeded(3), 99); // never stashes
    expect(r.spilled).toBeGreaterThan(0);
    expect(r.basket).toBe(r.caughtValue);
    expect(r.basket).toBeLessThanOrEqual(B.cheekSlots * B.goldenValue);
  });

  it('stash ignores empty cheeks and taps while already stashing', () => {
    const r = SS.newRound();
    expect(SS.stash(r)).toBe(false);
    r.cheeks = { slots: 3, value: 7, golden: 1 };
    expect(SS.stash(r)).toBe(true);
    expect(SS.stash(r)).toBe(false);
    expect(SS.pipPose(r)).toBe('stash.1');
    for (let i = 0; i < 20; i++) SS.step(r, 16);
    expect(SS.pipPose(r)).toBe('stash.2');
    expect(r.basket).toBe(7);
    expect(r.basketShown).toBe(0); // still flying to the basket
    for (let i = 0; i < 60; i++) SS.step(r, 16);
    expect(r.basketShown).toBe(7);
    expect(SS.isStashing(r)).toBe(false);
  });

  it('gives 1 to 3 stars by seeds in the basket', () => {
    expect(SS.starsFor(0)).toBe(1);
    expect(SS.starsFor(B.starsAt[0])).toBe(2);
    expect(SS.starsFor(B.starsAt[1])).toBe(3);
  });

  it('pays by stars and moves the meadow task by golden seeds caught', () => {
    let s = hatched();
    const t = at(13);
    s = startGame(s, t, 'seed-shower').state;
    const res = finishGame(s, t + 45_000, 'seed-shower', 85, { stars: SS.starsFor(85), taskSteps: 4 });
    expect(res.reward?.stars).toBe(3);
    expect(res.reward?.seeds).toBe(50 * BALANCE.stub.firstRoundSeedMultiplier);
    expect(res.state.places.taskProgress['sunflower-meadow']).toBe(4);
  });
});

describe('sprite stand-ins', () => {
  const files = import.meta.glob('../handover/sprites/pip/*.svg', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

  it('closes every open eye on Pip’s standing sprites', () => {
    let changed = 0;
    for (const svg of Object.values(files)) {
      const out = closeEyes(svg);
      // No catch-lights or open happy eyes are left once the eyes are closed.
      expect(out).not.toMatch(/<ellipse [^>]*stroke="#5A3B2B" stroke-width="[\d.]+"\/><circle [^>]*fill="#fff"/);
      if (out !== svg) changed += 1;
    }
    expect(changed).toBeGreaterThan(80);
  });

  it('recolours wild-grey art for another coat', () => {
    const svg = '<path fill="#AFA49A"/><path fill="#857970"/><path fill="#5A3B2B"/>';
    const out = recolour(svg, 'golden');
    expect(out).toContain('#E9A75E');
    expect(out).toContain('#5A3B2B'); // ink stays
    expect(recolour(svg, 'no-such-coat')).toBe(svg);
  });
});
