import { useState } from 'react';
import { food, GARDEN_SEEDS, GARDEN_TASKS, gardenSeed, gardenSeedPacketId, SLOTS } from '../data';
import { digUp, harvest, plant, plotProgress, water } from '../game/actions';
import { splitVeggiePlot, thingOfKind, veggiePlotPos } from '../game/decor';
import { growMs } from '../game/sim';
import { formatDuration } from '../game/time';
import type { GameState, Plot } from '../game/types';
import { getState, run, useGame } from '../store';
import { sprite } from '../sprites';
import { Band, comingSoon, Icon, lookOf, PipSprite, placeRect, PotMenuButton, Sheet, SideTab, Sprite, SpriteFit, toast, useLayout, useNav } from './kit';
import { NamePlate, NightLight, Sky, useGardenBg, useSky } from './GardenSky';
import { DecorateLayer, PickedSprites, PlacedItems, thingDepth, usePlaceOnArrival, Z_DRAGGING, zOf, type Layered, type Picked } from './Placed';
import { Currencies, IconButtons, NameCard } from './TopBar';

type Tool = 'water' | 'plant' | 'harvest' | null;

/** A plot's spot. `soil` is the width of the soil patch drawn under it (0 on a veggie bed, which is soil
 *  already). `z` is the crop's paint order in the scene layer (its soil is just below); veggie-bed
 *  crops are drawn just in front of their bed. `onBed` plots move and layer with their bed. */
type Spot = { id: string; x: number; y: number; scale: number; soil: number; z: number; onBed: boolean };

/** Every plot in the garden: the starter plots plus two per placed veggie bed. A veggie bed being
 *  moved in Decorate (`picked`) takes its plots with it. */
export function plotSpots(s: GameState, picked?: Picked | null): Spot[] {
  const spots: Spot[] = [];
  for (const id of Object.keys(s.garden.plots)) {
    const slot = SLOTS.garden[id];
    if (slot) {
      spots.push({ id, x: slot.x, y: slot.y, scale: slot.scale, soil: slot.soil ?? 40, z: zOf(slot.y) + 1, onBed: false });
      continue;
    }
    const v = splitVeggiePlot(id);
    const bed = v && (picked?.uid === v.uid ? picked : s.placed.garden.find((t) => t.uid === v.uid));
    const pos = bed && veggiePlotPos(bed.x, bed.y, v.i);
    const bedZ = bed && (bed === picked && picked.dragging ? Z_DRAGGING : zOf(thingDepth('garden', bed)));
    if (bed && pos) spots.push({ id, x: pos[0], y: pos[1], scale: 0.6, soil: 0, z: bedZ! + 1, onBed: true });
  }
  return spots;
}

export function cropSpriteId(p: Plot): string {
  const def = gardenSeed(p.crop)!;
  if (p.ready) return def.sprites.ready;
  if (p.phase === 'regrow') return def.sprites.growing;
  return plotProgress(p) < 0.5 ? def.sprites.sprout : def.sprites.growing;
}

type CropLook = { id: string; scale: number } | { seedling: 'sprout' | 'growing'; crop: string; scale: number };

/**
 * What to draw for a crop. While the sprout or growing art is still a placeholder: a sprout borrows
 * the growing art drawn smaller if that exists, a regrowing apple tree shows the tree, and otherwise
 * a drawn seedling stands in. Dropping the placeholder flag shows the real art with no code change.
 */
function cropLook(p: Plot, scale: number): CropLook {
  const id = cropSpriteId(p);
  const def = gardenSeed(p.crop)!;
  if (!sprite(id).placeholder || id === def.sprites.ready) return { id, scale };
  if (id === def.sprites.sprout && !sprite(def.sprites.growing).placeholder) return { id: def.sprites.growing, scale: scale * 0.55 };
  if (p.phase === 'regrow') return { id: def.sprites.ready, scale };
  return { seedling: id === def.sprites.sprout ? 'sprout' : 'growing', crop: p.crop, scale };
}

