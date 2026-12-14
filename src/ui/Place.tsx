import { useEffect } from 'react';
import { friend, game, place, SLOTS, type Game } from '../data';
import { gameLock, gameSeeds, visitPlace } from '../game/actions';
import { clock } from '../game/clock';
import { timeOfDay } from '../game/time';
import { run, t, useGame } from '../store';
import { Band, comingSoon, Icon, lookOf, PipSprite, SeedAmount, Sprite, SpriteFit, toast, useLayout, useNav, useSceneBg } from './kit';
import { placeUnlocked } from './MapScreen';
import type { GameState } from '../game/types';

const CARE_ICON: Record<string, string> = { affection: 'heart', appetite: 'apple', rest: 'moon' };

export function PlaceScreen({ id }: { id: string }) {
  const s = useGame();
  const nav = useNav();
  const p = place(id)!;
  useSceneBg(p.scene);
  // On a short screen the games panel keeps its full height, and the scene rises with it so Pip and
  // the host stay in view above it; the sky goes under the header.
  const lay = useLayout();
  const unlocked = placeUnlocked(s, p);
  useEffect(() => {
    if (unlocked) run(visitPlace, id);
  }, [id, unlocked]);
  const now = clock.now();
  const pipSlot = SLOTS.places[id]?.pip;
  const task = p.dailyTask;
  const prog = s.places.taskProgress[id] ?? 0;
  const lines = Object.entries(p.hostLines);
  return (
    <div className="screen">
      <Band dy={lay.low}>
      {p.scene && <Sprite id={p.scene} anchor="origin" x={0} y={0} />}
      {pipSlot && (
        <div className={`pip ${s.sleep.asleep ? '' : 'idle'} abs`} style={{ left: pipSlot.x, top: pipSlot.y, width: 200 * pipSlot.scale, height: 210 * pipSlot.scale }}>
          <PipSprite look={lookOf(s)} pose={s.sleep.asleep ? 'sleep' : s.poorly.is ? 'poorly' : 'stand'} width={200 * pipSlot.scale} />
        </div>
      )}
      {lines.map(([who, line], i) => {
        const isPip = who === 'pip';
        const name = isPip ? s.pip.name : friend(who)?.name ?? who;
        const two = lines.length > 1;
        const style = isPip && pipSlot
          ? { left: Math.max(12, pipSlot.x - 40), top: pipSlot.y - 70 }
          : two
            ? { left: i === 0 ? 14 : 200, top: i === 0 ? 362 : 374 }
            : { left: 24, top: 350 };
        return (
          <div key={who} className="bubble abs" style={{ ...style, maxWidth: two ? 176 : 250, zIndex: 5 }}>
            <div className="small" style={{ color: 'var(--bark)', fontWeight: 800 }}>
              {name}
            </div>
            <div style={{ fontSize: 15 }}>{t(line)}</div>
          </div>
        );
      })}
      </Band>

      <Band dy={lay.top}>
      <button className="btn abs" style={{ left: 12, top: 52, height: 48, zIndex: 10 }} onClick={() => nav.go({ name: 'map' })}>
        ‹ Map
      </button>
      <div className="abs panel" style={{ left: 104, right: 112, top: 50, height: 52, textAlign: 'center', borderRadius: 18, zIndex: 10 }}>
        <div className="display" style={{ fontSize: 18, lineHeight: '24px', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {p.name}
        </div>
        <div className="small" style={{ fontWeight: 800, color: 'var(--bark)' }}>
          {timeOfDay(now)}
          {p.mood ? ` · ${p.mood}` : ''}
        </div>
      </div>
      <div className="abs pill" style={{ right: 12, top: 56, height: 40, zIndex: 10 }}>
        <SeedAmount n={s.seeds} />
      </div>

      {task && (
        <div className="abs panel row" style={{ left: 12, top: 114, width: 196, padding: '6px 10px', borderRadius: 999, zIndex: 10 }}>
          <span style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--butter)', border: '2px solid var(--ink)', display: 'grid', placeItems: 'center', flex: 'none' }}>
            <Icon id="star" size={18} />
          </span>
          <div className="grow" style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.text}</div>
            <div className="row" style={{ gap: 4 }}>
              <div className="bar grow" style={{ height: 8 }}>
                <div style={{ width: `${(prog / task.target) * 100}%`, background: 'var(--leaf)' }} />
              </div>
              <span className="small" style={{ fontWeight: 800 }}>
                {s.places.taskDone[id] ? '✓' : `${prog}/${task.target}`}
              </span>
            </div>
          </div>
        </div>
      )}
      <div className="abs row" style={{ right: 12, top: 114, gap: 8, zIndex: 10 }}>
        {p.shopButton && (
          <button className="btn" style={{ height: 48 }} onClick={() => nav.go({ name: 'shop' })}>
            <Icon id="bag" size={22} /> Shop
          </button>
        )}
        <button className="btn icon" style={{ width: 48, height: 48 }} onClick={() => comingSoon('Photos')} aria-label="Photo">
          <Icon id="camera" size={26} />
        </button>
      </div>
      </Band>

      <GamesPanel s={s} games={p.games.map((g) => game(g)!)} unlocked={unlocked} top={572 + lay.low} />
    </div>
  );
}

