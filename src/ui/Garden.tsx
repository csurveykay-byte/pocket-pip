import { useState } from 'react';
import { food, GARDEN_SEEDS, GARDEN_TASKS, gardenSeed, gardenSeedPacketId, SLOTS } from '../data';
import { digUp, harvest, plant, plotProgress, veggiePlotIds, water } from '../game/actions';
import { growMs } from '../game/sim';
import { formatDuration } from '../game/time';
import type { GameState, Plot } from '../game/types';
import { getState, run, useGame } from '../store';
import { sprite } from '../sprites';
import { comingSoon, Icon, lookOf, PipSprite, placeRect, Sheet, Sprite, SpriteFit, toast, useNav, useSceneBg } from './kit';
import { DecorateLayer, PlacedItems, slotZ } from './Placed';
import { Currencies, IconButtons, NameCard } from './TopBar';

type Tool = 'water' | 'plant' | 'harvest' | null;

/** Every plot in the garden: the starter plots plus two per placed veggie bed. */
export function plotSpots(s: GameState): { id: string; x: number; y: number; scale: number }[] {
  const spots: { id: string; x: number; y: number; scale: number }[] = [];
  for (const id of Object.keys(s.garden.plots)) {
    const slot = SLOTS.garden[id];
    if (slot) {
      spots.push({ id, x: slot.x, y: slot.y, scale: slot.scale });
      continue;
    }
    const [bed, i] = id.split(':');
    const pos = SLOTS.garden[bed]?.plots?.[Number(i)];
    if (pos) spots.push({ id, x: pos[0], y: pos[1], scale: 0.6 });
  }
  return spots;
}

export function cropSpriteId(p: Plot): string {
  const def = gardenSeed(p.crop)!;
  if (p.ready) return def.sprites.ready;
  if (p.phase === 'regrow') return def.sprites.growing;
  return plotProgress(p) < 0.5 ? def.sprites.sprout : def.sprites.growing;
}

/** Scale for a crop sprite: a sprout whose art is still a placeholder borrows the growing art, drawn smaller. */
function cropLook(p: Plot, scale: number): { id: string; scale: number } {
  const id = cropSpriteId(p);
  const def = gardenSeed(p.crop)!;
  if (id === def.sprites.sprout && sprite(id).placeholder && !sprite(def.sprites.growing).placeholder) return { id: def.sprites.growing, scale: scale * 0.55 };
  return { id, scale };
}