/** Seedling stand-in, in a 60 × 80 box whose bottom-centre is the plot. */
const SEEDLING = { w: 60, h: 80 };
function seedlingSize(look: { seedling: 'sprout' | 'growing'; scale: number }) {
  const k = look.scale * (look.seedling === 'sprout' ? 0.6 : 1);
  return { w: SEEDLING.w * k, h: SEEDLING.h * k };
}

const LEAF = 'M0,0 C-7,-6 -7,-13 0,-16 C7,-13 7,-6 0,0Z';

function Seedling({ look, x, y, z }: { look: { seedling: 'sprout' | 'growing'; crop: string; scale: number }; x: number; y: number; z: number }) {
  const { w, h } = seedlingSize(look);
  const tree = look.crop === 'apple-tree';
  const bud = look.crop === 'sunflower' ? '#F4C95D' : look.crop === 'flower-bush' ? '#F49AB0' : null;
  const growing = look.seedling === 'growing';
  const top = growing ? 22 : 50;
  // Leaves along the stem: [y, angle, size]
  const leaves: [number, number, number][] = growing
    ? [[66, -62, 1.15], [62, 62, 1.15], [48, -50, 1], [44, 52, 1], [32, -40, 0.85], [29, 40, 0.85]]
    : [[60, -55, 1.1], [57, 55, 1.1]];
  return (
    <svg className="abs" viewBox={`0 0 ${SEEDLING.w} ${SEEDLING.h}`} width={w} height={h} style={{ left: x - w / 2, top: y - h, zIndex: z, overflow: 'visible', pointerEvents: 'none' }} aria-hidden>
      <path d={`M30,78 C30,64 ${tree ? 31 : 29},${top + 14} 30,${top}`} fill="none" stroke="#5A3B2B" strokeWidth={tree ? 7 : 6} strokeLinecap="round" />
      <path d={`M30,78 C30,64 ${tree ? 31 : 29},${top + 14} 30,${top}`} fill="none" stroke={tree ? '#A86F43' : '#8DB06A'} strokeWidth={tree ? 3.6 : 2.8} strokeLinecap="round" />
      {leaves.map(([ly, a, sc], i) => (
        <g key={i} transform={`translate(30 ${ly}) rotate(${a}) scale(${sc})`}>
          <path d={LEAF} fill={i % 2 ? '#8DB06A' : '#7E9F5C'} stroke="#5A3B2B" strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M0,-3 V-12" stroke="#5E7F45" strokeWidth={1.2} strokeLinecap="round" />
        </g>
      ))}
      {growing && tree && (
        <g transform={`translate(30 ${top + 2})`}>
          <path d={LEAF} transform="rotate(-25) scale(1.1)" fill="#8DB06A" stroke="#5A3B2B" strokeWidth={1.8} strokeLinejoin="round" />
          <path d={LEAF} transform="rotate(25) scale(1.1)" fill="#7E9F5C" stroke="#5A3B2B" strokeWidth={1.8} strokeLinejoin="round" />
        </g>
      )}
      {growing && bud && (
        <g transform={`translate(30 ${top})`}>
          <ellipse cx={0} cy={-4} rx={6} ry={7} fill="#8DB06A" stroke="#5A3B2B" strokeWidth={1.8} />
          <path d="M-3,-9 C-2,-13 2,-13 3,-9" fill={bud} stroke="#5A3B2B" strokeWidth={1.6} strokeLinejoin="round" />
        </g>
      )}
      {!growing && <path d={LEAF} transform={`translate(30 ${top + 2}) scale(.7)`} fill="#9CC072" stroke="#5A3B2B" strokeWidth={1.8} strokeLinejoin="round" />}
    </svg>
  );
}

