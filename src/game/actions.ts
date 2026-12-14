// Player actions. Each is a pure function of (state, now, …) that first
// catches the simulation up to `now`, then applies the action.
import { BALANCE } from '../balance';
import {
  BUNDLES,
  food,
  game,
  GARDEN_TASKS,
  gardenSeed,
  gardenSeedPacketId,
  item,
  place,
  scarf,
  skin,
  type GardenTaskDef,
  type NeedId,
} from '../data';
import { areaTakes, isFixedKind, kindOf, placedCount, spareCount, spotFor, thingOfKind, veggiePlotIds, type Area } from './decor';
import { addCareStat, addXp, checkCareDay, isFinalStage } from './progress';
import { advanceMut, checkMolly, clamp, growMs, stopWheel, wakeUp } from './sim';
import { localHour } from './time';
import type { GameEvent, GameState, Pronoun, Result } from './types';

type Fn = (s: GameState, now: number, events: GameEvent[]) => string | void;

/** Clone, catch up to now, apply. If fn returns a string it is an error and nothing changes. */
function act(state: GameState, now: number, fn: Fn): Result {
  const s = structuredClone(state);
  const events: GameEvent[] = [];
  advanceMut(s, now, events);
  const err = fn(s, now, events);
  if (typeof err === 'string') return { state, events: [], error: err };
  return { state: s, events };
}

function applyNeedEffects(s: GameState, effects: Partial<Record<NeedId, number>>): void {
  for (const [k, v] of Object.entries(effects) as [NeedId, number][]) s.needs[k] = clamp(s.needs[k] + v);
}

const ASLEEP = '{name} is asleep.';

// ── First run ──────────────────────────────────────────────────────────

export function tapSeed(state: GameState, now: number): Result {
  return act(state, now, (s) => {
    if (s.firstRun.stage !== 'seed') return 'Already hatched';
    s.firstRun.taps += 1;
    if (s.firstRun.taps >= s.firstRun.hatchOnTap) {
      s.firstRun.stage = 'naming';
      s.pip.stage = 'pipling';
      s.pip.bornAt = now;
    }
  });
}

export function namePip(state: GameState, now: number, name: string, pronoun: Pronoun): Result {
  return act(state, now, (s) => {
    s.pip.name = cleanName(name);
    s.pip.pronoun = pronoun;
    s.firstRun.stage = 'tip';
  });
}

export function finishTip(state: GameState, now: number): Result {
  return act(state, now, (s) => {
    s.firstRun.stage = 'done';
  });
}

export function cleanName(name: string): string {
  const n = name.trim().slice(0, BALANCE.nameMaxLength);
  return n || 'Pip';
}

export function rename(state: GameState, now: number, name: string): Result {
  return act(state, now, (s) => {
    s.pip.name = cleanName(name);
  });
}

// ── Petting and feeding ────────────────────────────────────────────────

/** Rubbing a finger across Pip. Returns events with floats when it paid out. */
export function pet(state: GameState, now: number): Result {
  return act(state, now, (s, t, events) => {
    if (s.sleep.asleep) return ASLEEP;
    if (t < s.pet.cooldownUntil) return 'cooldown';
    s.pet.cooldownUntil = t + BALANCE.pet.cooldownMs;
    s.needs.joy = clamp(s.needs.joy + BALANCE.pet.joy);
    events.push({ type: 'float', text: `Joy +${BALANCE.pet.joy}` });
    if (s.care.petAffectionToday < BALANCE.pet.affectionCapPerDay) {
      s.care.petAffectionToday += BALANCE.pet.affection;
      addCareStat(s, 'affection', BALANCE.pet.affection, t);
    }
    addXp(s, BALANCE.xp.pet, events);
  });
}

export function cure(s: GameState, t: number, events: GameEvent[]): void {
  s.poorly.is = false;
  s.poorly.zeroMs = 0;
  s.poorly.since = null;
  s.molly.cardPending = false;
  events.push({ type: 'toast', text: '{name} feels much better!' });
  checkCareDay(s, t, events);
}

