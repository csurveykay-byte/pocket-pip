// Free placement of decor, the two starter plots, and converting old saves.
import { describe, expect, it } from 'vitest';
import { SLOTS, ZONES } from '../src/data';
import { buy, equipWheel, placeThing, plant, putAway } from '../src/game/actions';
import { nextLayer, placedCount, spareCount, thingOfKind, veggiePlotIds, veggiePlotPos, type Layered } from '../src/game/decor';
import { newGame, SCHEMA_VERSION } from '../src/game/newGame';
import { migrate } from '../src/save';
import { at, hatched } from './helpers';

describe('placing decor', () => {
  it('the starter kit is placed at its default spots', () => {
    const s = newGame(at(9));
    expect(s.placed.home.map((t) => t.item).sort()).toEqual(['basket-bed', 'wheel-w1']);
    expect(s.placed.garden.map((t) => t.item).sort()).toEqual(['mailbox', 'watering-can']);
    const bed = thingOfKind(s, 'home', 'bed')!;
    expect([bed.x, bed.y]).toEqual([SLOTS.home.bed.x, SLOTS.home.bed.y]);
  });

  it('a bought item can be put down anywhere, then moved', () => {
    const t = at(10);
    let s = hatched(t);
    s.seeds = 5000;
    s = buy(s, t, 'item', 'oak-bookshelf').state;
    expect(spareCount(s, 'oak-bookshelf')).toBe(1);
    s = placeThing(s, t, 'home', null, 'oak-bookshelf', 120, 500).state;
    const shelf = s.placed.home.find((p) => p.item === 'oak-bookshelf')!;
    expect([shelf.x, shelf.y]).toEqual([120, 500]);
    expect(spareCount(s, 'oak-bookshelf')).toBe(0);
    // A second one can't be put down: only one is owned.
    expect(placeThing(s, t, 'home', null, 'oak-bookshelf', 200, 500).error).toBe('Already placed');
    s = placeThing(s, t, 'home', shelf.uid, 'oak-bookshelf', 300, 420).state;
    expect(s.placed.home.find((p) => p.uid === shelf.uid)).toMatchObject({ x: 300, y: 420 });
    expect(placedCount(s, 'oak-bookshelf')).toBe(1);
  });

  it('items only go in an area that takes their kind', () => {
    const t = at(10);
    let s = hatched(t);
    s.inventory.items['lily-pond'] = 1;
    expect(placeThing(s, t, 'home', null, 'lily-pond', 200, 500).error).toBeTruthy();
    expect(placeThing(s, t, 'garden', null, 'lily-pond', 200, 500).error).toBeUndefined();
    // Plants go in either.
    s.inventory.items['cactus-trio'] = 1;
    expect(placeThing(s, t, 'garden', null, 'cactus-trio', 60, 600).error).toBeUndefined();
  });

  it('put away returns an item to storage, except the fixed ones', () => {
    const t = at(10);
    let s = hatched(t);
    s.inventory.items['yarn-ball'] = 1;
    s = placeThing(s, t, 'home', null, 'yarn-ball', 170, 620).state;
    const yarn = s.placed.home.find((p) => p.item === 'yarn-ball')!;
    s = putAway(s, t, 'home', yarn.uid).state;
    expect(placedCount(s, 'yarn-ball')).toBe(0);
    expect(s.inventory.items['yarn-ball']).toBe(1);
    const bed = thingOfKind(s, 'home', 'bed')!;
    expect(putAway(s, t, 'home', bed.uid).error).toBeTruthy();
    // …but the bed can be moved.
    expect(placeThing(s, t, 'home', bed.uid, 'basket-bed', 300, 600).error).toBeUndefined();
  });

  it('swapping keeps the spot and checks the kind', () => {
    const t = at(10);
    let s = hatched(t);
    s.inventory.items['wheel-w2'] = 1;
    s.inventory.items['yarn-ball'] = 1;
    const wheel = thingOfKind(s, 'home', 'wheel')!;
    expect(placeThing(s, t, 'home', wheel.uid, 'yarn-ball', wheel.x, wheel.y).error).toBeTruthy();
    s = placeThing(s, t, 'home', wheel.uid, 'wheel-w2', wheel.x, wheel.y).state;
    expect(thingOfKind(s, 'home', 'wheel')!.item).toBe('wheel-w2');
    s = equipWheel(s, t, 'wheel-w1').state;
    expect(thingOfKind(s, 'home', 'wheel')!.item).toBe('wheel-w1');
    expect(s.placed.home.filter((p) => p.item.startsWith('wheel')).length).toBe(1);
  });

  it('a veggie bed brings its plots and keeps them when moved', () => {
    const t = at(10);
    let s = hatched(t);
    s.inventory.items['veggie-bed'] = 1;
    s.inventory.gardenSeeds['garden-seed.sunflower'] = 1;
    s = placeThing(s, t, 'garden', null, 'veggie-bed', 200, 640).state;
    const bed = s.placed.garden.find((p) => p.item === 'veggie-bed')!;
    const ids = veggiePlotIds(bed.uid);
    expect(ids.length).toBe(2);
    for (const id of ids) expect(s.garden.plots[id]).toBeNull();
    s = plant(s, t, ids[0], 'sunflower').state;
    expect(putAway(s, t, 'garden', bed.uid).error).toBe('Harvest or dig up its plots first');
    s = placeThing(s, t, 'garden', bed.uid, 'veggie-bed', 300, 640).state;
    expect(s.garden.plots[ids[0]]?.crop).toBe('sunflower');
    // The plots sit on the bed wherever it goes.
    const [px] = veggiePlotPos(300, 640, 0)!;
    expect(px).toBeGreaterThan(300 - 62);
    expect(px).toBeLessThan(300);
  });
});

