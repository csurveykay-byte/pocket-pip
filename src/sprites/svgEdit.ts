// Small, cached rewrites of a sprite's SVG at runtime, for stand-ins only:
//  - closed eyes, so a sleeping Pip doesn't stare while the sleep pose is still a placeholder;
//  - coat colours, so art drawn once in the wild grey coat shows the player's coat.
// Each result is a blob URL, made once per (sprite, edit) and kept for the session.
// When real art lands in the pack, these edits simply stop being used.
import { useEffect, useState } from 'react';
import coatMaps from '../../handover/sprites/coat-colour-maps.json';

const done = new Map<string, string>();
const pending = new Map<string, Promise<string>>();

function edited(url: string, key: string, edit: (svg: string) => string): Promise<string> {
  const k = `${key}|${url}`;
  const ready = done.get(k);
  if (ready) return Promise.resolve(ready);
  let p = pending.get(k);
  if (!p) {
    p = fetch(url)
      .then((r) => r.text())
      .then((svg) => {
        const out = URL.createObjectURL(new Blob([edit(svg)], { type: 'image/svg+xml' }));
        done.set(k, out);
        return out;
      })
      .catch(() => url);
    pending.set(k, p);
  }
  return p;
}

/** The edited URL once it's ready (the original until then). Pass `on = false` to skip the work. */
function useEdited(url: string, key: string, edit: (svg: string) => string, on = true): string {
  const k = `${key}|${url}`;
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!on || done.has(k)) return;
    let live = true;
    void edited(url, key, edit).then(() => live && setTick((n) => n + 1));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, on]);
  return (on && done.get(k)) || url;
}

const f = (n: number) => Math.round(n * 100) / 100;

/**
 * Open eyes → closed, sleepy arcs (‿). An open eye in the pack is an ellipse in ink (or ruby)
 * followed by its white catch-lights. Happy ^ ^ eyes (Blossom Pip) flip into the same arcs.
 */
export function closeEyes(svg: string): string {
  const open = /<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)" fill="#[0-9A-Fa-f]{6}" stroke="#5A3B2B" stroke-width="[\d.]+"\/>(?:<circle [^>]*fill="#fff"[^>]*\/>)+/g;
  let out = svg.replace(open, (_m, cxs: string, cys: string, rxs: string, rys: string) => {
    const [cx, cy, rx, ry] = [cxs, cys, rxs, rys].map(Number);
    const x0 = cx - rx * 1.15;
    const x1 = cx + rx * 1.15;
    const y = cy + ry * 0.1;
    return `<path d="M${f(x0)},${f(y)} Q${f(cx)},${f(cy + ry * 0.85)} ${f(x1)},${f(y)}" fill="none" stroke="#5A3B2B" stroke-width="${f(rx * 0.52)}" stroke-linecap="round"/>`;
  });
  const happy = /<path d="M([\d.]+),([\d.]+) Q([\d.]+),([\d.]+) ([\d.]+),([\d.]+)" fill="none" stroke="#5A3B2B" stroke-width="(3\.[46])" stroke-linecap="round"\/>/g;
  out = out.replace(happy, (m, x0, y0, qx, qy, x1, y1, w) => {
    const [ya, q] = [Number(y0), Number(qy)];
    if (q >= ya) return m; // already a closed (‿) eye
    return `<path d="M${x0},${y0} Q${qx},${f(ya + (ya - q) * 0.6)} ${x1},${y1}" fill="none" stroke="#5A3B2B" stroke-width="${w}" stroke-linecap="round"/>`;
  });
  return out;
}

/** Pip's standing sprite with closed eyes. */
export function useClosedEyes(url: string, on = true): string {
  return useEdited(url, 'closed-eyes', closeEyes, on);
}

const MAPS = coatMaps as Record<string, Record<string, string>>;

/** Swap wild-grey colours for a coat's, using the pack's coat colour maps. */
export function recolour(svg: string, coat: string): string {
  const map = MAPS[coat];
  if (!map) return svg;
  const lower = new Map<string, string>();
  for (const [from, to] of Object.entries(map)) lower.set(expand(from), to);
  return svg.replace(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g, (hex) => lower.get(expand(hex)) ?? hex);
}

function expand(hex: string): string {
  const h = hex.toLowerCase();
  return h.length === 4 ? `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}` : h;
}

/** A wild-grey sprite drawn in the player's coat (unchanged for wild grey or an unknown coat). */
export function useCoat(url: string, coat: string): string {
  return useEdited(url, `coat:${coat}`, (svg) => recolour(svg, coat), coat !== 'wild-grey' && coat in MAPS);
}

/** Start coat recolours early, so a game's first frames already show the right coat. */
export function preloadCoat(urls: string[], coat: string): void {
  if (coat === 'wild-grey' || !(coat in MAPS)) return;
  for (const u of urls) void edited(u, `coat:${coat}`, (svg) => recolour(svg, coat));
}

/** The coat version of a URL if it has been made already, else the original. */
export function coatUrlNow(url: string, coat: string): string {
  return done.get(`coat:${coat}|${url}`) ?? url;
}
