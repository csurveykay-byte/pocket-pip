// Seed Shower: the Sunflower Meadow mini-game. Pure round logic, stepped by the screen each frame.
// Tap a ripe (glowing) sunflower to shake it, move Pip under the falling seeds to catch them in
// his cheeks, and tap Pip to stash them in the basket before his cheeks overflow. 45-second rounds.
import { BALANCE } from '../balance';
import type { Rand } from './rng';

const B = BALANCE.seedShower;

export type FlowerState = 'idle' | 'ripe' | 'shake' | 'picked';
export interface Flower {
  x: number;
  state: FlowerState;
  /** When the current state ends (idle, shake, picked). A ripe flower waits for a tap. */
  until: number;
  /** Shake: when the next seed drops and how many are left. */
  nextDrop: number;
  toDrop: number;
}

export type FallKind = 'seed' | 'golden' | 'petal';
export interface Faller {
  id: number;
  kind: FallKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  /** Petals sway as they drift. */
  phase: number;
  /** Bounced off full cheeks: tumbles away and isn't caught. */
  spilled: boolean;
  /** When it reached the ground (then it fades). */
  landedAt: number | null;
}

export type PopKind = 'catch' | 'golden' | 'basket' | 'flutter' | 'spill';
export interface Pop {
  id: number;
  kind: PopKind;
  x: number;
  y: number;
  at: number;
  value?: number;
}

/** A seed flying from Pip's mouth to the basket during a stash. */
export interface Flyer {
  id: number;
  at: number;
  from: [number, number];
  golden: boolean;
}

export interface Round {
  t: number;
  over: boolean;
  pip: { x: number; target: number | null; vx: number; stashAt: number | null; overflowUntil: number; fullAt: number | null };
  cheeks: { slots: number; value: number; golden: number };
  basket: number;
  /** Basket value shown, which catches up when the stashed seeds land. */
  basketShown: number;
  /** Stashes on their way to the basket: added to basketShown when they land. */
  incoming: { at: number; value: number }[];
  caughtValue: number;
  goldenCaught: number;
  spilled: number;
  shakes: number;
  flowers: Flower[];
  fallers: Faller[];
  flyers: Flyer[];
  pops: Pop[];
  nextId: number;
  rand: Rand;
}

const between = (rand: Rand, [a, b]: readonly [number, number]) => a + rand() * (b - a);
const intBetween = (rand: Rand, [a, b]: readonly [number, number]) => a + Math.floor(rand() * (b - a + 1));

/** Where the basket's opening is: stashed seeds fly here. */
export const BASKET = { x: 50, y: 742 };

export function newRound(rand: Rand = Math.random): Round {
  return {
    t: 0,
    over: false,
    pip: { x: 195, target: null, vx: 0, stashAt: null, overflowUntil: 0, fullAt: null },
    cheeks: { slots: 0, value: 0, golden: 0 },
    basket: 0,
    basketShown: 0,
    incoming: [],
    caughtValue: 0,
    goldenCaught: 0,
    spilled: 0,
    shakes: 0,
    flowers: B.flowerX.map((x) => ({ x, state: 'idle' as FlowerState, until: between(rand, B.firstRipeMs), nextDrop: 0, toDrop: 0 })),
    fallers: [],
    flyers: [],
    pops: [],
    nextId: 1,
    rand,
  };
}

export const timeLeft = (r: Round) => Math.max(0, B.durationMs - r.t);
export const isFull = (r: Round) => r.cheeks.slots >= B.cheekSlots;
export const isStashing = (r: Round) => r.pip.stashAt !== null;

/** Shake a ripe sunflower. Returns false if it isn't ripe (or the round is over). */
export function tapFlower(r: Round, i: number): boolean {
  const f = r.flowers[i];
  if (!f || r.over || f.state !== 'ripe') return false;
  f.state = 'shake';
  f.until = r.t + B.shakeMs;
  f.toDrop = intBetween(r.rand, B.seedsPerShake);
  f.nextDrop = r.t + 60;
  r.shakes += 1;
  r.pops.push({ id: r.nextId++, kind: 'flutter', x: f.x, y: B.headY + 40, at: r.t });
  const petals = intBetween(r.rand, B.petalsPerShake);
  for (let k = 0; k < petals; k++) drop(r, f, 'petal');
  return true;
}