describe('the two starter plots', () => {
  const p1 = SLOTS.garden['plot-1'];
  const p2 = SLOTS.garden['plot-2'];

  it('a new garden has exactly two plots', () => {
    expect(Object.keys(newGame(at(9)).garden.plots)).toEqual(['plot-1', 'plot-2']);
    expect(SLOTS.garden['plot-3']).toBeUndefined();
  });

  it('sit side by side on the left, in front of the Pot House, without touching', () => {
    expect(p1.y).toBe(p2.y);
    expect(p2.x).toBeGreaterThan(p1.x);
    expect(p2.x + p2.soil! / 2).toBeLessThan(126); // left of the path
    expect(p1.x - p1.soil! / 2).toBeGreaterThan(10);
    expect(p1.y).toBeGreaterThan(404); // in front of the house's base
    const gap = p2.x - p2.soil! / 2 - (p1.x + p1.soil! / 2);
    expect(gap).toBeGreaterThan(4);
    // Evenly spaced: the gap between them matches the margin to the left edge of the space (x 10) within a few px.
    expect(Math.abs(p1.x - p1.soil! / 2 - 10 - gap)).toBeLessThan(14);
  });
});

describe('zones', () => {
  it('every default spot lies inside its zone', () => {
    for (const area of ['home', 'garden'] as const) {
      for (const [id, sl] of Object.entries(SLOTS[area])) {
        if (!sl.types || sl.types.includes('plot')) continue;
        const zone = Object.values(ZONES[area]).find((z) => z.kinds?.includes(sl.types![0])) ?? Object.values(ZONES[area]).find((z) => !z.kinds)!;
        const [, top, , bottom] = zone.rect;
        expect(sl.y, `${area}/${id}`).toBeGreaterThanOrEqual(top - 160);
        expect(sl.y, `${area}/${id}`).toBeLessThanOrEqual(bottom);
      }
    }
  });
});