function GamesPanel({ s, games, unlocked, top }: { s: GameState; games: Game[]; unlocked: boolean; top: number }) {
  const nav = useNav();
  const now = clock.now();
  return (
    <div className="abs" style={{ left: 0, right: 0, top, bottom: 0, background: 'var(--cream)', borderTop: '2.5px solid var(--ink)', borderRadius: '28px 28px 0 0', zIndex: 10, padding: '10px 0 0' }}>
      <div className="grab" style={{ width: 48, height: 5, borderRadius: 3, background: 'var(--parchment)', margin: '0 auto 6px' }} />
      <div className="row" style={{ padding: '0 18px' }}>
        <span className="h2 grow">Games here</span>
        <span className="small" style={{ fontWeight: 800 }}>
          <Icon id="bolt" size={16} /> {games.length} games · Energy {Math.round(s.needs.energy)}%
        </span>
      </div>
      <div className="row" style={{ overflowX: 'auto', gap: 12, padding: '8px 16px 8px', alignItems: 'stretch', touchAction: 'pan-x' }}>
        {games.map((g) => {
          const lock = unlocked ? gameLock(s, g.id, now) : `Opens at Lv ${place(g.place)?.unlockLevel}`;
          const first = !s.games.playedToday.includes(g.id);
          return (
            <div key={g.id} className="panel" style={{ flex: 'none', width: 196, padding: 8, borderRadius: 20 }}>
              <div style={{ borderRadius: 12, overflow: 'hidden', border: '2px solid var(--ink)', height: 64, filter: lock ? 'grayscale(.7)' : undefined }}>
                <SpriteFit id={g.card} w={176} h={64} style={{ display: 'block', objectFit: 'cover' }} />
              </div>
              <div className="display" style={{ fontSize: 17, marginTop: 4 }}>
                {g.name}
              </div>
              <div className="small muted">{g.controls}</div>
              <div className="row small" style={{ fontWeight: 800, marginTop: 2, gap: 6 }}>
                <Icon id="seed" size={14} />
                {gameSeeds(g.seeds, 1)}–{gameSeeds(g.seeds, 3)}
                {first && <span className="chip" style={{ fontSize: 10, padding: '0 5px', background: 'var(--butter)' }}>×2 today</span>}
                <span className="grow" />
                <Icon id={CARE_ICON[g.careStat.stat]} size={14} /> <Icon id="bolt" size={14} />
                {g.energyCost}
              </div>
              {lock ? (
                <div className="small" style={{ marginTop: 6, fontWeight: 800, color: 'var(--bark)' }}>
                  <Icon id="lock" size={14} /> {t(lock)}
                </div>
              ) : (
                <button
                  className="btn primary sm"
                  style={{ marginTop: 6, width: '100%' }}
                  onClick={() => {
                    if (s.needs.energy < g.energyCost) return toast("{name}'s too tired. Let {him} rest first.");
                    nav.go({ name: 'game', id: g.id });
                  }}
                >
                  ▶ Play
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
