// Draws the decor placed in the room or the garden, and Decorate mode: pick anything up, drag it
// wherever you like (inside its zone: wall things on the wall, standing things on the floor or
// grass), move it in front of or behind other things, then confirm with Place. Nothing changes
// until Place is tapped.
//
// Layering: everything in a scene (decor, Pip, the wheel, crops) has a depth on one scale. By
// default it's where its feet are, so lower on screen = in front; rugs sit under everything and
// wall things behind everything standing. A placed thing's own `z` overrides that. Scene art is drawn
// inside one `.scene-layer`, so these paint orders never mix with the interface's.
import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react';
import { item, ITEMS, ZONES } from '../data';
import { placeThing, putAway } from '../game/actions';
import { areaTakes, isFixedKind, kindOf, nextLayer, spareCount, spotFor, type Area, type Layered, type Rect } from '../game/decor';
import { getState, run, useGame } from '../store';
import { sprite } from '../sprites';
import { Band, placeRect, Sheet, Sprite, SpriteFit, toast, toStage, useFrame, useNav } from './kit';
import { boostLabel } from './Shop';


/** The thing being placed or moved in Decorate mode. `uid` null = a new one from storage. `z` is a
 *  layer the player has set; `dragging` while a finger is down (it's drawn on top meanwhile). */
export type Picked = { uid: string | null; item: string; x: number; y: number; z?: number; dragging?: boolean };

export type { Layered };

/** How an item is drawn in an area: its kind's anchor, scale and copies (from its default spot). */
export function drawInfo(area: Area, itemId: string) {
  const sl = spotFor(area, itemId);
  return { anchor: sl?.anchor ?? ('bottom' as const), scale: sl?.scale ?? 1, copies: sl?.copies ?? [[0, 0] as [number, number]] };
}

/** The picture's box (all copies together) for an item at (x, y). */
export function thingBox(area: Area, itemId: string, x: number, y: number): Rect {
  const def = sprite(item(itemId)!.sprite);
  const { anchor, scale, copies } = drawInfo(area, itemId);
  const rs = copies.map(([dx, dy]) => placeRect(def, anchor, x + dx, y + dy, scale));
  const left = Math.min(...rs.map((r) => r.left));
  const top = Math.min(...rs.map((r) => r.top));
  return { left, top, width: Math.max(...rs.map((r) => r.left + r.width)) - left, height: Math.max(...rs.map((r) => r.top + r.height)) - top };
}

/** A thing's depth: its own layer if set, else rugs at the bottom, wall things behind everything
 *  standing, and the rest by where their feet are. */
export function thingDepth(area: Area, t: { item: string; x: number; y: number; z?: number }): number {
  if (t.z !== undefined) return t.z;
  const kind = kindOf(t.item);
  const b = thingBox(area, t.item, t.x, t.y);
  const foot = b.top + b.height;
  if (kind === 'rug') return -20 + foot / 1000;
  if (kind === 'wall' || kind === 'hanging' || kind === 'lights') return -10 + foot / 1000;
  return foot;
}

/** Depth → z-index inside the scene layer. Fine-grained, so a layer set between two others stays between them. */
export const zOf = (d: number) => 1_000_000 + Math.round(d * 10_000);
/** While a finger is dragging something, it's drawn on top of everything in the scene. */
export const Z_DRAGGING = 9_000_000;

function zoneFor(area: Area, kind: string | undefined): [number, number, number, number] {
  const zones = Object.values(ZONES[area]);
  return (zones.find((z) => kind && z.kinds?.includes(kind)) ?? zones.find((z) => !z.kinds)!).rect;
}

/** Keep an item inside its zone: centred things wholly inside, standing things with their feet inside. */
export function clampSpot(area: Area, itemId: string, x: number, y: number): { x: number; y: number } {
  const [l, t, r, b] = zoneFor(area, kindOf(itemId));
  const box = thingBox(area, itemId, x, y);
  const SLACK = 8; // a picture may poke this far past the screen's sides
  let dx = 0;
  let dy = 0;
  if (box.width > r - l + 2 * SLACK) dx = (l + r) / 2 - (box.left + box.width / 2);
  else if (box.left < l - SLACK) dx = l - SLACK - box.left;
  else if (box.left + box.width > r + SLACK) dx = r + SLACK - (box.left + box.width);
  if (drawInfo(area, itemId).anchor === 'center') {
    if (box.height > b - t) dy = (t + b) / 2 - (box.top + box.height / 2);
    else if (box.top < t) dy = t - box.top;
    else if (box.top + box.height > b) dy = b - (box.top + box.height);
  } else {
    const foot = box.top + box.height;
    if (foot < t) dy = t - foot;
    else if (foot > b) dy = b - foot;
  }
  return { x: x + dx, y: y + dy };
}

