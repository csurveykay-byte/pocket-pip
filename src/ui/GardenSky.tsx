// The garden's live sky: the sun and moon rise from behind the hills and set again on the game
// clock, the sky colour moves through dawn, day, dusk and night, stars come out, and at night the
// land is tinted and the Pot House's window and lantern glow. Also the sign by the door, which
// shows the player's chosen name.
import { useEffect, useState } from 'react';
import { BALANCE } from '../balance';
import { clock } from '../game/clock';
import { localHour } from '../game/time';
import { sprite } from '../sprites';
import { useStageBg } from './kit';

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const css = ([r, g, b]: RGB) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

const SUNRISE = BALANCE.nightEndHour; // 7 am: the sun clears the hills a little later
const SUNSET = BALANCE.nightStartHour; // 9 pm

/** Sky keys: hour, sky top, sky at the horizon, land tint (colour, strength), how much the stars and lights show. */
type Key = { h: number; top: string; low: string; tint: string; a: number; night: number };
const N = { top: '#273159', low: '#45528A', tint: '#161C48', a: 0.42, night: 1 };
const KEYS: Key[] = [
  { h: 0, ...N },
  { h: SUNRISE - 1, ...N },
  { h: SUNRISE - 0.25, top: '#5D6C9E', low: '#E8A98C', tint: '#3C325A', a: 0.26, night: 0.5 },
  { h: SUNRISE + 0.75, top: '#A9C9DE', low: '#F6D2B0', tint: '#FFAA6E', a: 0.08, night: 0 },
  { h: SUNRISE + 2, top: '#BEDDEA', low: '#CFE8EE', tint: '#FFFFFF', a: 0, night: 0 },
  { h: SUNSET - 1.5, top: '#BEDDEA', low: '#CFE8EE', tint: '#FFFFFF', a: 0, night: 0 },
  { h: SUNSET - 0.75, top: '#A7B9D6', low: '#F5C79A', tint: '#FF965A', a: 0.1, night: 0 },
  { h: SUNSET, top: '#6C6FA3', low: '#E79A86', tint: '#5A3C6E', a: 0.24, night: 0.45 },
  { h: SUNSET + 0.75, ...N },
  { h: 24, ...N },
];

export interface SkyLook {
  top: string;
  low: string;
  tint: string;
  /** 0 by day, 1 at night: stars, window and lantern light. */
  night: number;
  sun: { x: number; y: number } | null;
  moon: { x: number; y: number } | null;
}

/** The arc the sun and moon follow: up from behind the hills right of the Pot House, over and down on the right. */
const ARC = { cx: 310, cy: 318, rx: 92, ry: 132 };
function onArc(f: number) {
  const th = Math.PI * (1 - f);
  return { x: ARC.cx + ARC.rx * Math.cos(th), y: ARC.cy - ARC.ry * Math.sin(th) };
}

export function skyAt(t: number): SkyLook {
  const h = localHour(t);
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const k = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h);
  const tintAlpha = a.a + (b.a - a.a) * k;
  const tint = mix(hex(a.tint), hex(b.tint), k);
  const day = SUNSET - SUNRISE;
  const sun = h >= SUNRISE && h <= SUNSET ? onArc((h - SUNRISE) / day) : null;
  const sinceSet = (h - SUNSET + 24) % 24;
  const moon = sinceSet <= 24 - day ? onArc(sinceSet / (24 - day)) : null;
  return {
    top: css(mix(hex(a.top), hex(b.top), k)),
    low: css(mix(hex(a.low), hex(b.low), k)),
    tint: `rgba(${Math.round(tint[0])},${Math.round(tint[1])},${Math.round(tint[2])},${tintAlpha.toFixed(3)})`,
    night: a.night + (b.night - a.night) * k,
    sun,
    moon,
  };
}

/** The sky, re-read from the game clock every few seconds (and whenever the dev panel moves it). */
export function useSky(): SkyLook {
  const [t, setT] = useState(() => clock.now());
  useEffect(() => {
    const id = window.setInterval(() => setT(clock.now()), 5000);
    return () => window.clearInterval(id);
  }, []);
  // A dev-panel jump changes clock.now() straight away; pick that up on any re-render too.
  const now = clock.now();
  return skyAt(Math.abs(now - t) > 60_000 ? now : t);
}

const STARS: [number, number, number][] = [
  [28, 40, 7], [86, 22, 5], [150, 52, 8], [236, 30, 6], [300, 70, 5], [360, 26, 7], [52, 110, 5],
  [124, 132, 6], [214, 96, 7], [270, 140, 5], [356, 118, 6], [18, 170, 6], [248, 210, 5], [380, 190, 5],
];

