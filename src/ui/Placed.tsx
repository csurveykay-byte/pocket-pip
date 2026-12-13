// Draws the decor placed in the room or the garden, and Decorate mode: pick anything up, drag it
// wherever you like (inside its zone: wall things on the wall, standing things on the floor or
// grass), then confirm with Place. Nothing changes until Place is tapped.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { item, ITEMS, ZONES } from '../data';
import { placeThing, putAway } from '../game/actions';
import { areaTakes, isFixedKind, kindOf, spareCount, spotFor, type Area } from '../game/decor';
import { getState, run, useGame } from '../store';
import { sprite } from '../sprites';
import { placeRect, Sheet, Sprite, SpriteFit, toast, toStage, useNav } from './kit';
import { boostLabel } from './Shop';

type Rect = { left: number; top: number; width: number; height: number };

/** The thing being placed or moved in Decorate mode. `uid` null = a new one from storage. */
export type Picked = { uid: string | null; item: string; x: number; y: number };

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

/** Paint order: rugs, then wall things, then everything else by where its feet are. */
export function thingZ(area: Area, itemId: string, x: number, y: number): number {
  const kind = kindOf(itemId);
  if (kind === 'rug') return 1;
  if (kind === 'wall' || kind === 'hanging' || kind === 'lights') return 2;
  const b = thingBox(area, itemId, x, y);
  return 10 + Math.round(b.top + b.height);
}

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
        <Sprite key={i} id={it.sprite} anchor={anchor} x={x + dx} y={y + dy} scale={scale} className={className} style={{ zIndex: z ?? thingZ(area, itemId, x, y), ...style }} />
      ))}
    </>
  );
}

/** Everything placed in an area. `skipKinds` are drawn by their screen (the wheel); `hide` is the thing being moved. */
export function PlacedItems({ area, skipKinds = [], hide }: { area: Area; skipKinds?: string[]; hide?: string | null }) {
  const s = useGame();
  return (
    <>
      {s.placed[area].map((t) => (t.uid === hide || skipKinds.includes(kindOf(t.item) ?? '') ? null : <ThingSprites key={t.uid} area={area} itemId={t.item} x={t.x} y={t.y} />))}
    </>
  );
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
      if (t) setPicked({ uid: t.uid, item: t.item, x: t.x, y: t.y });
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
export function DecorateLayer({ area, picked, setPicked, onDone }: { area: Area; picked: Picked | null; setPicked: (p: Picked | null) => void; onDone: () => void }) {
  const s = useGame();
  const nav = useNav();
  const [sheet, setSheet] = useState<null | 'add' | 'swap'>(null);
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  const begin = (e: React.PointerEvent, base: Picked) => {
    e.preventDefault();
    stopDrag.current?.();
    const p0 = toStage(e.clientX, e.clientY);
    setPicked(base);
    const move = (ev: PointerEvent) => {
      const p = toStage(ev.clientX, ev.clientY);
      setPicked({ ...base, ...clampSpot(area, base.item, base.x + p.x - p0.x, base.y + p.y - p0.y) });
    };
    const end = () => {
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
    const things = [...s.placed[area]].sort((a, b) => thingZ(area, a.item, a.x, a.y) - thingZ(area, b.item, b.x, b.y));
    return (
      <>
        {/* Touch areas over placed items, back to front so the frontmost item is picked up. */}
        {things.map((t) => {
          const b = thingBox(area, t.item, t.x, t.y);
          return (
            <button
              key={t.uid}
              className="slot-hit"
              aria-label={`Move the ${item(t.item)?.name}`}
              style={{ left: b.left, top: b.top, width: b.width, height: b.height }}
              onPointerDown={(e) => begin(e, { uid: t.uid, item: t.item, x: t.x, y: t.y })}
            />
          );
        })}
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
  const done = () => setPicked(null);
  const confirm = () => {
    const err = run(placeThing, area, picked.uid, picked.item, Math.round(picked.x * 10) / 10, Math.round(picked.y * 10) / 10);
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
  return (
    <>
      <div className="drag-surface" onPointerDown={(e) => begin(e, picked)} />
      <div className="abs pick-box" style={{ left: box.left - 4, top: box.top - 4, width: box.width + 8, height: box.height + 8 }} />
      <ThingSprites area={area} itemId={picked.item} x={picked.x} y={picked.y} z={703} className="lifted" style={{ pointerEvents: 'none' }} />
      <div className="abs panel deco-bar" style={{ display: 'block', padding: '10px 12px' }}>
        <div className="row" style={{ gap: 10 }}>
          <SpriteFit id={it.sprite} w={36} h={36} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="display" style={{ fontSize: 18, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {it.name}
            </div>
            <div className="small muted">{isNew ? 'Drag it where you like, then tap Place.' : 'Drag to move it, then tap Place.'}</div>
          </div>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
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
