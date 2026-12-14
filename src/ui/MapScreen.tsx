import { GAMES, gardenSeed, PLACES, type Place } from '../data';
import { clock } from '../game/clock';
import { formatHour, localHour } from '../game/time';
import type { GameState } from '../game/types';
import { useGame } from '../store';
import { Band, comingSoon, Icon, Sprite, toast, useLayout, useNav, useSceneBg } from './kit';
import { DESIGN_H } from './layout';
import { plotSpots } from './Garden';

const MAP_X = 25;
const MAP_Y = 112;

/** Place names that say "Pip's" use the pet's chosen name instead. */
export function placeName(s: GameState, p: Place): string {
  return p.name.replace(/^Pip's /, `${s.pip.name}'s `);
}

export function placeUnlocked(s: GameState, p: Place): boolean {
  return !p.unlockLevel || s.level >= p.unlockLevel;
}

/** What's on today: timed games, open daily tasks and ready crops. */
export function todayList(s: GameState, now: number): string[] {
  const out: string[] = [];
  for (const g of GAMES) {
    const p = PLACES.find((x) => x.id === g.place)!;
    if (!placeUnlocked(s, p)) continue;
    if (g.locks.fromHour != null) out.push(localHour(now) < g.locks.fromHour ? `${g.name} at ${formatHour(g.locks.fromHour)}` : `${g.name}: on now`);
    if (g.locks.months && g.locks.months.includes(new Date(now).getMonth() + 1)) out.push(`${g.name}: winter fun`);
  }
  for (const p of PLACES) {
    if (!p.dailyTask || !placeUnlocked(s, p) || s.places.taskDone[p.id]) continue;
    out.push(`${p.dailyTask.text} at ${p.name}`);
  }
  for (const spot of plotSpots(s)) {
    const plot = s.garden.plots[spot.id];
    if (plot?.ready) out.push(`${gardenSeed(plot.crop)?.name} ready in the garden`);
    else if (plot?.needsWater) out.push(`Water the ${gardenSeed(plot.crop)?.name.toLowerCase()}`);
  }
  return out;
}

export function nextStop(s: GameState): Place {
  const open = PLACES.filter((p) => p.id !== 'pot-house' && placeUnlocked(s, p));
  return open.find((p) => !s.places.visited.includes(p.id)) ?? open.find((p) => p.dailyTask && !s.places.taskDone[p.id]) ?? open[0];
}

export function MapScreen() {
  const s = useGame();
  const nav = useNav();
  useSceneBg(null, '#FBF6EA');
  // On a short screen the page scrolls under the Next stop bar, which stays put.
  const lay = useLayout();
  const now = clock.now();
  const visited = PLACES.filter((p) => s.places.visited.includes(p.id)).length;
  const today = todayList(s, now);
  const next = nextStop(s);
  const open = (p: Place) => {
    if (p.opens === 'garden') return nav.go({ name: 'garden' });
    if (!placeUnlocked(s, p)) toast(`${p.name} opens at Lv ${p.unlockLevel}. Here’s a peek!`);
    nav.go({ name: 'place', id: p.id });
  };
  return (
    <div className="screen dots" style={{ background: '#FBF6EA' }}>
      <div className="abs scroll" style={{ inset: 0 }}>
      {/* The page keeps the design's height (less the status-bar room); a short screen scrolls it. */}
      <div style={{ position: 'relative', height: DESIGN_H + lay.top, overflow: 'hidden' }}>
      {/* Notebook margin and spiral */}
      <div className="abs" style={{ left: 16, top: 0, bottom: 0, width: 2, background: '#F2A7A0' }} />
      <Band dy={lay.top}>
      {Array.from({ length: 28 }, (_, i) => (
        <div key={i} className="abs" style={{ left: -6, top: 22 + i * 30, width: 18, height: 9, borderRadius: 6, border: '2.5px solid var(--ink)', background: '#C9BFB0' }} />
      ))}
      <button className="btn square abs" style={{ left: 22, top: 50 }} onClick={nav.back} aria-label="Back">
        ‹
      </button>
      {/* The title spans the page, so it lets taps through to the buttons either side. */}
      <h1 className="h1 abs" style={{ left: 0, right: 0, top: 56, pointerEvents: 'none', textAlign: 'center', textDecoration: 'underline', textDecorationColor: 'var(--berry)', textUnderlineOffset: 6 }}>
        {s.pip.name}'s map
      </h1>
      <button className="btn square abs" style={{ right: 12, top: 50 }} onClick={() => comingSoon('Map notes')} aria-label="Notes">
        <Icon id="pencil" size={26} />
      </button>

      <div className="abs" style={{ left: MAP_X - 6, top: MAP_Y - 6, width: 352, height: 384, background: '#F5EEDD', border: '2px solid #E2D6BE', transform: 'rotate(-0.6deg)', boxShadow: '0 4px 8px rgba(0,0,0,.08)' }} />
      <Sprite id="scene.map" anchor="origin" x={MAP_X} y={MAP_Y} />
      <div className="abs" style={{ left: 4, top: MAP_Y - 14, width: 70, height: 22, background: 'rgba(244,154,176,.6)', transform: 'rotate(-28deg)' }} />
      <div className="abs" style={{ right: 6, top: MAP_Y - 10, width: 70, height: 22, background: 'rgba(143,198,203,.6)', transform: 'rotate(28deg)' }} />
      {PLACES.map((p) => (
        <button
          key={p.id}
          className="abs"
          aria-label={placeName(s, p)}
          onClick={() => open(p)}
          style={{ left: MAP_X + p.sticker.x - p.sticker.r, top: MAP_Y + p.sticker.y - p.sticker.r, width: p.sticker.r * 2, height: p.sticker.r * 2, borderRadius: '50%', background: 'none', border: 'none', cursor: 'pointer' }}
        />
      ))}

      <div className="abs panel" style={{ left: 24, top: 506, width: 196, height: 246, padding: '10px 12px' }}>
        <div className="h2" style={{ fontSize: 18 }}>
          Places I’ve been
        </div>
        {PLACES.map((p) => {
          const been = s.places.visited.includes(p.id);
          const locked = !placeUnlocked(s, p);
          return (
            <button key={p.id} onClick={() => open(p)} className="row" style={{ gap: 6, marginTop: 5, fontSize: 14, fontWeight: 700, background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', width: '100%' }}>
              {locked ? (
                <Icon id="lock" size={18} />
              ) : (
                <span style={{ width: 18, height: 18, border: '2px solid var(--ink)', borderRadius: 5, background: been ? 'var(--sage)' : 'transparent', fontSize: 12, display: 'grid', placeItems: 'center', flex: 'none' }}>{been ? '✓' : ''}</span>
              )}
              <span style={{ textDecoration: been ? 'line-through' : undefined }}>
                {placeName(s, p)}
                {locked && <span className="muted small"> · Lv {p.unlockLevel}</span>}
              </span>
            </button>
          );
        })}
        <div className="abs display" style={{ right: -12, top: -16, width: 52, height: 52, borderRadius: '50%', border: '2.5px dashed var(--badge)', color: 'var(--badge)', background: '#FBF6EA', display: 'grid', placeItems: 'center', transform: 'rotate(12deg)', fontSize: 17 }}>
          {visited}/{PLACES.length}
        </div>
      </div>

      <div className="abs" style={{ left: 232, top: 516, width: 146, height: 236, background: '#FBE9A6', padding: '10px 10px', boxShadow: '0 4px 8px rgba(0,0,0,.12)', transform: 'rotate(1.2deg)', overflow: 'hidden' }}>
        <div className="h2" style={{ fontSize: 18 }}>
          Today
        </div>
        <ul style={{ margin: '4px 0 0', paddingLeft: 16, fontSize: 13, fontWeight: 700, lineHeight: '16px' }}>
          {today.slice(0, 6).map((x) => (
            <li key={x} style={{ marginBottom: 5 }}>
              {x}
            </li>
          ))}
          {today.length > 6 && <li className="muted">+{today.length - 6} more</li>}
          {today.length === 0 && <li>A quiet day. Lovely.</li>}
        </ul>
      </div>
      </Band>
      </div>
      </div>

      <div className="abs row" style={{ left: 22, right: 22, top: 770 + lay.low, height: 60, background: 'var(--ink)', color: 'var(--cream)', borderRadius: 20, padding: '0 8px 0 16px' }}>
        <div className="grow">
          <div className="label" style={{ opacity: 0.7, fontSize: 11 }}>
            Next stop
          </div>
          <div className="display" style={{ fontSize: 19 }}>
            {next.name}
          </div>
        </div>
        <button className="btn primary sm" style={{ height: 44 }} onClick={() => nav.go({ name: 'place', id: next.id })}>
          <Icon id="paw" size={20} /> Walk there
        </button>
      </div>
    </div>
  );
}
