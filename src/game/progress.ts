// XP and levels, care stats, care days and evolution.
import { BALANCE } from '../balance';
import { FINAL_FORMS, GAMES, ITEMS, PLACES, type CareStatId } from '../data';
import { boostFor } from './boosts';
import { dayKey } from './time';
import type { GameEvent, GameState, StageId } from './types';

export function xpToNext(level: number): number {
  return BALANCE.xpToNext(level);
}

/** Things that unlock at exactly this level, by name. */
export function unlocksAt(level: number): string[] {
  const names: string[] = [];
  for (const it of ITEMS) if (it.unlockLevel === level && it.forSale) names.push(it.name);
  for (const p of PLACES) if (p.unlockLevel === level) names.push(p.name);
  for (const g of GAMES) if (g.locks.level === level && !PLACES.some((p) => p.unlockLevel === level && p.id === g.place)) names.push(g.name);
  return names;
}

/** Add XP (none while poorly) and level up as often as needed. */
export function addXp(s: GameState, amount: number, events: GameEvent[]): void {
  if (amount <= 0 || s.poorly.is) return;
  s.xp += amount;
  while (s.level < BALANCE.maxLevel && s.xp >= xpToNext(s.level)) {
    s.xp -= xpToNext(s.level);
    s.level += 1;
    events.push({ type: 'levelUp', level: s.level, unlocks: unlocksAt(s.level) });
  }
}

/** Care stats count only while Pip is a Sproutling, and not while poorly. */
export function careStatsActive(s: GameState): boolean {
  return s.pip.stage === 'sproutling' && !s.poorly.is;
}

/** Raise a care stat, enlarged by placed boosts. */
export function addCareStat(s: GameState, stat: CareStatId, amount: number, t: number): void {
  if (amount <= 0 || !careStatsActive(s)) return;
  const boosted = amount * (1 + boostFor(s, stat, t));
  s.care.stats[stat] = Math.round((s.care.stats[stat] + boosted) * 100) / 100;
  s.care.lastRaised = stat;
}

/** The final form the care stats point at now. A tie goes to the stat raised most recently. */
export function leadingStat(s: GameState): CareStatId {
  const st = s.care.stats;
  const max = Math.max(st.affection, st.appetite, st.rest);
  const top = (Object.keys(st) as CareStatId[]).filter((k) => st[k] === max);
  if (top.length > 1 && s.care.lastRaised && top.includes(s.care.lastRaised)) return s.care.lastRaised;
  return top[0];
}

export function finalFormFor(s: GameState): StageId {
  return FINAL_FORMS[leadingStat(s)];
}

/** Each stat's share of the total, in whole percent adding up to 100. */
export function careShares(s: GameState): Record<CareStatId, number> {
  const st = s.care.stats;
  const keys: CareStatId[] = ['affection', 'appetite', 'rest'];
  const total = keys.reduce((a, k) => a + st[k], 0);
  if (total <= 0) return { affection: 0, appetite: 0, rest: 0 };
  const raw = keys.map((k) => (st[k] / total) * 100);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - floors[i], i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) if (left-- > 0) floors[i] += 1;
  return { affection: floors[0], appetite: floors[1], rest: floors[2] };
}

export function isFinalStage(stage: StageId): boolean {
  return stage === 'blossom' || stage === 'berry' || stage === 'forest';
}

/** Complete today's care day if Pip has been fed and played with and isn't poorly. */
export function checkCareDay(s: GameState, t: number, events: GameEvent[]): void {
  const today = dayKey(t);
  if (s.pip.stage === 'seed') return;
  if (s.care.lastCareDayKey === today) return;
  if (!s.care.fedToday || !s.care.playedToday || s.poorly.is) return;
  completeCareDay(s, t, events);
}

/** Count a care day and move Pip along the growth path. Used by the dev panel too. */
export function completeCareDay(s: GameState, t: number, events: GameEvent[]): void {
  s.care.lastCareDayKey = dayKey(t);
  s.care.careDays += 1;
  events.push({ type: 'careDay', day: s.care.careDays });
  addXp(s, BALANCE.xp.careDay, events);
  if (s.pip.stage === 'pipling' && s.care.careDays >= BALANCE.sproutlingAfterCareDay) {
    s.pip.stage = 'sproutling';
    events.push({ type: 'stage', stage: 'sproutling' });
  }
  if (s.pip.stage === 'sproutling' && s.care.careDays >= BALANCE.evolveAtCareDay) {
    evolve(s, finalFormFor(s), t, events);
  }
}

export function evolve(s: GameState, form: StageId, t: number, events: GameEvent[]): void {
  s.pip.stage = form;
  s.care.evolvedAt = t;
  s.ui.pendingEvolution = form;
  events.push({ type: 'evolve', stage: form });
}

/** Care days left until evolution (0 once evolved). */
export function careDaysLeft(s: GameState): number {
  if (isFinalStage(s.pip.stage)) return 0;
  return Math.max(0, BALANCE.evolveAtCareDay - s.care.careDays);
}
