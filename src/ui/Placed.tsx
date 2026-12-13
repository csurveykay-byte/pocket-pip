// Draws what's placed in the room or the garden from data/slots.json, and the
// Decorate mode's slot buttons and item picker.
import { useState } from 'react';
import { item, ITEMS, SLOTS, type Slot } from '../data';
import { placedCount, placeItem, type Area } from '../game/actions';
import { run, useGame } from '../store';
import { sprite } from '../sprites';
import { placeRect, Sheet, Sprite, SpriteFit, toast } from './kit';
import { boostLabel } from './Shop';

/** Paint order: rugs, then walls, then everything else by where it stands. */
export function slotZ(slot: Slot): number {
  const t = slot.types?.[0];
  if (t === 'rug') return 1;
  if (t === 'wall' || t === 'hanging' || t === 'lights') return 2;
  if (t === 'fence') return 3;
  return 10 + Math.round(slot.y);
}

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

/** The + buttons over each slot in Decorate mode. */
export function DecorateLayer({ area, onDone }: { area: Area; onDone: () => void }) {
  const s = useGame();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      {decorSlots(area).map(([id, slot]) => {
        const itemId = s.placed[area][id];
        const it = itemId ? item(itemId) : null;
        const def = it ? sprite(it.sprite) : null;
        const r = def ? placeRect(def, slot.anchor, slot.x, slot.y, slot.scale) : { left: slot.x - 24, top: slot.y - (slot.anchor === 'bottom' ? 48 : 24), width: 48, height: 48 };
        const w = Math.max(44, r.width);
        const h = Math.max(44, r.height);
        return (
          <button
            key={id}
            className={`slot-plus ${it ? 'filled' : ''}`}
            style={{ left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h }}
            onClick={() => setOpen(id)}
            aria-label={`Slot ${id}`}
          >
            {it ? '' : '+'}
          </button>
        );
      })}
      <div className="abs panel row" style={{ left: 16, right: 16, top: 52, padding: '10px 14px', zIndex: 710 }}>
        <div className="grow">
          <div className="display" style={{ fontSize: 20 }}>
            Decorating
          </div>
          <div className="small muted">Tap a slot to place or swap an item.</div>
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
    <Sheet onClose={onClose} title={current ? `In this spot: ${item(current)?.name}` : 'An empty spot'}>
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