export function feed(state: GameState, now: number, foodId: string): Result {
  return act(state, now, (s, t, events) => {
    const f = food(foodId);
    if (!f) return 'Unknown food';
    if ((s.inventory.food[foodId] ?? 0) <= 0) return 'None left';
    if (s.sleep.asleep) return ASLEEP;
    if (f.cures === 'poorly') {
      if (!s.poorly.is) return '{name} feels fine. Keep the tonic for the sniffles.';
      s.inventory.food[foodId] -= 1;
      cure(s, t, events);
      return;
    }
    if (s.needs.tummy >= BALANCE.fullTummyAt) return 'full';
    s.inventory.food[foodId] -= 1;
    applyNeedEffects(s, f.effects);
    for (const [k, v] of Object.entries(f.effects)) events.push({ type: 'float', text: `${cap(k)} +${v}` });
    addCareStat(s, 'appetite', BALANCE.appetitePerFood, t);
    addXp(s, BALANCE.xp.feed, events);
    s.care.fedToday = true;
    checkCareDay(s, t, events);
  });
}

const cap = (k: string) => k[0].toUpperCase() + k.slice(1);

// ── Sleep ──────────────────────────────────────────────────────────────

export function goToSleep(state: GameState, now: number): Result {
  return act(state, now, (s, t, events) => {
    if (s.sleep.asleep) return;
    stopWheel(s, t, events);
    s.sleep = { ...s.sleep, asleep: true, since: t, dozed: false, restPaid: false };
  });
}

export function wake(state: GameState, now: number): Result {
  return act(state, now, (s) => {
    if (!s.sleep.asleep) return;
    wakeUp(s);
  });
}

// ── Wheel and yarn ─────────────────────────────────────────────────────

export function startWheel(state: GameState, now: number): Result {
  return act(state, now, (s, t) => {
    if (s.sleep.asleep) return ASLEEP;
    if (s.wheel.running) return;
    if (s.needs.energy <= BALANCE.wheel.stopAtEnergy) return "{name}'s too tired. Let {him} rest first.";
    s.wheel = { running: true, startedAt: t };
  });
}

export function hopOffWheel(state: GameState, now: number): Result {
  return act(state, now, (s, t, events) => {
    stopWheel(s, t, events);
  });
}

export function playYarn(state: GameState, now: number): Result {
  return act(state, now, (s, t, events) => {
    if ((s.inventory.items['yarn-ball'] ?? 0) <= 0) return 'No yarn ball yet';
    if (s.sleep.asleep) return ASLEEP;
    if (t < s.yarn.cooldownUntil) return 'yarn-cooldown';
    stopWheel(s, t, events);
    s.yarn.playingUntil = t + BALANCE.yarn.durationMs;
    s.yarn.cooldownUntil = t + BALANCE.yarn.durationMs + BALANCE.yarn.cooldownMs;
    s.needs.joy = clamp(s.needs.joy + BALANCE.yarn.joy);
    events.push({ type: 'float', text: `Joy +${BALANCE.yarn.joy}` });
    addCareStat(s, 'affection', BALANCE.yarn.affection, t);
    addXp(s, BALANCE.xp.yarn, events);
    s.care.playedToday = true;
    checkCareDay(s, t, events);
  });
}

// Wheel runs end inside the simulation; check the care day when they do.
export function settle(state: GameState, now: number): Result {
  return act(state, now, (s, t, events) => {
    checkCareDay(s, t, events);
  });
}

// ── Sand bath ──────────────────────────────────────────────────────────

export function bathRoll(state: GameState, now: number): Result {
  return act(state, now, (s) => {
    if (s.sleep.asleep) return ASLEEP;
    s.needs.clean = clamp(s.needs.clean + BALANCE.bath.perRoll);
  });
}

/** Called once when the meter reaches 100. Pays only if the bath started below 60. */
export function bathComplete(state: GameState, now: number, startClean: number): Result {
  return act(state, now, (s, _t, events) => {
    s.needs.clean = 100;
    if (startClean < BALANCE.bath.rewardIfCleanBelow) {
      s.needs.joy = clamp(s.needs.joy + BALANCE.bath.rewardJoy);
      s.seeds += BALANCE.bath.rewardSeeds;
      addXp(s, BALANCE.xp.bath, events);
    }
  });
}

