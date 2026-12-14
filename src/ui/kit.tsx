// Shared UI pieces: sprites, Pip, the phone frame, sheets, toasts and navigation.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Slot } from '../data';
import { pipSprite, sprite, type SpriteDef } from '../sprites';
import { useClosedEyes } from '../sprites/svgEdit';
import type { GameState } from '../game/types';
import { t } from '../store';
import { DESIGN_H, DESIGN_W, frameLayout, type FrameLayout } from './layout';

// ── Navigation ───────────────────────────────────────────────────────────

export type Route =
  /** `place`: arrive in Decorate with this item in hand (the shop's "Place it"). */
  | { name: 'home'; place?: string }
  | { name: 'garden'; place?: string }
  | { name: 'map' }
  | { name: 'place'; id: string }
  | { name: 'game'; id: string }
  | { name: 'shop'; tab?: ShopTab; section?: string }
  | { name: 'journal'; tab?: 'profile' | 'growth' | 'memories' }
  | { name: 'bath' };

export type ShopTab = 'furniture' | 'decor' | 'plants' | 'food' | 'outfits';

interface Nav {
  route: Route;
  go: (r: Route) => void;
  back: () => void;
}
export const NavCtx = createContext<Nav>({ route: { name: 'home' }, go: () => {}, back: () => {} });
export const useNav = () => useContext(NavCtx);

// ── Toasts ───────────────────────────────────────────────────────────────

type ToastItem = { id: number; text: string; kind?: string };
let toastId = 0;
const toastListeners = new Set<(t: ToastItem) => void>();

export function toast(text: string, kind?: string) {
  const item = { id: ++toastId, text: t(text), kind };
  for (const l of toastListeners) l(item);
}
export const comingSoon = (what?: string) => toast(what ? `${what}: coming soon` : 'Coming soon');

export function Toasts() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const l = (it: ToastItem) => {
      setItems((xs) => [...xs.slice(-2), it]);
      window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== it.id)), it.kind === 'levelup' ? 4200 : 2600);
    };
    toastListeners.add(l);
    return () => void toastListeners.delete(l);
  }, []);
  return (
    <div className="toasts">
      {items.map((it) => (
        <div key={it.id} className={`toast ${it.kind ?? ''}`}>
          {it.text}
        </div>
      ))}
    </div>
  );
}

// ── Phone frame ──────────────────────────────────────────────────────────

const FrameCtx = createContext<FrameLayout & { setBg: (top: string, bottom: string) => void }>({ setBg: () => {}, scale: 1, h: DESIGN_H, top: 0, bottom: 0 });
export const useFrame = () => useContext(FrameCtx);

/**
 * Where each part of a screen goes on this screen. Screens are drawn in the 390 × 844 design's
 * coordinates; on a shorter screen each part moves up by its shift (design px, ≤ 0):
 * - `top`: the top bar and anything hung from it;
 * - `bottom`: the dock, needs bar and anything that sits on them;
 * - `mid`: things halfway between, such as the Garden's side tabs;
 * - `low`: things that sit right on the bottom edge (the Map's Next stop bar, a place's games
 *   panel), which need all the room the design gives them below;
 * - `scene`: the scene and everything drawn in it. `k` says which end of the scene matters more:
 *   0 keeps it level with the top bar (its bottom goes under the dock), 1 keeps it level with the
 *   dock (its top goes under the top bar).
 * `fit(y)` is the shift for a block that ends at design y: it rides with the top bar while it fits
 * and rises only as far as it must to stay on screen.
 */
export function useLayout(k = 1) {
  const f = useFrame();
  return {
    h: f.h,
    top: f.top,
    bottom: f.bottom,
    mid: (f.top + f.bottom) / 2,
    low: f.h - DESIGN_H,
    scene: f.top + k * (f.bottom - f.top),
    fit: (y: number, margin = 12) => Math.min(f.top, f.h - margin - y),
  };
}

/** A copy of the 390 × 844 design frame, moved up by `dy`. Its children keep their design positions. */
export function Band({ dy, children }: { dy: number; children: ReactNode }) {
  return (
    <div className="band" style={{ top: dy }}>
      {children}
    </div>
  );
}

