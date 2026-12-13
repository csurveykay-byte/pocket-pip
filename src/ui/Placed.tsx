// Draws what's placed in the room or the garden from data/slots.json, and the
// Decorate mode's slot buttons and item picker.
import { useState } from 'react';
import { item, ITEMS, SLOTS, type Slot } from '../data';
import { placedCount, placeItem, type Area } from '../game/actions';
import { run, useGame } from '../store';
import { sprite } from '../sprites';
import { Icon, placeRect, Sheet, Sprite, SpriteFit, toast } from './kit';
import { boostLabel } from './Shop';

/** Paint order: rugs, then walls, then everything else by where it stands (the fence too, so
 *  the tree plot on the hill sits behind it and the mailbox in front). */
export function slotZ(slot: Slot): number {
  const t = slot.types?.[0];
  if (t === 'rug') return 1;
  if (t === 'wall' || t === 'hanging' || t === 'lights') return 2;
  return 10 + Math.round(slot.y);
}

/** What goes in a slot, for the picker's title and the button's label. */
const SLOT_FOR: Record<string, string> = {
  wall: 'something on the wall',
  hanging: 'a hanging plant',
  'floor-tall': 'tall furniture',
  'floor-small': 'small furniture',
  rug: 'a rug',
  seat: 'a seat',
  plant: 'a plant',
  bed: 'a bed',
  bowl: 'a bowl',
  toy: 'a toy',
  wheel: 'a wheel',
  fence: 'a fence',
  lights: 'lights',
  'yard-large': 'a big garden piece',
  'yard-small': 'a small garden piece',
  'veggie-bed': 'a veggie bed',
  mailbox: 'a mailbox',
  tool: 'a garden tool',
};
const slotFor = (slot: Slot) => SLOT_FOR[slot.types?.[0] ?? ''] ?? 'an item';