// ── Shop ───────────────────────────────────────────────────────────────

export type BuyKind = 'food' | 'gardenSeed' | 'item' | 'bundle' | 'coat' | 'scarf';

export function maxOwned(itemId: string): number {
  return BALANCE.itemMaxOwned[itemId] ?? 1;
}

export function buy(state: GameState, now: number, kind: BuyKind, id: string, qty = 1): Result {
  return act(state, now, (s) => {
    qty = Math.max(1, Math.min(BALANCE.maxQuantityPerPurchase, Math.floor(qty)));
    const pay = (price: number, currency: 'seeds' | 'dewdrops' = 'seeds') => {
      if (s[currency] < price) return currency === 'seeds' ? 'Not enough seeds' : 'Not enough dewdrops';
      s[currency] -= price;
    };
    switch (kind) {
      case 'food': {
        const f = food(id);
        if (!f || !f.forSale || f.price == null) return 'Not for sale';
        const e = pay(f.price * qty);
        if (e) return e;
        s.inventory.food[id] = (s.inventory.food[id] ?? 0) + qty;
        return;
      }
      case 'gardenSeed': {
        const g = gardenSeed(id);
        if (!g) return 'Not for sale';
        const e = pay(g.price * qty);
        if (e) return e;
        const k = gardenSeedPacketId(id);
        s.inventory.gardenSeeds[k] = (s.inventory.gardenSeeds[k] ?? 0) + qty;
        return;
      }
      case 'item': {
        const it = item(id);
        if (!it || !it.forSale || it.price == null) return 'Not for sale';
        if (it.unlockLevel && s.level < it.unlockLevel) return `Unlocks at Lv ${it.unlockLevel}`;
        if ((s.inventory.items[id] ?? 0) >= maxOwned(id)) return 'Already owned';
        const e = pay(it.price, it.currency);
        if (e) return e;
        s.inventory.items[id] = (s.inventory.items[id] ?? 0) + 1;
        return;
      }
      case 'bundle': {
        const b = BUNDLES.find((x) => x.id === id);
        if (!b) return 'Not for sale';
        if (b.contents.every((c) => (s.inventory.items[c] ?? 0) >= 1)) return 'Already owned';
        const e = pay(b.price);
        if (e) return e;
        for (const c of b.contents) s.inventory.items[c] = Math.max(1, s.inventory.items[c] ?? 0);
        return;
      }
      case 'coat': {
        const c = skin(id);
        if (!c) return 'Not for sale';
        if (s.inventory.coats.includes(id)) return 'Already owned';
        const e = pay(c.price);
        if (e) return e;
        s.inventory.coats.push(id);
        return;
      }
      case 'scarf': {
        const c = scarf(id);
        if (!c) return 'Not for sale';
        if (s.inventory.scarves.includes(id)) return 'Already owned';
        const e = pay(c.price);
        if (e) return e;
        s.inventory.scarves.push(id);
        return;
      }
    }
  });
}

export function equipCoat(state: GameState, now: number, id: string): Result {
  return act(state, now, (s) => {
    if (!s.inventory.coats.includes(id)) return 'Not owned';
    s.pip.coat = id;
  });
}

export function equipScarf(state: GameState, now: number, id: string): Result {
  return act(state, now, (s) => {
    if (!s.inventory.scarves.includes(id)) return 'Not owned';
    s.pip.scarf = id;
  });
}

// ── Decorate ───────────────────────────────────────────────────────────

export type { Area };
export { placedCount, veggiePlotIds };

/**
 * Put an item down at (x, y), or move one that's already placed. `uid` null places a new one
 * from storage; otherwise it moves (and, if `itemId` differs, swaps) the placed thing `uid`.
 * `z` is its layer if the player set one (null = layered by where it stands).
 * The UI keeps (x, y) inside the item's zone.
 */