export function PhoneFrame({ children }: { children: ReactNode }) {
  const safeRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: DESIGN_W, h: DESIGN_H, safeBottom: 0 });
  const [bg, setBgState] = useState({ top: '#FBF3E4', bottom: '#FBF3E4' });
  useLayoutEffect(() => {
    const el = safeRef.current!;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight, safeBottom: probeRef.current?.offsetHeight ?? 0 });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const desktop = box.w >= 700 && window.matchMedia('(pointer: fine)').matches;
  const lay = frameLayout(box.w, box.h, box.safeBottom, desktop);
  const { scale } = lay;
  const left = (box.w - DESIGN_W * scale) / 2;
  const top = (box.h - lay.h * scale) / 2;
  // Spare width on each side, in design px (none when the stage fills the width). Edge-hugging UI
  // (the side tabs, sheets) reaches out by this much so it meets the real screen edge.
  const edge = desktop ? 0 : Math.max(0, left / scale);
  // setBg keeps one identity and skips no-op updates; a new function each render made
  // useSceneBg's effect re-run and re-render this frame in an endless loop.
  const setBg = useCallback((t: string, b: string) => setBgState((cur) => (cur.top === t && cur.bottom === b ? cur : { top: t, bottom: b })), []);
  const ctx = useMemo(() => ({ setBg, scale, h: lay.h, top: lay.top, bottom: lay.bottom }), [setBg, scale, lay.h, lay.top, lay.bottom]);
  const vars = { ['--edge' as string]: `${edge}px`, ['--top-dy' as string]: `${lay.top}px`, ['--bottom-dy' as string]: `${lay.bottom}px` };
  return (
    <div className={`viewport ${desktop ? 'desktop' : ''}`} style={{ background: `linear-gradient(${bg.top} 50%, ${bg.bottom} 50%)` }}>
      <div className="safe" ref={safeRef}>
        <div ref={probeRef} className="safe-probe" aria-hidden />
        {/* The stage spans the full screen width; the 390-wide design sits in its middle. */}
        <div className="stage" style={{ width: DESIGN_W + 2 * edge, height: lay.h, transform: `translate(${left - edge * scale}px, ${top}px) scale(${scale})`, ...vars }}>
          <div className="design" id="stage" style={{ height: lay.h }}>
            <FrameCtx.Provider value={ctx}>{children}</FrameCtx.Provider>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Convert a pointer position to stage (design) coordinates. */
export function toStage(clientX: number, clientY: number): { x: number; y: number } {
  const el = document.getElementById('stage');
  if (!el) return { x: clientX, y: clientY };
  const r = el.getBoundingClientRect();
  const k = r.width / 390;
  return { x: (clientX - r.left) / k, y: (clientY - r.top) / k };
}

/** Set the letterbox colours directly, for scenes whose edges change (the garden's sky). */
export function useStageBg(top: string, bottom: string) {
  const { setBg } = useFrame();
  useEffect(() => setBg(top, bottom), [top, bottom, setBg]);
}

const colorCache = new Map<string, { top: string; bottom: string }>();

/** Sample a scene's top and bottom colours, so the letterbox matches the art. */
export function useSceneBg(spriteId: string | null, fallback = '#FBF3E4') {
  const { setBg } = useFrame();
  useEffect(() => {
    if (!spriteId) {
      setBg(fallback, fallback);
      return;
    }
    const cached = colorCache.get(spriteId);
    if (cached) {
      setBg(cached.top, cached.bottom);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 39;
        c.height = 84;
        const g = c.getContext('2d')!;
        g.drawImage(img, 0, 0, 39, 84);
        const px = (y: number) => {
          const d = g.getImageData(19, y, 1, 1).data;
          return `rgb(${d[0]},${d[1]},${d[2]})`;
        };
        const res = { top: px(0), bottom: px(83) };
        colorCache.set(spriteId, res);
        setBg(res.top, res.bottom);
      } catch {
        setBg(fallback, fallback);
      }
    };
    img.src = sprite(spriteId).url;
  }, [spriteId, fallback, setBg]);
}

// ── Sprites ──────────────────────────────────────────────────────────────

