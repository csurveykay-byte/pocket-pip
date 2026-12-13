// Layout checks for slots.json: Decorate mode's buttons and the garden's planting plots.
import { describe, expect, it } from 'vitest';
import { SLOTS, type Slot } from '../src/data';

const MARKER_R = 23; // the empty-slot button is 46 px across
const decorSlots = (area: 'home' | 'garden') =>
  Object.entries(SLOTS[area]).filter(([id, s]) => s.types && !s.types.includes('plot') && id !== 'pip') as [string, Slot][];

/** Pip's body inside his 200 × 210 sprite box, roughly (the sprout and the box's margins left out). */
function pipBody(p: Slot) {
  const w = 200 * p.scale;
  const h = 210 * p.scale;
  return { l: p.x + w * 0.15, r: p.x + w * 0.85, t: p.y + h * 0.2, b: p.y + h };
}

describe.each(['home', 'garden'] as const)('Decorate markers: %s', (area) => {
  const slots = decorSlots(area);

  it('every decor slot has a marker on screen, clear of the Done bar', () => {
    for (const [id, s] of slots) {
      expect(s.marker, id).toBeDefined();
      const [x, y] = s.marker!;
      expect(x - MARKER_R, id).toBeGreaterThanOrEqual(0);
      expect(x + MARKER_R, id).toBeLessThanOrEqual(390);
      expect(y - MARKER_R, id).toBeGreaterThanOrEqual(0);
      expect(y + MARKER_R, id).toBeLessThanOrEqual(716); // the Decorating bar starts at 724
    }
  });

  it('markers never overlap each other', () => {
    for (let i = 0; i < slots.length; i++)
      for (let j = i + 1; j < slots.length; j++) {
        const [a, sa] = slots[i];
        const [b, sb] = slots[j];
        const d = Math.hypot(sa.marker![0] - sb.marker![0], sa.marker![1] - sb.marker![1]);
        expect(d, `${a} / ${b}`).toBeGreaterThanOrEqual(2 * MARKER_R + 2);
      }
  });

  it('markers stay off Pip', () => {
    const body = pipBody(SLOTS[area].pip);
    for (const [id, s] of slots) {
      const [x, y] = s.marker!;
      const nx = Math.min(body.r, Math.max(body.l, x));
      const ny = Math.min(body.b, Math.max(body.t, y));
      expect(Math.hypot(x - nx, y - ny), id).toBeGreaterThan(MARKER_R);
    }
  });
});

describe('Garden plots', () => {
  const plots = Object.entries(SLOTS.garden).filter(([, s]) => s.types?.includes('plot'));

  it('the starter plots have soil patches that do not overlap', () => {
    for (const [id, s] of plots) expect(s.soil, id).toBeGreaterThan(0);
    for (let i = 0; i < plots.length; i++)
      for (let j = i + 1; j < plots.length; j++) {
        const [a, sa] = plots[i];
        const [b, sb] = plots[j];
        if (Math.abs(sa.y - sb.y) > 20) continue;
        expect(Math.abs(sa.x - sb.x), `${a} / ${b}`).toBeGreaterThanOrEqual((sa.soil! + sb.soil!) / 2 - 1);
      }
  });

  it('veggie-bed plots sit on their bed', () => {
    for (const id of ['veggie-bed-1', 'veggie-bed-2']) {
      const bed = SLOTS.garden[id];
      for (const [x, y] of bed.plots!) {
        expect(Math.abs(x - bed.x), id).toBeLessThan(bed.width! / 2);
        expect(y, id).toBeLessThan(bed.y);
        expect(y, id).toBeGreaterThan(bed.y - 60 * bed.scale);
      }
    }
  });
});