export function placeThing(state: GameState, now: number, area: Area, uid: string | null, itemId: string, x: number, y: number, z: number | null = null): Result {
  return act(state, now, (s, t, events) => {
    const it = item(itemId);
    if (!it || !areaTakes(area, it.slot)) return "That doesn't go here";
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < -50 || x > 440 || y < -50 || y > 900) return 'Off the edge';
    if (z !== null && !Number.isFinite(z)) return 'Bad layer';
    const list = s.placed[area];
    if (uid === null) {
      if (spareCount(s, itemId) <= 0) return (s.inventory.items[itemId] ?? 0) > 0 ? 'Already placed' : 'Not owned';
      let id = `${itemId}-${(now % 1e9).toString(36)}`;
      while (list.some((p) => p.uid === id) || s.garden.plots[`${id}:0`] !== undefined) id += 'x';
      list.push(z === null ? { uid: id, item: itemId, x, y } : { uid: id, item: itemId, x, y, z });
      if (it.slot === 'veggie-bed') for (const p of veggiePlotIds(id)) s.garden.plots[p] = null;
    } else {
      const thing = list.find((p) => p.uid === uid);
      if (!thing) return 'Not placed here';
      if (thing.item !== itemId) {
        if (kindOf(thing.item) !== it.slot) return "That doesn't go here";
        if (spareCount(s, itemId) <= 0) return 'Not owned';
        if (it.slot === 'wheel') stopWheel(s, t, events);
        thing.item = itemId;
      }
      thing.x = x;
      thing.y = y;
      if (z === null) delete thing.z;
      else thing.z = z;
    }
    if (area === 'garden') gardenTaskProgress(s, 'place-garden-item', t, events);
  });
}

/** Take a placed thing back into storage. The bed, wheel, mailbox and watering can stay out. */
export function putAway(state: GameState, now: number, area: Area, uid: string): Result {
  return act(state, now, (s) => {
    const i = s.placed[area].findIndex((p) => p.uid === uid);
    if (i < 0) return 'Not placed here';
    const kind = kindOf(s.placed[area][i].item);
    if (isFixedKind(kind)) return 'This one can be moved or swapped, but not put away';
    if (kind === 'veggie-bed') {
      if (veggiePlotIds(uid).some((p) => s.garden.plots[p])) return 'Harvest or dig up its plots first';
      for (const p of veggiePlotIds(uid)) delete s.garden.plots[p];
    }
    s.placed[area].splice(i, 1);
  });
}

/** Swap the room's wheel for another owned one (the shop's "Put in my room"). */
export function equipWheel(state: GameState, now: number, wheelId: string): Result {
  return act(state, now, (s, t, events) => {
    if ((s.inventory.items[wheelId] ?? 0) <= 0) return 'Not owned';
    stopWheel(s, t, events);
    const wheel = thingOfKind(s, 'home', 'wheel');
    if (wheel) wheel.item = wheelId;
    else {
      const sl = spotFor('home', wheelId)!;
      s.placed.home.push({ uid: 'wheel', item: wheelId, x: sl.x, y: sl.y });
    }
  });
}

// ── Garden ─────────────────────────────────────────────────────────────

function gardenTaskProgress(s: GameState, action: GardenTaskDef['action'], t: number, events: GameEvent[]): void {
  for (const task of s.garden.tasks) {
    const def = GARDEN_TASKS.find((d) => d.id === task.id);
    if (!def || def.action !== action || task.done) continue;
    task.progress += 1;
    if (task.progress >= def.target) {
      task.done = true;
      s.seeds += BALANCE.gardenTaskSeeds;
      addXp(s, BALANCE.xp.gardenTask, events);
      events.push({ type: 'taskDone', text: def.text, seeds: BALANCE.gardenTaskSeeds });
    }
  }
  void t;
}

export function plant(state: GameState, now: number, plotId: string, crop: string): Result {
  return act(state, now, (s, t, events) => {
    if (!(plotId in s.garden.plots)) return 'No such plot';
    if (s.garden.plots[plotId]) return 'Something is growing here';
    const k = gardenSeedPacketId(crop);
    if ((s.inventory.gardenSeeds[k] ?? 0) <= 0) return 'No seed packets';
    s.inventory.gardenSeeds[k] -= 1;
    s.garden.plots[plotId] = { crop, phase: 'grow', grownMs: 0, needsWater: true, halfwayAsked: false, ready: false, plantedAt: t };
    addXp(s, BALANCE.xp.gardenAction, events);
    gardenTaskProgress(s, 'plant', t, events);
  });
}