describe('old saves', () => {
  function oldSave() {
    const s: any = structuredClone(hatched(at(10)));
    s.schemaVersion = 1;
    s.placed = {
      home: { bed: 'basket-bed', wheel: 'wheel-w1', 'plant-1': 'cactus-trio', rug: 'braided-rug' },
      garden: { mailbox: 'mailbox', tool: 'watering-can', fence: 'picket-fence', 'veggie-bed-1': 'veggie-bed' },
    };
    s.inventory.items = { ...s.inventory.items, 'cactus-trio': 1, 'braided-rug': 1, 'picket-fence': 1, 'veggie-bed': 1 };
    const crop = { crop: 'sunflower', phase: 'grow', grownMs: 0, needsWater: false, halfwayAsked: false, ready: false, plantedAt: 0 };
    s.garden.plots = { 'plot-1': null, 'plot-2': { ...crop }, 'plot-3': { ...crop, crop: 'apple-tree' }, 'veggie-bed-1:0': { ...crop }, 'veggie-bed-1:1': null };
    return s;
  }

  it('slot placements become placed things at the same spots', () => {
    const s = migrate({ schemaVersion: 1, state: oldSave() });
    expect(s.schemaVersion).toBe(SCHEMA_VERSION);
    const cactus = s.placed.home.find((p) => p.item === 'cactus-trio')!;
    expect([cactus.x, cactus.y]).toEqual([SLOTS.home['plant-1'].x, SLOTS.home['plant-1'].y]);
    expect(s.placed.garden.map((p) => p.item).sort()).toEqual(['mailbox', 'picket-fence', 'veggie-bed', 'watering-can']);
    // The veggie bed keeps its uid, so its planted plot still belongs to it.
    expect(s.placed.garden.find((p) => p.item === 'veggie-bed')!.uid).toBe('veggie-bed-1');
    expect(s.garden.plots['veggie-bed-1:0']?.crop).toBe('sunflower');
  });

  it("the old third plot's crop moves to a free plot", () => {
    const s = migrate({ schemaVersion: 1, state: oldSave() });
    expect(s.garden.plots['plot-3']).toBeUndefined();
    expect(s.garden.plots['plot-1']?.crop).toBe('apple-tree');
    expect(s.garden.plots['plot-2']?.crop).toBe('sunflower');
  });

  it('…or back into its seed packet when both plots are in use', () => {
    const old = oldSave();
    old.garden.plots['plot-1'] = { ...old.garden.plots['plot-2'] };
    const s = migrate({ schemaVersion: 1, state: old });
    expect(s.inventory.gardenSeeds['garden-seed.apple-tree']).toBe(1);
  });
});

describe('layering', () => {
  const box = (left: number, top: number, width = 60, height = 60) => ({ left, top, width, height });
  const me = box(100, 100);

  it('bring forward passes exactly the next overlapping thing in front', () => {
    const others: Layered[] = [
      { d: 300, box: box(120, 120) },
      { d: 400, box: box(130, 90) },
      { d: 350, box: box(500, 500) }, // in front, but doesn't overlap: ignored
    ];
    const d = nextLayer(200, me, others, 1)!;
    expect(d).toBeGreaterThan(300);
    expect(d).toBeLessThan(400);
    // Again: past the last one, then nothing left in front.
    const d2 = nextLayer(d, me, others, 1)!;
    expect(d2).toBeGreaterThan(400);
    expect(nextLayer(d2, me, others, 1)).toBeNull();
  });

  it('send back passes the next overlapping thing behind', () => {
    const others: Layered[] = [{ d: 300, box: box(120, 120) }, { d: 100, box: box(90, 90) }];
    const d = nextLayer(500, me, others, -1)!;
    expect(d).toBeLessThan(300);
    expect(d).toBeGreaterThan(100);
    expect(nextLayer(d, me, others, -1)!).toBeLessThan(100);
    expect(nextLayer(500, me, [], -1)).toBeNull();
  });

  it('things level with each other are passed together', () => {
    const others: Layered[] = [{ d: 450, box: box(110, 110) }, { d: 450, box: box(120, 100) }];
    expect(nextLayer(470, me, others, -1)!).toBeLessThan(450);
    expect(nextLayer(400, me, others, 1)!).toBeGreaterThan(450);
  });

  it('a thing level with it can be passed either way', () => {
    const others: Layered[] = [{ d: 200, box: box(110, 110) }];
    expect(nextLayer(200, me, others, 1)!).toBeGreaterThan(200);
    expect(nextLayer(200, me, others, -1)!).toBeLessThan(200);
  });

  it('a chosen layer is saved, kept when moved, and cleared back to automatic', () => {
    const t = at(10);
    let s = hatched(t);
    s.inventory.items['yarn-ball'] = 1;
    s = placeThing(s, t, 'home', null, 'yarn-ball', 170, 620, 612.5).state;
    const yarn = s.placed.home.find((p) => p.item === 'yarn-ball')!;
    expect(yarn.z).toBe(612.5);
    s = placeThing(s, t, 'home', yarn.uid, 'yarn-ball', 200, 600, yarn.z!).state;
    expect(s.placed.home.find((p) => p.uid === yarn.uid)!.z).toBe(612.5);
    s = placeThing(s, t, 'home', yarn.uid, 'yarn-ball', 200, 600, null).state;
    expect('z' in s.placed.home.find((p) => p.uid === yarn.uid)!).toBe(false);
  });
});
