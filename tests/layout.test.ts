// How the design fills phone, tablet and computer screens.
import { describe, expect, it } from 'vitest';
import { DESIGN_H, frameLayout, MIN_LAYOUT_H } from '../src/ui/layout';

describe('filling the screen', () => {
  it('a 390 × 844 phone shows the design exactly', () => {
    expect(frameLayout(390, 844, 0, false)).toEqual({ scale: 1, h: 844, top: 0, bottom: 0 });
  });

  it('a phone browser tab fills the width, and the bars give back their spare room', () => {
    // An iPhone with the browser's address bar and toolbar showing.
    const l = frameLayout(390, 676, 0, false);
    expect(l.scale).toBe(1);
    expect(l.h).toBe(676);
    expect(l.top).toBe(-40);
    // The dock moves up by the whole shortfall less the home-indicator room it no longer needs.
    expect(l.bottom).toBe(676 - DESIGN_H + 36);
  });

  it('a wider phone scales up to its width', () => {
    const l = frameLayout(430, 740, 0, false);
    expect(l.scale).toBeCloseTo(430 / 390);
    expect(l.h).toBeCloseTo((740 * 390) / 430);
  });

  it('keeps clear of the home indicator when installed', () => {
    const l = frameLayout(390, 797, 34, false);
    // The dock ends 48 px above the design's bottom; it keeps at least the 34 px inset.
    expect(l.h - (796 + l.bottom)).toBeGreaterThanOrEqual(34);
  });

  it('a taller phone keeps the design height (centred, with the scene colours around it)', () => {
    const l = frameLayout(412, 915, 0, false);
    expect(l.h).toBe(DESIGN_H);
    expect([l.top, l.bottom]).toEqual([0, 0]);
  });

  it('a very short phone window stops at the minimum layout and shrinks to fit', () => {
    const l = frameLayout(375, 548, 0, false);
    expect(l.h).toBe(MIN_LAYOUT_H);
    expect(l.scale).toBeCloseTo(548 / MIN_LAYOUT_H);
    expect(375 / l.scale).toBeGreaterThan(390); // bands at the sides
  });

  it('a tablet and a computer show the whole design', () => {
    expect(frameLayout(820, 1180, 0, false).h).toBe(DESIGN_H);
    const desk = frameLayout(1280, 800, 0, true);
    expect(desk.h).toBe(DESIGN_H);
    expect(desk.scale).toBeLessThanOrEqual(1);
  });
});