export function water(state: GameState, now: number, plotId: string): Result {
  return act(state, now, (s, t, events) => {
    const p = s.garden.plots[plotId];
    if (!p) return 'Nothing planted here';
    if (!p.needsWater) return 'needs-no-water';
    p.needsWater = false;
    addXp(s, BALANCE.xp.gardenAction, events);
    gardenTaskProgress(s, 'water', t, events);
  });
}

export function harvest(state: GameState, now: number, plotId: string): Result {
  return act(state, now, (s, t, events) => {
    const p = s.garden.plots[plotId];
    if (!p || !p.ready) return 'not-ready';
    const def = gardenSeed(p.crop);
    if (!def) return 'Unknown crop';
    for (const [f, n] of Object.entries(def.harvest.food)) s.inventory.food[f] = (s.inventory.food[f] ?? 0) + n;
    s.seeds += def.harvest.seeds;
    events.push({ type: 'float', text: `+${def.harvest.seeds} seeds` });
    if (def.clearsPlot) s.garden.plots[plotId] = null;
    else s.garden.plots[plotId] = { ...p, phase: 'regrow', grownMs: 0, needsWater: true, halfwayAsked: true, ready: false };
    addXp(s, BALANCE.xp.gardenAction, events);
    gardenTaskProgress(s, 'harvest', t, events);
  });
}

export function digUp(state: GameState, now: number, plotId: string): Result {
  return act(state, now, (s) => {
    if (!s.garden.plots[plotId]) return 'Nothing here';
    s.garden.plots[plotId] = null;
  });
}

/** 0–1 growth of a plot's current crop. */
export function plotProgress(p: { crop: string; phase: 'grow' | 'regrow'; grownMs: number; ready: boolean }): number {
  if (p.ready) return 1;
  return Math.min(1, p.grownMs / growMs(p.crop, p.phase));
}

// ── Places and mini-games ──────────────────────────────────────────────

export function visitPlace(state: GameState, now: number, placeId: string): Result {
  return act(state, now, (s) => {
    const p = place(placeId);
    if (!p) return 'Unknown place';
    if (p.unlockLevel && s.level < p.unlockLevel) return `Opens at Lv ${p.unlockLevel}`;
    if (!s.places.visited.includes(placeId)) s.places.visited.push(placeId);
  });
}

/** Why a game can't be played right now, or null. */
export function gameLock(s: GameState, gameId: string, now: number): string | null {
  const g = game(gameId);
  if (!g) return 'Unknown game';
  const pl = place(g.place);
  const level = g.locks.level ?? pl?.unlockLevel ?? null;
  if (level && s.level < level) return `Opens at Lv ${level}`;
  if (g.locks.months && !g.locks.months.includes(new Date(now).getMonth() + 1)) return 'Winter only (Dec–Feb)';
  if (g.locks.fromHour != null && localHour(now) < g.locks.fromHour) return `Opens at ${g.locks.fromHour % 12 || 12} pm`;
  if (s.poorly.is) return '{name} has the sniffles';
  if (s.sleep.asleep) return '{name} is asleep';
  return null;
}

export function startGame(state: GameState, now: number, gameId: string): Result {
  return act(state, now, (s, t, events) => {
    const lock = gameLock(s, gameId, t);
    if (lock) return lock;
    const g = game(gameId)!;
    if (s.needs.energy < g.energyCost) return "{name}'s too tired. Let {him} rest first.";
    stopWheel(s, t, events);
    s.needs.energy = clamp(s.needs.energy - g.energyCost);
  });
}

export function starsFor(catches: number): 1 | 2 | 3 {
  const [, two, three] = BALANCE.stub.starsAt;
  if (catches >= three) return 3;
  if (catches >= two) return 2;
  return 1; // no harsh fails: every round earns at least a star
}