/** One item's sprites (two for the fence) at (x, y). */
export function ThingSprites({ area, itemId, x, y, z, className, style }: { area: Area; itemId: string; x: number; y: number; z?: number; className?: string; style?: CSSProperties }) {
  const it = item(itemId);
  if (!it) return null;
  const { anchor, scale, copies } = drawInfo(area, itemId);
  return (
    <>
      {copies.map(([dx, dy], i) => (
        <Sprite key={i} id={it.sprite} anchor={anchor} x={x + dx} y={y + dy} scale={scale} className={className} style={{ zIndex: z ?? zOf(thingDepth(area, { item: itemId, x, y })), ...style }} />
      ))}
    </>
  );
}

/** Everything placed in an area. `skipKinds` are drawn by their screen (the wheel); `hide` is the thing being moved. */
export function PlacedItems({ area, skipKinds = [], hide }: { area: Area; skipKinds?: string[]; hide?: string | null }) {
  const s = useGame();
  return (
    <>
      {s.placed[area].map((t) => (t.uid === hide || skipKinds.includes(kindOf(t.item) ?? '') ? null : <ThingSprites key={t.uid} area={area} itemId={t.item} x={t.x} y={t.y} z={zOf(thingDepth(area, t))} />))}
    </>
  );
}

/** The thing being placed, drawn in the scene at its layer (on top while it's being dragged). */
export function PickedSprites({ area, picked }: { area: Area; picked: Picked | null }) {
  if (!picked) return null;
  return <ThingSprites area={area} itemId={picked.item} x={picked.x} y={picked.y} z={picked.dragging ? Z_DRAGGING : zOf(thingDepth(area, picked))} className="lifted" />;
}

/** Placed things in an area as layering partners for the picked one. */
export function layeredThings(s: ReturnType<typeof useGame>, area: Area, skipUid: string | null): Layered[] {
  return s.placed[area].filter((t) => t.uid !== skipUid).map((t) => ({ d: thingDepth(area, t), box: thingBox(area, t.item, t.x, t.y) }));
}

/** Where a newly added item first appears: its default spot, nudged off anything already there. */
function startSpot(area: Area, itemId: string, taken: { x: number; y: number }[]): { x: number; y: number } {
  const sl = spotFor(area, itemId)!;
  let p = clampSpot(area, itemId, sl.x, sl.y);
  for (let i = 1; i <= 6 && taken.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < 16); i++) p = clampSpot(area, itemId, sl.x + (i % 2 ? 1 : -1) * 36 * Math.ceil(i / 2), sl.y);
  return p;
}