/** A faint picture of the kind of thing that goes in an empty slot. */
function ghostSprite(slot: Slot): string | null {
  const it = (slot.default && item(slot.default)) || ITEMS.find((i) => slot.types!.includes(i.slot));
  return it ? it.sprite : null;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Slots Decorate can change (not plots, not the wheel, which swaps in the shop, and not tools). */
export function decorSlots(area: Area): [string, Slot][] {
  return Object.entries(SLOTS[area]).filter(([id, s]) => s.types && !s.types.includes('plot') && id !== 'pip');
}

export function PlacedItems({ area, skip = [] }: { area: Area; skip?: string[] }) {
  const s = useGame();
  return (
    <>
      {Object.entries(s.placed[area]).map(([slotId, itemId]) => {
        if (skip.includes(slotId)) return null;
        const slot = SLOTS[area][slotId];
        const it = item(itemId);
        if (!slot || !it) return null;
        const positions = slot.repeat ?? [[slot.x, slot.y]];
        return positions.map(([x, y], i) => (
          <Sprite
            key={`${slotId}-${i}`}
            id={it.sprite}
            anchor={slot.anchor}
            x={x}
            y={y}
            scale={slot.scale}
            style={{ zIndex: slotZ(slot) }}
          />
        ));
      })}
    </>
  );
}

/**
 * Decorate mode. Every slot gets one round button at its "marker" spot in slots.json: an empty
 * slot shows a faint picture of what goes there with a +, a filled one a pencil. The markers are
 * spaced so they never overlap each other, Pip or the screen edge. Placed items can also be
 * tapped directly; the frontmost item wins.
 */
export function DecorateLayer({ area, onDone }: { area: Area; onDone: () => void }) {
  const s = useGame();
  const [open, setOpen] = useState<string | null>(null);
  const spots = decorSlots(area).map(([id, slot]) => {
    const itemId = s.placed[area][id];
    const it = itemId ? item(itemId) : undefined;
    const def = it ? sprite(it.sprite) : null;
    const rects = def ? (slot.repeat ?? [[slot.x, slot.y]]).map(([x, y]) => placeRect(def, slot.anchor, x, y, slot.scale)) : [];
    const [mx, my] = slot.marker ?? (rects[0] ? [rects[0].left + rects[0].width / 2, rects[0].top + rects[0].height / 2] : [slot.x, slot.y]);
    const canFill = !it && ITEMS.some((i) => slot.types!.includes(i.slot) && placedCount(s, i.id) < (s.inventory.items[i.id] ?? 0));
    return { id, slot, it, rects, m: [clamp(mx, 26, 364), clamp(my, 26, 700)] as const, canFill, ghost: it ? null : ghostSprite(slot) };
  });
  const placed = spots.filter((x) => x.it).sort((a, b) => slotZ(a.slot) - slotZ(b.slot));
  return (
    <>
      {/* Tap areas over placed items, back to front so the frontmost item gets the tap. */}
      {placed.flatMap((x) =>
        x.rects.map((r, i) => (
          <button
            key={`${x.id}-${i}`}
            className="slot-hit"
            tabIndex={-1}
            aria-hidden
            style={{ left: r.left, top: r.top, width: r.width, height: r.height }}
            onClick={() => setOpen(x.id)}
          />
        )),
      )}
      {spots.map((x) => (
        <button
          key={x.id}
          className={`slot-marker ${x.it ? 'filled' : 'empty'}`}
          style={{ left: x.m[0], top: x.m[1] }}
          onClick={() => setOpen(x.id)}
          aria-label={x.it ? `Swap the ${x.it.name}` : `Empty spot for ${slotFor(x.slot)}`}
        >
          {x.it ? (
            <Icon id="pencil" size={18} />
          ) : (
            <>
              {x.ghost && <SpriteFit id={x.ghost} w={30} h={30} className="ghost" />}
              <span className={`plus ${x.canFill ? 'can' : ''}`}>+</span>
            </>
          )}
        </button>
      ))}
      <div className="abs panel row" style={{ left: 16, right: 16, top: 724, padding: '10px 14px', zIndex: 710 }}>
        <div className="grow">
          <div className="display" style={{ fontSize: 20 }}>
            Decorating
          </div>
          <div className="small muted">Tap a spot to place or swap an item.</div>
        </div>
        <button className="btn primary sm" onClick={onDone}>
          Done
        </button>
      </div>
      {open && <SlotPicker area={area} slotId={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function SlotPicker({ area, slotId, onClose }: { area: Area; slotId: string; onClose: () => void }) {
  const s = useGame();
  const slot = SLOTS[area][slotId];
  const current = s.placed[area][slotId];
  const fits = ITEMS.filter((it) => slot.types!.includes(it.slot) && (s.inventory.items[it.id] ?? 0) > 0);
  const place = (id: string | null) => {
    const err = run(placeItem, area, slotId, id);
    if (err) toast(err);
    else onClose();
  };
  return (
    <Sheet onClose={onClose} title={current ? `In this spot: ${item(current)?.name}` : `An empty spot for ${slotFor(slot)}`}>
      {fits.length === 0 && <p className="muted">Nothing you own fits here yet. Bramble &amp; Co. has lots to choose from.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {fits.map((it) => {
          const here = current === it.id;
          const elsewhere = !here && placedCount(s, it.id) >= (s.inventory.items[it.id] ?? 0);
          return (
            <button key={it.id} className="panel" style={{ padding: 8, cursor: 'pointer', borderColor: here ? 'var(--butter)' : undefined, borderWidth: here ? 4 : undefined }} onClick={() => place(it.id)}>
              <SpriteFit id={it.sprite} w={80} h={64} />
              <div style={{ fontSize: 13, fontWeight: 800 }}>{it.name}</div>
              {it.boost && <div className="small" style={{ color: 'var(--moss)' }}>{boostLabel(it.boost)}</div>}
              <div className="small muted">{here ? 'Here now' : elsewhere ? 'Move here' : 'Place'}</div>
            </button>
          );
        })}
      </div>
      {current && !slot.fixed && (
        <button className="btn" style={{ width: '100%', marginTop: 14 }} onClick={() => place(null)}>
          Clear this spot
        </button>
      )}
      {slot.fixed && <p className="small muted">This spot can be swapped but not emptied.</p>}
    </Sheet>
  );
}