export interface GameReward {
  stars: 1 | 2 | 3;
  seeds: number;
  doubled: boolean;
  dewdrops: number;
  xp: number;
  needEffects: Partial<Record<NeedId, number>>;
  careStat: string | null;
  careAmount: number;
  task: { text: string; progress: number; target: number; done: boolean; justDone: boolean } | null;
}

export function gameSeeds(range: [number, number], stars: 1 | 2 | 3): number {
  const [lo, hi] = range;
  return Math.round(lo + ((hi - lo) * (stars - 1)) / 2);
}

/** Extra results from a full mini-game (the stub passes none). */
export interface GameScore {
  /** Stars earned by the game's own rules (else counted from catches with the stub's thresholds). */
  stars?: 1 | 2 | 3;
  /** How far the place's daily task moves (else a third of it), e.g. golden seeds caught. */
  taskSteps?: number;
}

export function finishGame(state: GameState, now: number, gameId: string, catches: number, score: GameScore = {}): Result & { reward?: GameReward } {
  let reward: GameReward | undefined;
  const r = act(state, now, (s, t, events) => {
    const g = game(gameId);
    if (!g) return 'Unknown game';
    const stars = score.stars ?? starsFor(catches);
    const first = !s.games.playedToday.includes(gameId);
    const seeds = gameSeeds(g.seeds, stars) * (first ? BALANCE.stub.firstRoundSeedMultiplier : 1);
    s.seeds += seeds;
    if (first) s.games.playedToday.push(gameId);
    applyNeedEffects(s, g.needEffects);
    const careAmount = Math.round(g.careStat.amount * BALANCE.stub.careShareByStars[stars - 1] * 100) / 100;
    const careActive = s.pip.stage === 'sproutling' && !s.poorly.is;
    addCareStat(s, g.careStat.stat, careAmount, t);
    const xp = stars * BALANCE.xp.perStar;
    addXp(s, xp, events);
    let dew = 0;
    if (gameId === BALANCE.stub.dewdropGame && stars === 3) {
      dew = BALANCE.stub.dewdropsAt3Stars;
      s.dewdrops += dew;
    }
    s.care.playedToday = true;
    // Daily place task: each round moves it a third of the way.
    const pl = place(g.place);
    let task: GameReward['task'] = null;
    if (pl?.dailyTask) {
      const target = pl.dailyTask.target;
      const was = s.places.taskDone[pl.id] ?? false;
      if (!was) {
        const steps = score.taskSteps ?? Math.ceil(target / BALANCE.placeTaskRounds);
        const prog = Math.min(target, (s.places.taskProgress[pl.id] ?? 0) + steps);
        s.places.taskProgress[pl.id] = prog;
        if (prog >= target) {
          s.places.taskDone[pl.id] = true;
          s.seeds += BALANCE.placeTaskSeeds;
          addXp(s, BALANCE.xp.placeTask, events);
          events.push({ type: 'taskDone', text: pl.dailyTask.text, seeds: BALANCE.placeTaskSeeds });
        }
      }
      const progress = s.places.taskProgress[pl.id] ?? 0;
      task = { text: pl.dailyTask.text, progress, target, done: progress >= target, justDone: !was && progress >= target };
    }
    checkCareDay(s, t, events);
    reward = {
      stars,
      seeds,
      doubled: first,
      dewdrops: dew,
      xp: s.poorly.is ? 0 : xp,
      needEffects: g.needEffects,
      careStat: careActive ? g.careStat.stat : null,
      careAmount: careActive ? careAmount : 0,
      task,
    };
  });
  return { ...r, reward };
}

// ── Little bits of UI state ────────────────────────────────────────────

export function dismissMolly(state: GameState, now: number): Result {
  return act(state, now, (s) => {
    s.molly.cardPending = false;
  });
}

export function finishEvolution(state: GameState, now: number): Result {
  return act(state, now, (s) => {
    s.ui.pendingEvolution = null;
  });
}

export function dismissInstallHint(state: GameState, now: number): Result {
  return act(state, now, (s) => {
    s.ui.installHintDismissed = true;
  });
}

export { isFinalStage, checkMolly };