/** Place a sprite in scene coordinates using a slot's anchor rule. */
export function placeRect(def: SpriteDef, anchor: Slot['anchor'], x: number, y: number, scale: number) {
  const [vx, vy, vw, vh] = def.viewBox;
  const w = vw * scale;
  const h = vh * scale;
  if (anchor === 'bottom') return { left: x - w / 2, top: y - h, width: w, height: h };
  if (anchor === 'center') return { left: x - w / 2, top: y - h / 2, width: w, height: h };
  return { left: x + vx * scale, top: y + vy * scale, width: w, height: h };
}

export function Sprite({
  id,
  def,
  anchor = 'bottom',
  x,
  y,
  scale = 1,
  style,
  className,
}: {
  id?: string;
  def?: SpriteDef;
  anchor?: Slot['anchor'];
  x: number;
  y: number;
  scale?: number;
  style?: CSSProperties;
  className?: string;
}) {
  const d = def ?? sprite(id!);
  const r = placeRect(d, anchor, x, y, scale);
  return <img className={`sprite ${className ?? ''}`} src={d.url} alt="" draggable={false} style={{ ...r, ...style }} />;
}

/** A sprite fitted inside a w × h box, keeping its aspect ratio. */
export function SpriteFit({ id, def, w, h, style, className }: { id?: string; def?: SpriteDef; w: number; h: number; style?: CSSProperties; className?: string }) {
  const d = def ?? sprite(id!);
  return (
    <img
      className={`icon-img ${className ?? ''}`}
      src={d.url}
      alt=""
      draggable={false}
      style={{ width: w, height: h, objectFit: 'contain', ...style }}
    />
  );
}

export function Icon({ id, size = 22, style }: { id: string; size?: number; style?: CSSProperties }) {
  return <SpriteFit id={id.startsWith('icon.') ? id : `icon.${id}`} w={size} h={size} style={style} />;
}

// ── Pip ──────────────────────────────────────────────────────────────────

export type PipPose = 'stand' | 'sleep' | 'eat' | 'poorly' | 'crack';

export function lookOf(s: GameState) {
  return { stage: s.pip.stage, coat: s.pip.coat, scarf: s.pip.scarf };
}

/**
 * Draws Pip. Poses are looked up through the manifest with the fallback chain.
 * If a pose is still a placeholder in the pack, Pip's standing sprite stands in
 * with a CSS treatment (Zzz, droop), so the room still reads well; drawing the
 * pose and dropping its placeholder flag shows the real art with no code change.
 */
export function PipSprite({
  look,
  pose = 'stand',
  frame,
  width,
}: {
  look: { stage: string; coat: string; scarf: string };
  pose?: PipPose;
  frame?: number;
  width: number;
}) {
  const real = pipSprite(look, pose, frame);
  const useStandIn = pose !== 'stand' && real.placeholder;
  const stand = pipSprite(look, 'stand');
  const def = useStandIn ? stand : real;
  // Asleep on the stand-in: the same drawing with closed eyes. Made ahead of time (while awake
  // too), so the eyes close the moment Pip falls asleep.
  const sleepy = useClosedEyes(stand.url);
  const src = useStandIn && pose === 'sleep' ? sleepy : def.url;
  const k = width / 200; // Pip's sprite frame is 200 × 210
  const [vx, vy, vw, vh] = def.viewBox;
  return (
    <div className={`pipbody standin-${useStandIn ? pose : 'none'}`} style={{ position: 'absolute', left: 0, top: 0, width, height: 210 * k }}>
      <img
        className="pipimg"
        src={src}
        alt=""
        draggable={false}
        style={{ left: vx * k, top: vy * k, width: vw * k, height: vh * k, ...(useStandIn && pose === 'sleep' ? { transform: 'rotate(-8deg)', transformOrigin: '50% 90%' } : {}) }}
      />
      {useStandIn && pose === 'sleep' && (
        <>
          <span className="zzz" style={{ left: width * 0.7, top: width * 0.1, fontSize: width * 0.16 }}>z</span>
          <span className="zzz" style={{ left: width * 0.78, top: width * 0.0, fontSize: width * 0.2, animationDelay: '1.2s' }}>Z</span>
        </>
      )}
      {useStandIn && pose === 'poorly' && (
        <span style={{ position: 'absolute', left: width * 0.66, top: width * 0.42, fontSize: width * 0.13 }} aria-hidden>
          💧
        </span>
      )}
      {useStandIn && pose === 'crack' && frame != null && <Cracks frame={frame} width={width} />}
    </div>
  );
}