/** Which flower (if any) a tap at (x, y) lands on. */
export function flowerAt(r: Round, x: number, y: number): number {
  let best = -1;
  let bestD: number = B.tapRadius;
  r.flowers.forEach((f, i) => {
    const d = Math.hypot(x - f.x, y - B.headY);
    if (d <= bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/** Send Pip toward an x position (he runs there and stops). Null stops him where he is. */
export function setTarget(r: Round, x: number | null) {
  r.pip.target = x == null ? null : Math.min(B.pipMaxX, Math.max(B.pipMinX, x));
}

/** Tap Pip: stash his cheeks in the basket. Returns false if there's nothing to stash. */
export function stash(r: Round): boolean {
  if (r.over || isStashing(r) || r.cheeks.slots === 0) return false;
  r.pip.stashAt = r.t;
  r.pip.target = null;
  r.pip.vx = 0;
  return true;
}

function drop(r: Round, f: Flower, kind: FallKind) {
  const angle = r.rand() * Math.PI * 2;
  const rad = 18 + r.rand() * 26;
  r.fallers.push({
    id: r.nextId++,
    kind,
    x: f.x + Math.cos(angle) * rad,
    y: B.headY + Math.sin(angle) * rad * 0.6,
    vx: kind === 'petal' ? (r.rand() - 0.5) * 30 : (r.rand() - 0.5) * 150,
    vy: kind === 'petal' ? B.petalSpeed : -60 - r.rand() * 70,
    rot: r.rand() * 360,
    spin: (r.rand() - 0.5) * (kind === 'petal' ? 160 : 420),
    phase: r.rand() * Math.PI * 2,
    spilled: false,
    landedAt: null,
  });
}

function catchSeed(r: Round, s: Faller) {
  if (isFull(r)) {
    // Cheeks are full: the seed bounces off and tumbles away. Nothing else is lost.
    s.spilled = true;
    s.vy = -240;
    s.vx = (s.x < r.pip.x ? -1 : 1) * (110 + r.rand() * 60);
    s.spin = s.vx > 0 ? 600 : -600;
    r.spilled += 1;
    r.pip.overflowUntil = r.t + B.overflowMs;
    r.pops.push({ id: r.nextId++, kind: 'spill', x: r.pip.x, y: B.groundY - 10, at: r.t });
    return;
  }
  const golden = s.kind === 'golden';
  const value = golden ? B.goldenValue : 1;
  r.cheeks.slots += 1;
  r.cheeks.value += value;
  if (golden) {
    r.cheeks.golden += 1;
    r.goldenCaught += 1;
  }
  r.caughtValue += value;
  if (isFull(r)) r.pip.fullAt = r.t;
  r.pops.push({ id: r.nextId++, kind: golden ? 'golden' : 'catch', x: r.pip.x, y: B.catchLineY - 40, at: r.t });
  s.landedAt = -1; // removed below
}

/** Move the seeds from Pip's cheeks into the basket. */
function commitStash(r: Round) {
  if (!r.cheeks.slots) return;
  r.basket += r.cheeks.value;
  r.cheeks = { slots: 0, value: 0, golden: 0 };
  r.pip.fullAt = null;
}

/** Advance the round by dt milliseconds. */
export function step(r: Round, dtMs: number) {
  if (r.over) return;
  const dt = Math.min(dtMs, 50);
  r.t += dt;
  const sec = dt / 1000;

  // Flowers: idle → ripe → (tap) → shake → picked → idle …
  for (const f of r.flowers) {
    if (f.state === 'idle' && r.t >= f.until) f.state = 'ripe';
    else if (f.state === 'shake') {
      while (f.toDrop > 0 && r.t >= f.nextDrop) {
        drop(r, f, r.rand() < B.goldenChance ? 'golden' : 'seed');
        f.toDrop -= 1;
        f.nextDrop += (B.shakeMs * 0.8) / 6;
      }
      if (r.t >= f.until) {
        f.state = 'picked';
        f.until = r.t + B.pickedMs;
      }
    } else if (f.state === 'picked' && r.t >= f.until) {
      f.state = 'idle';
      f.until = r.t + between(r.rand, B.idleMs);
    }
  }

  // Pip runs toward his target, unless he's busy stashing.
  const p = r.pip;
  if (p.stashAt !== null) {
    const [sq, pour, done] = B.stashMs;
    const into = r.t - p.stashAt;
    if (into >= sq && r.cheeks.slots) {
      const n = Math.min(6, r.cheeks.slots);
      for (let k = 0; k < n; k++) r.flyers.push({ id: r.nextId++, at: p.stashAt + sq + k * 45, from: [p.x, B.catchLineY + 24], golden: k < r.cheeks.golden });
      const lands = p.stashAt + sq + pour;
      r.pops.push({ id: r.nextId++, kind: 'basket', x: BASKET.x, y: BASKET.y - 70, at: lands, value: r.cheeks.value });
      r.incoming.push({ at: lands, value: r.cheeks.value });
      commitStash(r);
    }
    if (into >= sq + pour + done) p.stashAt = null;
    p.vx = 0;
  } else if (p.target !== null) {
    const dx = p.target - p.x;
    const stepX = Math.sign(dx) * Math.min(Math.abs(dx), B.pipSpeed * sec);
    p.x += stepX;
    p.vx = sec > 0 ? stepX / sec : 0;
    if (Math.abs(dx) < 0.5) {
      p.target = null;
      p.vx = 0;
    }
  } else p.vx = 0;

  // The basket count catches up as the flying seeds land.
  for (const inc of r.incoming) if (inc.at <= r.t) r.basketShown += inc.value;
  r.incoming = r.incoming.filter((inc) => inc.at > r.t);

  // Falling things.
  for (const s of r.fallers) {
    if (s.landedAt !== null) continue;
    const prevY = s.y;
    if (s.kind === 'petal' && !s.spilled) {
      s.phase += sec * 2.4;
      s.x += (s.vx + Math.sin(s.phase) * 40) * sec;
      s.y += B.petalSpeed * sec;
    } else {
      s.vy += (s.kind === 'golden' && !s.spilled ? B.goldenGravity : B.gravity) * sec;
      s.x += s.vx * sec;
      s.y += s.vy * sec;
    }
    s.rot += s.spin * sec;
    if (s.x < 10) {
      s.x = 10;
      s.vx = Math.abs(s.vx) * 0.6;
    } else if (s.x > 380) {
      s.x = 380;
      s.vx = -Math.abs(s.vx) * 0.6;
    }
    // Caught as it crosses the top of Pip's head (not while he's stashing).
    if (s.kind !== 'petal' && !s.spilled && p.stashAt === null && prevY < B.catchLineY && s.y >= B.catchLineY && Math.abs(s.x - p.x) <= B.catchHalfWidth) {
      catchSeed(r, s);
      continue;
    }
    if (s.y >= B.groundY + (s.id % 5) * 6) {
      s.y = B.groundY + (s.id % 5) * 6;
      s.landedAt = r.t;
    }
  }
  // Caught seeds are gone; landed ones fade for a moment, then go.
  r.fallers = r.fallers.filter((s) => s.landedAt !== -1 && (s.landedAt === null || r.t - s.landedAt < 700) && s.y < 900);
  r.flyers = r.flyers.filter((fl) => r.t - fl.at < 520);
  r.pops = r.pops.filter((pp) => r.t - pp.at < 1100);

  if (r.t >= B.durationMs) {
    // Time's up: whatever is still in Pip's cheeks goes in the basket too (no harsh fails).
    commitStash(r);
    r.basketShown = r.basket;
    r.incoming = [];
    r.over = true;
  }
}

export function starsFor(basket: number): 1 | 2 | 3 {
  const [two, three] = B.starsAt;
  return basket >= three ? 3 : basket >= two ? 2 : 1;
}

/** Which cheek drawing to show for the seeds held. */
export function cheekStage(slots: number): 'empty' | 'little' | 'half' | 'full' {
  const [little, half, full] = B.cheekStages;
  if (slots >= full) return 'full';
  if (slots >= half) return 'half';
  if (slots >= little) return 'little';
  return 'empty';
}

/** Pip's pose this frame, most important first. */
export function pipPose(r: Round): string {
  const p = r.pip;
  if (p.stashAt !== null) {
    const [sq, pour] = B.stashMs;
    const into = r.t - p.stashAt;
    return into < sq ? 'stash.1' : into < sq + pour ? 'stash.2' : 'stash.3';
  }
  if (r.t < p.overflowUntil) return 'cheeks.overflowing';
  if (Math.abs(p.vx) > 40) return p.vx < 0 ? 'run-left' : 'run-right';
  if (!isFull(r) && r.fallers.some((s) => s.kind !== 'petal' && !s.spilled && s.landedAt === null && s.vy > 0 && s.y > B.catchLineY - 190 && s.y < B.catchLineY && Math.abs(s.x - p.x) < 60)) return 'catch';
  return `cheeks.${cheekStage(r.cheeks.slots)}`;
}
