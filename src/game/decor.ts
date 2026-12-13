// Free placement of decor: what each kind of item is, where it starts, and where a placed thing's
// veggie-bed plots are. Pure: no React, no sprites. Positions and rules come from data/slots.json.
import { item, SLOTS, type Slot } from '../data';
import type { GameState, PlacedThing } from './types';

export type Area = 'home' | 'garden';
export const AREAS: Area[] = ['home', 'garden'];

/** An item's kind (items.json "slot"): wall, floor-small, plant, veggie-bed, … */
export const kindOf = (itemId: string): string | undefined => item(itemId)?.slot;

/** The default spots in an area that stand for a kind. */
function kindSpots(area: Area, kind: string): [string, Slot][] {
  return Object.entries(SLOTS[area]).filter(([, sl]) => sl.types?.includes(kind) && !sl.types.includes('plot'));
}

/** Whether an area takes a kind at all (plants go in both). */
export const areaTakes = (area: Area, kind: string | undefined): boolean => !!kind && kindSpots(area, kind).length > 0;

/** Where an item goes when it's bought: the room unless only the garden takes it. */
export const homeAreaFor = (itemId: string): Area => (areaTakes('home', kindOf(itemId)) ? 'home' : 'garden');

/** Kinds that can be moved and swapped but never put away (bed, wheel, mailbox, tool). */
export function isFixedKind(kind: string | undefined): boolean {
  if (!kind) return false;
  return AREAS.some((a) => kindSpots(a, kind).some(([, sl]) => sl.fixed));
}

/** The spot that says how an item is drawn and where it first appears: the spot whose default it is, else the first spot for its kind. */
export function spotFor(area: Area, itemId: string): Slot | undefined {
  const kind = kindOf(itemId);
  if (!kind) return undefined;
  const spots = kindSpots(area, kind);
  return (spots.find(([, sl]) => sl.default === itemId) ?? spots[0])?.[1];
}

/** A slot-to-item map (the starter kit, old saves) as placed things at their spots. The spot id becomes the uid. */
export function fromSpots(area: Area, map: Record<string, string> | undefined): PlacedThing[] {
  const out: PlacedThing[] = [];
  for (const [spotId, itemId] of Object.entries(map ?? {})) {
    const sl = SLOTS[area][spotId];
    if (!sl || !item(itemId)) continue;
    out.push({ uid: spotId, item: itemId, x: sl.x, y: sl.y });
  }
  return out;
}

/** How many of an item are placed anywhere. */
export function placedCount(s: GameState, itemId: string): number {
  return AREAS.reduce((n, a) => n + s.placed[a].filter((t) => t.item === itemId).length, 0);
}

/** How many of an item are owned but not placed. */
export const spareCount = (s: GameState, itemId: string): number => (s.inventory.items[itemId] ?? 0) - placedCount(s, itemId);

export function findThing(s: GameState, area: Area, uid: string): PlacedThing | undefined {
  return s.placed[area].find((t) => t.uid === uid);
}

/** The first placed thing of a kind in an area (the bed, the wheel, the mailbox). */
export function thingOfKind(s: GameState, area: Area, kind: string): PlacedThing | undefined {
  return s.placed[area].find((t) => kindOf(t.item) === kind);
}

/** Which area an item is placed in, if any. */
export function placedArea(s: GameState, itemId: string): Area | null {
  return AREAS.find((a) => s.placed[a].some((t) => t.item === itemId)) ?? null;
}

// ── Veggie beds ──────────────────────────────────────────────────────────

/** The reference bed in slots.json: its plots, relative to its point, apply to every veggie bed. */
const VEGGIE_REF = Object.values(SLOTS.garden).find((sl) => sl.types?.includes('veggie-bed') && sl.plots);

/** A veggie bed's plots are named "<uid>:<index>". */
export function veggiePlotIds(uid: string): string[] {
  return (VEGGIE_REF?.plots ?? []).map((_, i) => `${uid}:${i}`);
}

/** Where plot i of a veggie bed at (x, y) is. */
export function veggiePlotPos(x: number, y: number, i: number): [number, number] | null {
  const p = VEGGIE_REF?.plots?.[i];
  if (!VEGGIE_REF || !p) return null;
  return [x + p[0] - VEGGIE_REF.x, y + p[1] - VEGGIE_REF.y];
}

/** Splits a veggie plot id into its bed's uid and the plot's index. */
export function splitVeggiePlot(plotId: string): { uid: string; i: number } | null {
  const at = plotId.lastIndexOf(':');
  if (at < 0) return null;
  return { uid: plotId.slice(0, at), i: Number(plotId.slice(at + 1)) };
}