export function GardenScreen() {
  const s = useGame();
  const nav = useNav();
  useSceneBg('scene.garden');
  const [tool, setTool] = useState<Tool>(null);
  const [decorating, setDecorating] = useState(false);
  const [planting, setPlanting] = useState<string | null>(null);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const spots = plotSpots(s);
  const needWater = spots.filter((p) => s.garden.plots[p.id]?.needsWater).length;
  const ready = spots.filter((p) => s.garden.plots[p.id]?.ready).length;
  const doneTasks = s.garden.tasks.filter((t) => t.done).length;
  const pipSlot = SLOTS.garden.pip;

  const tapPlot = (id: string) => {
    const p = getState().garden.plots[id];
    const mode = tool ?? (p ? (p.ready ? 'harvest' : p.needsWater ? 'water' : null) : 'plant');
    if (mode === 'plant') {
      if (p) return toast(`${gardenSeed(p.crop)?.name} is growing here.`);
      return setPlanting(id);
    }
    if (mode === 'water') {
      const err = run(water, id);
      if (err === 'needs-no-water') toast('This one has enough water for now.');
      else if (err) toast(err);
      return;
    }
    if (mode === 'harvest') {
      const err = run(harvest, id);
      if (err === 'not-ready') toast(p ? 'Not ready yet.' : 'Nothing planted here.');
      else if (err) toast(err);
      else {
        const def = gardenSeed(p!.crop)!;
        toast(`Harvested! +${def.harvest.seeds} seeds, and ${Object.entries(def.harvest.food).map(([k, n]) => `${n} × ${food(k)?.name ?? k}`).join(', ')} for the pantry.`);
      }
      return;
    }
    if (p) setInfo(id);
  };

  return (
    <div className="screen">
      <Sprite id="scene.garden" anchor="origin" x={0} y={0} />
      <PlacedItems area="garden" />
      {spots.map((spot) => (
        <PlotView key={spot.id} s={s} spot={spot} hit={hitSpan(spot, spots)} onTap={() => !decorating && tapPlot(spot.id)} highlight={!!tool} />
      ))}
      <div className="pip idle abs" style={{ left: pipSlot.x, top: pipSlot.y, width: 200 * pipSlot.scale, height: 210 * pipSlot.scale, zIndex: 10 + Math.round(pipSlot.y + 196 * pipSlot.scale) }}>
        <PipSprite look={lookOf(s)} pose={s.sleep.asleep ? 'sleep' : s.poorly.is ? 'poorly' : 'stand'} width={200 * pipSlot.scale} />
      </div>
      {/* The mailbox: letters aren't in this build. */}
      {s.placed.garden.mailbox && !decorating && (
        <button
          className="abs"
          aria-label="Mailbox"
          onClick={() => comingSoon('Letters')}
          style={{ left: SLOTS.garden.mailbox.x - 26, top: SLOTS.garden.mailbox.y - 76, width: 52, height: 76, background: 'none', border: 'none', zIndex: 640, cursor: 'pointer' }}
        />
      )}

      {decorating ? (
        <DecorateLayer area="garden" onDone={() => setDecorating(false)} />
      ) : (
        <>
          <NameCard />
          <Currencies />
          <button className="abs pill" style={{ left: 12, top: 116, height: 40, zIndex: 700 }} onClick={() => setTasksOpen(true)}>
            <Icon id="clipboard" size={20} /> Garden tasks · {doneTasks}/{s.garden.tasks.length}
          </button>
          <IconButtons gift={false} />
          <button className="abs sidetab left" style={{ top: 500, zIndex: 700 }} onClick={() => nav.go({ name: 'home' })}>
            <Icon id="home" size={22} /> ‹ Home
          </button>
          <button className="abs sidetab" style={{ top: 470, zIndex: 700 }} onClick={() => setDecorating(true)}>
            <Icon id="brush" size={22} /> Decorate ›
          </button>
          {tool && (
            <div className="abs panel row" style={{ left: 40, right: 40, top: 640, padding: '6px 12px', zIndex: 720 }}>
              <span className="grow" style={{ fontWeight: 800 }}>
                {tool === 'water' ? 'Tap a plot to water it' : tool === 'plant' ? 'Tap an empty plot' : 'Tap a ready plot'}
              </span>
              <button className="btn sm" onClick={() => setTool(null)}>
                Done
              </button>
            </div>
          )}
          <div className="abs row" style={{ left: 12, right: 12, top: 712, height: 92, gap: 10, zIndex: 720 }}>
            <button className="dockbtn menubtn" style={{ background: '#D9744E', flex: 1.2, borderRadius: '14px 14px 26px 26px' }} onClick={() => setTasksOpen(true)} aria-label="Menu">
              <span className="inner">Menu</span>
            </button>
            {(
              [
                ['water', 'dew', 'Water', needWater],
                ['plant', 'seed', 'Plant', 0],
                ['harvest', 'basket', 'Harvest', ready],
              ] as [Tool, string, string, number][]
            ).map(([t, icon, label, n]) => (
              <button key={label} className="dockbtn" style={{ background: tool === t ? 'var(--butter)' : undefined }} onClick={() => setTool(tool === t ? null : t)}>
                {n > 0 && <span className="badge">{n}</span>}
                <Icon id={icon} size={34} />
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {planting && <PlantSheet plotId={planting} onClose={() => setPlanting(null)} />}
      {tasksOpen && <GardenMenu onClose={() => setTasksOpen(false)} />}
      {info && <PlotInfo plotId={info} onClose={() => setInfo(null)} />}
    </div>
  );
}

type Spot = { id: string; x: number; y: number; scale: number };

/** Tap area for a plot: 60px wide, but split at the midpoint with any plot close beside it (plot-1 and plot-2 share one patch). */
function hitSpan(spot: Spot, spots: Spot[]): [number, number] {
  let l = spot.x - 30;
  let r = spot.x + 30;
  for (const o of spots) {
    if (o === spot || Math.abs(o.y - spot.y) > 30 || Math.abs(o.x - spot.x) >= 60) continue;
    const mid = (o.x + spot.x) / 2;
    if (o.x > spot.x) r = Math.min(r, mid);
    else l = Math.max(l, mid);
  }
  if (r - l < 48) {
    // Too narrow for a thumb: grow outward, away from the neighbour.
    if (l > spot.x - 30) l = r - 48;
    else r = l + 48;
  }
  return [l, r];
}

function PlotView({ s, spot, hit, onTap, highlight }: { s: GameState; spot: Spot; hit: [number, number]; onTap: () => void; highlight: boolean }) {
  const p = s.garden.plots[spot.id];
  const z = 10 + Math.round(spot.y) + 1;
  const look = p ? cropLook(p, spot.scale) : null;
  const def = look ? sprite(look.id) : null;
  const r = def ? placeRect(def, 'bottom', spot.x, spot.y, look!.scale) : null;
  const name = p ? gardenSeed(p.crop)?.name : '';
  return (
    <>
      <div className="abs" style={{ left: spot.x - 26, top: spot.y - 9, width: 52, height: 18, borderRadius: '50%', background: '#8A5734', border: '2.5px solid var(--ink)', zIndex: z - 1, boxShadow: highlight ? '0 0 0 4px var(--butter)' : undefined }} />
      {def && <Sprite def={def} anchor="bottom" x={spot.x} y={spot.y} scale={look!.scale} style={{ zIndex: z }} />}
      {p?.needsWater && (
        <div className="bubble abs" style={{ left: spot.x - 18, top: (r?.top ?? spot.y - 40) - 42, zIndex: 650, padding: '2px 6px' }}>
          <Icon id="dew" size={20} />
        </div>
      )}
      {p?.ready && (
        <div className="bubble abs" style={{ left: spot.x - 50, top: (r?.top ?? spot.y - 40) - 40, zIndex: 650, whiteSpace: 'nowrap', fontSize: 13, padding: '3px 8px' }}>
          <Icon id="basket" size={16} /> {name} ready!
        </div>
      )}
      <button
        className="abs"
        aria-label={`Plot ${spot.id}${p ? `: ${name}` : ': empty'}`}
        onClick={onTap}
        style={{ left: hit[0], top: Math.min(spot.y - 60, r?.top ?? spot.y), width: hit[1] - hit[0], height: Math.max(70, spot.y - (r?.top ?? spot.y) + 12), background: 'none', border: 'none', zIndex: 660, cursor: 'pointer' }}
      />
    </>
  );
}

function PlantSheet({ plotId, onClose }: { plotId: string; onClose: () => void }) {
  const s = useGame();
  const nav = useNav();
  const packets = GARDEN_SEEDS.filter((g) => (s.inventory.gardenSeeds[gardenSeedPacketId(g.id)] ?? 0) > 0);
  return (
    <Sheet onClose={onClose} title="Plant a seed">
      {packets.length === 0 ? (
        <div style={{ textAlign: 'center' }}>
          <p className="muted">No seed packets yet. Bramble &amp; Co. sells them under Plants › Garden seeds.</p>
          <button className="btn primary" onClick={() => nav.go({ name: 'shop', tab: 'plants' })}>
            Buy garden seeds
          </button>
        </div>
      ) : (
        <div className="row" style={{ gap: 10 }}>
          {packets.map((g) => (
            <button
              key={g.id}
              className="panel grow"
              style={{ padding: 10, cursor: 'pointer' }}
              onClick={() => {
                const err = run(plant, plotId, g.id);
                if (err) toast(err);
                else {
                  toast(`Planted ${g.name}. Give it some water!`);
                  onClose();
                }
              }}
            >
              <SpriteFit id={g.sprites.ready} w={70} h={70} />
              <div className="display" style={{ fontSize: 16 }}>
                {g.name}
              </div>
              <div className="small muted">×{s.inventory.gardenSeeds[gardenSeedPacketId(g.id)]}</div>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

function PlotInfo({ plotId, onClose }: { plotId: string; onClose: () => void }) {
  const s = useGame();
  const p = s.garden.plots[plotId];
  const [sure, setSure] = useState(false);
  if (!p) return null;
  const def = gardenSeed(p.crop)!;
  const left = growMs(p.crop, p.phase) - p.grownMs;
  return (
    <Sheet onClose={onClose} title={def.name}>
      <p style={{ marginTop: 0 }}>
        {p.ready ? 'Ready to harvest!' : p.needsWater ? 'Thirsty: growth is paused until it’s watered.' : `Growing nicely. Ready in about ${formatDuration(left)}.`}
      </p>
      {!sure ? (
        <button className="btn" onClick={() => setSure(true)}>
          Dig it up…
        </button>
      ) : (
        <div className="row">
          <span className="grow">Dig up the {def.name.toLowerCase()}? The seed is lost.</span>
          <button
            className="btn sm"
            onClick={() => {
              run(digUp, plotId);
              onClose();
            }}
          >
            Dig up
          </button>
        </div>
      )}
    </Sheet>
  );
}

function GardenMenu({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const nav = useNav();
  return (
    <Sheet onClose={onClose} title="Garden tasks">
      {s.garden.tasks.map((t) => {
        const def = GARDEN_TASKS.find((d) => d.id === t.id)!;
        return (
          <div key={t.id} className="row" style={{ marginBottom: 8, fontWeight: 700 }}>
            <span style={{ width: 24, height: 24, border: '2.5px solid var(--ink)', borderRadius: 6, background: t.done ? 'var(--leaf)' : 'transparent', display: 'grid', placeItems: 'center', color: '#fff' }}>{t.done ? '✓' : ''}</span>
            <span className="grow" style={{ textDecoration: t.done ? 'line-through' : undefined }}>
              {def.text}
            </span>
            <span className="small muted">
              {Math.min(t.progress, def.target)}/{def.target} · +10 seeds
            </span>
          </div>
        );
      })}
      <p className="small muted">New tasks every day. Garden work costs no Energy.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button className="btn" onClick={() => nav.go({ name: 'map' })}>
          <Icon id="map" size={24} /> Map
        </button>
        <button className="btn" onClick={() => nav.go({ name: 'journal' })}>
          <Icon id="book" size={24} /> Journal
        </button>
        <button className="btn" onClick={() => nav.go({ name: 'shop', tab: 'plants' })}>
          <Icon id="bag" size={24} /> Shop
        </button>
        <button className="btn" onClick={() => comingSoon('Settings')}>
          <Icon id="gear" size={24} /> Settings
        </button>
      </div>
    </Sheet>
  );
}

export { veggiePlotIds, slotZ };