/** Behind the scene: sky colour, stars, sun and moon. */
export function Sky({ sky }: { sky: SkyLook }) {
  const sun = sprite('sky.sun');
  const moon = sprite('sky.moon');
  const body = (def: typeof sun, p: { x: number; y: number }) => (
    <img className="sprite" src={def.url} alt="" draggable={false} style={{ left: p.x + def.viewBox[0], top: p.y + def.viewBox[1], width: def.viewBox[2], height: def.viewBox[3] }} />
  );
  return (
    <div className="sky" aria-hidden style={{ background: `linear-gradient(${sky.top} 0, ${sky.low} 300px)` }}>
      {sky.night > 0.05 &&
        STARS.map(([x, y, s], i) => (
          <img key={i} className="star" src={sprite('sky.star').url} alt="" style={{ left: x - s, top: y - s, width: s * 2, height: s * 2, opacity: sky.night, animationDelay: `${(i * 0.37) % 3.2}s` }} />
        ))}
      {sky.sun && body(sun, sky.sun)}
      {sky.moon && body(moon, sky.moon)}
    </div>
  );
}

// Where the Pot House's lights are, in scene coordinates (the house is drawn at translate(4 146) scale(.92)).
const POT = (x: number, y: number) => ({ x: 4 + x * 0.92, y: 146 + y * 0.92 });
const WINDOW = POT(70, 172);
const LANTERN = POT(188, 210);

/** Above the scene and its decor: the evening tint on the land (not the sky), and the house lights. */
export function NightLight({ sky, sceneUrl }: { sky: SkyLook; sceneUrl: string }) {
  if (sky.tint.endsWith(',0.000)') && sky.night < 0.02) return null;
  const mask = `url("${sceneUrl}")`;
  return (
    <>
      <div className="night-tint" aria-hidden style={{ background: sky.tint, WebkitMaskImage: mask, maskImage: mask, zIndex: 0 }} />
      {sky.night > 0.02 && (
        <>
          <div className="house-glow" style={{ left: WINDOW.x - 30, top: WINDOW.y - 30, width: 60, height: 60, opacity: sky.night * 0.8, zIndex: 0 }} />
          <div className="house-glow" style={{ left: LANTERN.x - 26, top: LANTERN.y - 26, width: 52, height: 52, opacity: sky.night, zIndex: 0 }} />
        </>
      )}
    </>
  );
}

/** Garden letterbox: the sky above, the (tinted) grass below. */
export function useGardenBg(sky: SkyLook) {
  const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(sky.tint);
  const grass = hex('#B7CF8C');
  const low = m ? mix(grass, [Number(m[1]), Number(m[2]), Number(m[3])], Number(m[4])) : grass;
  useStageBg(sky.top, css(low));
}

// ── The name sign by the door ────────────────────────────────────────────

const SIGN = { cx: POT(97, 222).x, cy: POT(97, 222).y, h: 16 * 0.92, minW: 26 * 0.92, maxRight: 109, minLeft: 44, font: 10 * 0.92, padX: 4 };

let measureCtx: CanvasRenderingContext2D | null = null;
function textWidth(text: string, px: number): number {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return text.length * px * 0.62;
  measureCtx.font = `600 ${px}px Fredoka, sans-serif`;
  return measureCtx.measureText(text).width + text.length * px * 0.02;
}

/** The sign on the Pot House, with the player's chosen name. Long names get a wider sign, then smaller letters. */
export function NamePlate({ name }: { name: string }) {
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let live = true;
    void document.fonts?.load(`600 ${SIGN.font}px Fredoka`).then(() => live && setFontsReady(true));
    return () => {
      live = false;
    };
  }, []);
  const label = name.toUpperCase();
  const maxW = SIGN.maxRight - SIGN.minLeft;
  let font = SIGN.font;
  let tw = textWidth(label, font);
  if (tw + SIGN.padX * 2 > maxW) {
    font = Math.max(5.5, (font * (maxW - SIGN.padX * 2)) / tw);
    tw = textWidth(label, font);
  }
  const w = Math.min(maxW, Math.max(SIGN.minW, tw + SIGN.padX * 2));
  const left = Math.min(SIGN.cx - w / 2, SIGN.maxRight - w);
  return (
    <div className="nameplate" data-fonts={fontsReady ? 'ready' : 'loading'} aria-label={`${name}'s Pot House`} style={{ left, top: SIGN.cy - SIGN.h / 2, width: w, height: SIGN.h, fontSize: font, lineHeight: 1 }}>
      {label}
    </div>
  );
}