/** A mound of dug soil. The crop's bottom-centre (x, y) sits in its upper middle. */
function SoilPatch({ x, y, w, empty, z }: { x: number; y: number; w: number; empty: boolean; z: number }) {
  const h = w * 0.44;
  return (
    <svg className="abs" viewBox="0 0 100 44" width={w} height={h} style={{ left: x - w / 2, top: y - h * 0.58, zIndex: z, overflow: 'visible', pointerEvents: 'none' }} aria-hidden>
      <ellipse cx={50} cy={39} rx={50} ry={6} fill="#5A3B2B" opacity={0.15} />
      {/* Clumpy mound, with a cel-shaded lower band like the rest of the art */}
      <path d="M4,31 C2,22 10,16 18,15 C22,9 32,7 39,11 C45,5 57,5 62,10 C69,7 79,9 83,15 C91,16 98,22 96,31 C95,37 80,40 50,40 C20,40 5,37 4,31Z" fill="#9A6440" />
      <path d="M5,30 C22,36 78,36 95,29 C95,36 80,39.5 50,39.5 C20,39.5 6,37 5,30Z" fill="#7A4B2C" />
      <path d="M4,31 C2,22 10,16 18,15 C22,9 32,7 39,11 C45,5 57,5 62,10 C69,7 79,9 83,15 C91,16 98,22 96,31 C95,37 80,40 50,40 C20,40 5,37 4,31Z" fill="none" stroke="#5A3B2B" strokeWidth={2.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <path d="M20,19 C24,15.5 30,15 34,17 M44,12.5 C48,9.5 54,9.5 58,11.5 M67,15 C71,12.5 76,13 79,16" fill="none" stroke="#C0915F" strokeWidth={2.6} strokeLinecap="round" />
      <g fill="#6E4428">
        <circle cx={27} cy={26} r={1.7} />
        <circle cx={41} cy={30} r={1.5} />
        <circle cx={66} cy={27} r={1.7} />
        <circle cx={78} cy={23} r={1.4} />
        <circle cx={56} cy={32} r={1.4} />
      </g>
      <g fill="#F1E4CB" stroke="#5A3B2B" strokeWidth={0.8}>
        <circle cx={14} cy={27} r={2} />
        <circle cx={87} cy={28} r={1.7} />
      </g>
      {empty && (
        <>
          <ellipse cx={50} cy={22} rx={8} ry={3.6} fill="#5E3A22" />
          <path d="M43,21 C46,18.6 54,18.6 57,21" fill="none" stroke="#C0915F" strokeWidth={1.6} strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

const clampX = (x: number, half: number) => Math.min(390 - 6 - half, Math.max(6 + half, x));

export function GardenScreen() {
  const s = useGame();
  const nav = useNav();
  const sky = useSky();
  useGardenBg(sky);
  const [tool, setTool] = useState<Tool>(null);
  const [decorating, setDecorating] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const startDecorating = () => {
    setTool(null);
    setDecorating(true);
  };
  usePlaceOnArrival('garden', startDecorating, setPicked);
  const [planting, setPlanting] = useState<string | null>(null);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const spots = plotSpots(s, picked);
  const mailbox = thingOfKind(s, 'garden', 'mailbox');
  const needWater = spots.filter((p) => s.garden.plots[p.id]?.needsWater).length;
  const ready = spots.filter((p) => s.garden.plots[p.id]?.ready).length;
  const doneTasks = s.garden.tasks.filter((t) => t.done).length;
  const pipSlot = SLOTS.garden.pip;
  const pipDepth = pipSlot.y + 196 * pipSlot.scale;
  // On a short screen the garden keeps most of the Pot House in view; the far end of the lawn
  // goes under the dock.
  const lay = useLayout(GARDEN_SCENE_K);
  // What a picked item can be layered against besides other decor: Pip and the starter plots' crops.
  const layered: Layered[] = [
    { d: pipDepth, box: { left: pipSlot.x + 30 * pipSlot.scale, top: pipSlot.y + 42 * pipSlot.scale, width: 140 * pipSlot.scale, height: 168 * pipSlot.scale } },
    ...spots.filter((sp) => !sp.onBed).map((sp) => ({ d: sp.y, box: plotBox(s, sp) })),
  ];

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
      <Band dy={lay.scene}>
      <Sky sky={sky} />
      <Sprite id="scene.garden" anchor="origin" x={0} y={0} />
      <NamePlate name={s.pip.name} />
      {/* Everything in the garden's scene, layered by depth; the interface paints above it. */}
      <div className="scene-layer">
        <PlacedItems area="garden" hide={picked?.uid} />
        {spots.map((spot) => (
          <PlotScene key={spot.id} s={s} spot={spot} />
        ))}
        <div className="pip idle abs" style={{ left: pipSlot.x, top: pipSlot.y, width: 200 * pipSlot.scale, height: 210 * pipSlot.scale, zIndex: zOf(pipDepth) }}>
          <PipSprite look={lookOf(s)} pose={s.sleep.asleep ? 'sleep' : s.poorly.is ? 'poorly' : 'stand'} width={200 * pipSlot.scale} />
        </div>
        <PickedSprites area="garden" picked={decorating ? picked : null} />
        <MailboxButterfly s={s} picked={decorating ? picked : null} />
      </div>
      <NightLight sky={sky} sceneUrl={sprite('scene.garden').url} />
      {spots.map((spot) => (
        <PlotOverlay key={spot.id} s={s} spot={spot} hit={hitSpan(spot, spots)} onTap={() => !decorating && tapPlot(spot.id)} ring={!decorating && toolFits(tool, s.garden.plots[spot.id])} />
      ))}
      {/* The mailbox: letters aren't in this build. */}
      {mailbox && !decorating && (
        <button
          className="abs"
          aria-label="Mailbox"
          onClick={() => comingSoon('Letters')}
          style={{ ...mailboxHit(mailbox.x, mailbox.y), background: 'none', border: 'none', zIndex: 640, cursor: 'pointer' }}
        />
      )}
      </Band>

      {decorating ? (
        <DecorateLayer
          area="garden"
          picked={picked}
          setPicked={setPicked}
          others={layered}
          sceneDy={lay.scene}
          onDone={() => {
            setPicked(null);
            setDecorating(false);
          }}
        />
      ) : (
        <>
          <Band dy={lay.top}>
            <NameCard />
            <Currencies />
            <button className="abs pill" style={{ left: 12, top: 116, height: 40, zIndex: 700 }} onClick={() => setTasksOpen(true)}>
              <Icon id="clipboard" size={20} /> Garden tasks · {doneTasks}/{s.garden.tasks.length}
            </button>
            <IconButtons gift={false} />
          </Band>
          <Band dy={lay.mid}>
            <SideTab side="left" top={500} height={110} label="Home" icon="home" zIndex={700} onClick={() => nav.go({ name: 'home' })} />
            <SideTab side="right" top={470} height={147} label="Decorate" icon="brush" zIndex={700} onClick={startDecorating} />
          </Band>
          <Band dy={lay.bottom}>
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
            <PotMenuButton onClick={() => setTasksOpen(true)} />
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
          </Band>
        </>
      )}
      {planting && <PlantSheet plotId={planting} onClose={() => setPlanting(null)} />}
      {tasksOpen && <GardenMenu onClose={() => setTasksOpen(false)} />}
      {info && <PlotInfo plotId={info} onClose={() => setInfo(null)} />}
    </div>
  );
}

/** Which end of the garden stays in view on a short screen (see useLayout): mostly the top, so the
 *  Pot House's roof stays clear of the top bar. */
const GARDEN_SCENE_K = 0.35;

/** The mailbox's tap area: its drawing, less the empty corners of the sprite box. */
function mailboxHit(x: number, y: number) {
  const r = placeRect(sprite('item.mailbox'), 'bottom', x, y, SLOTS.garden.mailbox?.scale ?? 1);
  return { left: r.left + r.width * 0.12, top: r.top, width: r.width * 0.72, height: r.height };
}

/** The yellow butterfly, flitting just above the mailbox wherever it's placed (and following it in Decorate). */
function MailboxButterfly({ s, picked }: { s: GameState; picked: Picked | null }) {
  const placed = thingOfKind(s, 'garden', 'mailbox');
  if (!placed) return null;
  const mb = picked && picked.uid === placed.uid ? picked : placed;
  const def = sprite('garden.butterfly-yellow');
  const k = 0.9;
  const [vx, vy, vw, vh] = def.viewBox;
  // Centre about 14 px right of the post and 104 px above its foot: over the right half of the box, a little above it.
  const cx = mb.x + 14;
  const cy = mb.y - 104;
  const z = picked && picked.uid === placed.uid && picked.dragging ? Z_DRAGGING + 1 : zOf(thingDepth('garden', mb)) + 2;
  return (
    <div className="butterfly" style={{ left: cx + vx * k, top: cy + vy * k, width: vw * k, height: vh * k, zIndex: z, transform: 'rotate(24deg)' }} aria-hidden>
      <img src={def.url} alt="" draggable={false} width={vw * k} height={vh * k} />
    </div>
  );
}

/** Whether the chosen tool can be used on a plot, so it gets a ring. */
function toolFits(tool: Tool, p: Plot | null | undefined): boolean {
  if (tool === 'plant') return !p;
  if (tool === 'water') return !!p?.needsWater;
  if (tool === 'harvest') return !!p?.ready;
  return false;
}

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

/** Where a plot's crop is drawn, or null if it's empty. */
function cropRect(s: GameState, spot: Spot): { left: number; top: number; width: number; height: number } | null {
  const p = s.garden.plots[spot.id];
  const look = p ? cropLook(p, spot.scale) : null;
  if (!look) return null;
  if ('id' in look) return placeRect(sprite(look.id), 'bottom', spot.x, spot.y, look.scale);
  const { w, h } = seedlingSize(look);
  return { left: spot.x - w / 2, top: spot.y - h, width: w, height: h };
}

/** A plot's picture box (crop and soil), for layering decor against it. */
function plotBox(s: GameState, spot: Spot) {
  const soilH = spot.soil * 0.44;
  const soil = { left: spot.x - spot.soil / 2, top: spot.y - soilH * 0.58, width: spot.soil, height: soilH };
  const c = cropRect(s, spot);
  if (!c) return soil;
  const left = Math.min(c.left, soil.left);
  const top = Math.min(c.top, soil.top);
  return { left, top, width: Math.max(c.left + c.width, soil.left + soil.width) - left, height: Math.max(c.top + c.height, soil.top + soil.height) - top };
}

/** A plot's soil and crop, drawn in the scene layer. */
function PlotScene({ s, spot }: { s: GameState; spot: Spot }) {
  const p = s.garden.plots[spot.id];
  const look = p ? cropLook(p, spot.scale) : null;
  return (
    <>
      {spot.soil > 0 && <SoilPatch x={spot.x} y={spot.y} w={spot.soil} empty={!p} z={spot.z - 1} />}
      {look && 'id' in look && <Sprite id={look.id} anchor="bottom" x={spot.x} y={spot.y} scale={look.scale} style={{ zIndex: spot.z }} />}
      {look && 'seedling' in look && <Seedling look={look} x={spot.x} y={spot.y} z={spot.z} />}
    </>
  );
}

/** A plot's tool ring, bubbles and tap area, drawn above the scene. */
function PlotOverlay({ s, spot, hit, onTap, ring }: { s: GameState; spot: Spot; hit: [number, number]; onTap: () => void; ring: boolean }) {
  const p = s.garden.plots[spot.id];
  const r = cropRect(s, spot);
  const name = p ? gardenSeed(p.crop)?.name : '';
  const ringW = (spot.soil || 32) + 6;
  const ringH = ringW * 0.5;
  return (
    <>
      {ring && <div className="plot-ring" style={{ left: spot.x - ringW / 2, top: spot.y - ringH * 0.6, width: ringW, height: ringH }} />}
      {p?.needsWater && (
        <div className="bubble abs" style={{ left: clampX(spot.x, 18) - 18, top: (r?.top ?? spot.y - 40) - 42, zIndex: 650, padding: '2px 6px' }}>
          <Icon id="dew" size={20} />
        </div>
      )}
      {p?.ready && (
        <div className="bubble abs" style={{ left: clampX(spot.x, 68), transform: 'translateX(-50%)', top: (r?.top ?? spot.y - 40) - 40, zIndex: 650, whiteSpace: 'nowrap', fontSize: 13, padding: '3px 8px' }}>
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