/** Opened from the shop's "Place it": start Decorate with that item in hand (a spare one, else the placed one). */
export function usePlaceOnArrival(area: Area, start: () => void, setPicked: (p: Picked) => void) {
  const nav = useNav();
  useEffect(() => {
    const itemId = 'place' in nav.route ? nav.route.place : undefined;
    if (!itemId || !item(itemId)) return;
    const st = getState();
    start();
    if (spareCount(st, itemId) > 0) setPicked({ uid: null, item: itemId, ...startSpot(area, itemId, st.placed[area]) });
    else {
      const t = st.placed[area].find((p) => p.item === itemId);
      if (t) setPicked({ uid: t.uid, item: t.item, x: t.x, y: t.y, z: t.z });
    }
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Owned items with one to spare that can go in this area. */
export function placeableHere(s: ReturnType<typeof useGame>, area: Area) {
  return ITEMS.filter((it) => areaTakes(area, it.slot) && spareCount(s, it.id) > 0);
}

/**
 * Decorate mode's layer. Without a picked thing: every placed item can be picked up by touching it
 * (drag straight away to move it), and the bar offers Add and Done. With one: drag anywhere to move
 * it, then Place to confirm or Cancel to leave everything as it was.
 */
export function DecorateLayer({
  area,
  picked,
  setPicked,
  others = [],
  sceneDy = 0,
  onDone,
}: {
  area: Area;
  picked: Picked | null;
  setPicked: Dispatch<SetStateAction<Picked | null>>;
  /** Pip, crops and anything else in the scene the picked item can go in front of or behind. */
  others?: Layered[];
  /** How far the screen's scene is moved up (see useLayout); the touch areas follow it. */
  sceneDy?: number;
  onDone: () => void;
}) {
  const s = useGame();
  const frame = useFrame();
  const nav = useNav();
  const [sheet, setSheet] = useState<null | 'add' | 'swap'>(null);
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  const begin = (e: React.PointerEvent, base: Picked) => {
    e.preventDefault();
    stopDrag.current?.();
    const p0 = toStage(e.clientX, e.clientY);
    setPicked({ ...base, dragging: false });
    let moved = false;
    const move = (ev: PointerEvent) => {
      const p = toStage(ev.clientX, ev.clientY);
      if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 4) return; // a tap, not a drag
      moved = true;
      setPicked((cur) => cur && { ...cur, dragging: true, ...clampSpot(area, base.item, base.x + p.x - p0.x, base.y + p.y - p0.y) });
    };
    const end = () => {
      setPicked((cur) => cur && { ...cur, dragging: false });
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      stopDrag.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    stopDrag.current = end;
  };

  if (!picked) {
    const things = [...s.placed[area]].sort((a, b) => thingDepth(area, a) - thingDepth(area, b));
    return (
      <>
        {/* Touch areas over placed items, back to front so the frontmost item is picked up. */}
        <Band dy={sceneDy}>
          {things.map((t) => {
            const b = thingBox(area, t.item, t.x, t.y);
            return (
              <button
                key={t.uid}
                className="slot-hit"
                aria-label={`Move the ${item(t.item)?.name}`}
                style={{ left: b.left, top: b.top, width: b.width, height: b.height }}
                onPointerDown={(e) => begin(e, { uid: t.uid, item: t.item, x: t.x, y: t.y, z: t.z })}
              />
            );
          })}
        </Band>
        <div className="abs panel row deco-bar">
          <div className="grow">
            <div className="display" style={{ fontSize: 20 }}>
              Decorating
            </div>
            <div className="small muted">Drag anything to move it.</div>
          </div>
          <button className="btn sm" onClick={() => setSheet('add')}>
            + Add
          </button>
          <button className="btn primary sm" onClick={onDone}>
            Done
          </button>
        </div>
        {sheet === 'add' && (
          <AddSheet
            area={area}
            onClose={() => setSheet(null)}
            onShop={() => nav.go({ name: 'shop', tab: area === 'home' ? 'furniture' : 'decor' })}
            onPick={(id) => {
              setSheet(null);
              setPicked({ uid: null, item: id, ...startSpot(area, id, s.placed[area]) });
            }}
          />
        )}
      </>
    );
  }

  const it = item(picked.item)!;
  const isNew = picked.uid === null;
  const original = picked.uid ? s.placed[area].find((t) => t.uid === picked.uid) : undefined;
  const kind = kindOf(picked.item);
  const fixed = isFixedKind(kind);
  const swaps = ITEMS.filter((i) => i.slot === kind && i.id !== picked.item && (spareCount(s, i.id) > 0 || i.id === original?.item));
  const box = thingBox(area, picked.item, picked.x, picked.y);
  const depth = thingDepth(area, picked);
  const partners = [...layeredThings(s, area, picked.uid), ...others];
  const forward = nextLayer(depth, box, partners, 1);
  const back = nextLayer(depth, box, partners, -1);
  const done = () => setPicked(null);
  const confirm = () => {
    const err = run(placeThing, area, picked.uid, picked.item, Math.round(picked.x * 10) / 10, Math.round(picked.y * 10) / 10, picked.z ?? null);
    if (err) toast(err);
    else done();
  };
  const store = () => {
    const err = run(putAway, area, picked.uid!);
    if (err) toast(err);
    else {
      toast(`${original ? item(original.item)?.name : it.name} put away. Add it again any time.`);
      done();
    }
  };
  // Keep the bar clear of the thing being placed (the bar is about 284 px tall with its margin).
  const barAtTop = box.top + box.height + sceneDy > frame.h - 284;
  return (
    <>
      <div className="drag-surface" onPointerDown={(e) => begin(e, picked)} />
      <Band dy={sceneDy}>
        <div className="abs pick-box" style={{ left: box.left - 4, top: box.top - 4, width: box.width + 8, height: box.height + 8 }} />
      </Band>
      <div className="abs panel deco-bar" style={{ display: 'block', padding: '10px 12px', ...(barAtTop ? { top: 46 + frame.top, bottom: 'auto' } : null) }}>
        <div className="row" style={{ gap: 10 }}>
          <SpriteFit id={it.sprite} w={36} h={36} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="display" style={{ fontSize: 18, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {it.name}
            </div>
            <div className="small muted">{isNew ? 'Drag it where you like, then tap Place.' : 'Drag to move it, then tap Place.'}</div>
          </div>
        </div>
        <div className="row layer-row" style={{ gap: 8, marginTop: 10 }}>
          <button className="btn sm grow" disabled={back === null} onClick={() => back !== null && setPicked({ ...picked, z: back })} aria-label="Send back">
            <LayerIcon up={false} /> Send back
          </button>
          <button className="btn sm grow" disabled={forward === null} onClick={() => forward !== null && setPicked({ ...picked, z: forward })} aria-label="Bring forward">
            <LayerIcon up /> Bring forward
          </button>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 8 }}>
          {!isNew && !fixed && (
            <button className="btn sm" onClick={store}>
              Put away
            </button>
          )}
          {swaps.length > 0 && (
            <button className="btn sm" onClick={() => setSheet('swap')}>
              Swap
            </button>
          )}
          <span className="grow" />
          <button className="btn sm" onClick={done}>
            Cancel
          </button>
          <button className="btn primary sm" onClick={confirm}>
            ✓ Place
          </button>
        </div>
      </div>
      {sheet === 'swap' && (
        <ItemGrid
          title={`Swap the ${it.name} for…`}
          items={swaps.map((i) => i.id)}
          onClose={() => setSheet(null)}
          onPick={(id) => {
            setSheet(null);
            setPicked({ ...picked, item: id, ...clampSpot(area, id, picked.x, picked.y) });
          }}
        />
      )}
    </>
  );
}

/** Two stacked cards with an arrow: the top card is the one moving. */
function LayerIcon({ up }: { up: boolean }) {
  return (
    <svg width={20} height={20} viewBox="0 0 20 20" aria-hidden style={{ verticalAlign: '-4px' }}>
      <rect x={2} y={up ? 7 : 2} width={10} height={10} rx={2.5} fill={up ? 'var(--cream)' : 'var(--butter)'} stroke="var(--ink)" strokeWidth={1.8} />
      <rect x={6} y={up ? 2 : 7} width={10} height={10} rx={2.5} fill={up ? 'var(--butter)' : 'var(--cream)'} stroke="var(--ink)" strokeWidth={1.8} />
      <path d={up ? 'M17,19 V12 M14.5,14.5 L17,12 L19.5,14.5' : 'M17,11 V18 M14.5,15.5 L17,18 L19.5,15.5'} fill="none" stroke="var(--ink)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AddSheet({ area, onClose, onPick, onShop }: { area: Area; onClose: () => void; onPick: (id: string) => void; onShop: () => void }) {
  const s = useGame();
  const list = placeableHere(s, area);
  if (list.length === 0)
    return (
      <Sheet onClose={onClose} title="Add something">
        <p className="muted" style={{ marginTop: 0 }}>
          Everything you own is already out. Bramble &amp; Co. has lots more to choose from.
        </p>
        <button className="btn primary" style={{ width: '100%' }} onClick={onShop}>
          Go to the shop
        </button>
      </Sheet>
    );
  return <ItemGrid title="Add something" items={list.map((i) => i.id)} onClose={onClose} onPick={onPick} />;
}

function ItemGrid({ title, items, onClose, onPick }: { title: string; items: string[]; onClose: () => void; onPick: (id: string) => void }) {
  return (
    <Sheet onClose={onClose} title={title}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {items.map((id) => {
          const it = item(id)!;
          return (
            <button key={id} className="panel" style={{ padding: 8, cursor: 'pointer' }} onClick={() => onPick(id)}>
              <SpriteFit id={it.sprite} w={80} h={64} />
              <div style={{ fontSize: 13, fontWeight: 800 }}>{it.name}</div>
              {it.boost && <div className="small" style={{ color: 'var(--moss)' }}>{boostLabel(it.boost)}</div>}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
