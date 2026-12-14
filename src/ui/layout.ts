// How the 390 × 844 design fills a screen. Pure, so the tests can check it.

/** The design's size. It already leaves room for the status bar (above the top bar) and the home
 *  indicator (below the dock). */
export const DESIGN_W = 390;
export const DESIGN_H = 844;
/** Status-bar room above the top bar that a shorter screen can give back. */
export const TOP_SPARE = 40;
/** Home-indicator room below the dock that a shorter screen can give back (a 12 px margin stays). */
export const BOTTOM_SPARE = 36;
/** The shortest layout a phone gets. Below this the stage shrinks to fit, with bands at the sides. */
export const MIN_LAYOUT_H = 620;

export interface FrameLayout {
  /** Screen px per design px. */
  scale: number;
  /** The layout's height in design px: 844 on a tall phone, less in a browser tab. */
  h: number;
  /** How far (≤ 0) the top interface moves up: the status-bar room it no longer needs. */
  top: number;
  /** How far (≤ 0) the bottom interface moves up, so it stays on a short screen. */
  bottom: number;
}

/**
 * On a phone the stage fills the screen's width and the layout's height follows the screen, from
 * MIN_LAYOUT_H up to the design's 844 (a taller screen centres the design, with the scene's colours
 * above and below). A tablet, a phone on its side and a computer show the whole design, centred.
 * `w` and `h` are the screen's size in CSS px; `safeBottom` is env(safe-area-inset-bottom).
 */
export function frameLayout(w: number, h: number, safeBottom: number, desktop: boolean): FrameLayout {
  if (desktop) return { scale: Math.min((w - 40) / DESIGN_W, (h - 40) / DESIGN_H, 1), h: DESIGN_H, top: 0, bottom: 0 };
  let scale = w / DESIGN_W;
  let lh = h / scale;
  if (lh < MIN_LAYOUT_H) {
    if (w >= 600) {
      scale = Math.min(w / DESIGN_W, h / DESIGN_H);
      lh = DESIGN_H;
    } else {
      scale = h / MIN_LAYOUT_H;
      lh = MIN_LAYOUT_H;
    }
  }
  lh = Math.min(lh, DESIGN_H);
  const short = DESIGN_H - lh;
  const topTrim = Math.min(TOP_SPARE, short);
  const bottomTrim = Math.max(0, Math.min(BOTTOM_SPARE - safeBottom / scale, short - topTrim));
  return { scale, h: lh, top: topTrim ? -topTrim : 0, bottom: lh - DESIGN_H + bottomTrim };
}