function Cracks({ frame, width }: { frame: number; width: number }) {
  const k = width / 200;
  const paths = [
    'M100 70 l-8 14 l10 8 l-6 14',
    'M100 70 l-8 14 l10 8 l-6 14 M70 96 l12 6 l-4 12 l14 4',
    'M100 70 l-8 14 l10 8 l-6 14 M70 96 l12 6 l-4 12 l14 4 M130 92 l-10 10 l8 8 l-12 10',
  ];
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }} width={width} height={210 * k} viewBox="0 0 200 210">
      <path d={paths[Math.min(2, frame - 1)]} fill="none" stroke="#5A3B2B" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Pip's face, cropped with the sprite's avatar anchor. */
export function Avatar({ look, size = 40 }: { look: { stage: string; coat: string; scarf: string }; size?: number }) {
  const def = pipSprite(look, 'stand');
  const [ax, ay, aw] = def.anchors?.avatar ?? [34, 40, 132, 132];
  const k = size / aw;
  const [vx, vy, vw, vh] = def.viewBox;
  return (
    <div className="avatar" style={{ width: size, height: size }}>
      <img src={def.url} alt="" draggable={false} style={{ position: 'absolute', left: (vx - ax) * k, top: (vy - ay) * k, width: vw * k, height: vh * k }} />
    </div>
  );
}

// ── Sheets, modals, bars ─────────────────────────────────────────────────

export function Sheet({ onClose, children, title }: { onClose: () => void; children: ReactNode; title?: string }) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet">
        <div className="grab" />
        {title && (
          <div className="row" style={{ marginBottom: 10 }}>
            <h2 className="h2 grow">{title}</h2>
            <button className="btn icon" onClick={onClose} aria-label="Close">
              ✕
            </button>
          </div>
        )}
        {children}
      </div>
    </>
  );
}

export function Modal({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal panel">{children}</div>
    </>
  );
}

export function Bar({ value, color, height = 12 }: { value: number; color: string; height?: number }) {
  return (
    <div className="bar" style={{ height }}>
      <div style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

export function SeedAmount({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span className="row" style={{ gap: 4, display: 'inline-flex' }}>
      <Icon id="seed" size={size} />
      <span>{n.toLocaleString('en-GB')}</span>
    </span>
  );
}

/** Long-press detector (for the hidden dev panel). */
export function useLongPress(onLong: () => void, ms = 700) {
  const timer = useRef<number | undefined>(undefined);
  const fired = useRef(false);
  const start = () => {
    fired.current = false;
    timer.current = window.setTimeout(() => {
      fired.current = true;
      onLong();
    }, ms);
  };
  const cancel = () => window.clearTimeout(timer.current);
  return {
    handlers: {
      onPointerDown: start,
      onPointerUp: cancel,
      onPointerLeave: cancel,
      onPointerCancel: cancel,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
    wasLong: () => fired.current,
  };
}

// ── Side tabs and the flowerpot Menu button (as drawn on the canvas) ─────

/** A tab on the screen edge, like Garden › and Decorate ›. Its straight side sits on the edge. */
export function SideTab({ side, top, height, label, icon, onClick, zIndex }: { side: 'left' | 'right'; top: number; height: number; label: string; icon: string; onClick: () => void; zIndex?: number }) {
  return (
    <button className={`sidetab ${side}`} style={{ top, height, zIndex }} onClick={onClick} aria-label={label}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}>
        <path d={side === 'right' ? 'M9,5 L16,12 L9,19' : 'M15,5 L8,12 L15,19'} fill="none" stroke="#5A3B2B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="lbl">{label}</span>
      <Icon id={icon} size={22} />
    </button>
  );
}

/** The flowerpot Menu button from the Garden board (M6a). */
export function PotMenuButton({ onClick, style }: { onClick: () => void; style?: CSSProperties }) {
  return (
    <button className="potmenu" onClick={onClick} aria-label="Menu" style={style}>
      <img src={sprite('ui.menu-pot').url} alt="" draggable={false} className="art" />
      <span className="lbl">Menu</span>
    </button>
  );
}
