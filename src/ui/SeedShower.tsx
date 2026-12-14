// Seed Shower at Sunflower Meadow, the first full mini-game. The rules are in game/seedShower.ts and
// the numbers in balance.ts; the art is the "Seed Shower · asset sheet" export in the handover pack.
import { useEffect, useRef, useState } from 'react';
import { BALANCE } from '../balance';
import { friend, game, place } from '../data';
import { clock } from '../game/clock';
import { finishGame, startGame, type GameReward } from '../game/actions';
import * as SS from '../game/seedShower';
import { apply, getState, run, t, useGame } from '../store';
import { sprite, type SpriteDef } from '../sprites';
import { coatUrlNow, preloadCoat } from '../sprites/svgEdit';
import { Avatar, Band, Icon, lookOf, Sprite, toast, toStage, useLayout, useNav, useSceneBg } from './kit';
import { GameHeader, GameIntro, GameResult } from './GameParts';

const B = BALANCE.seedShower;
const PIP_K = 0.62; // Pip's 200 × 210 frame, drawn 124 px wide
const FLOWER_K = 0.78;
const PIP_POSES = ['cheeks.empty', 'cheeks.little', 'cheeks.half', 'cheeks.full', 'cheeks.overflowing', 'catch', 'run-left', 'run-right', 'stash.1', 'stash.2', 'stash.3'];

/**
 * Where the game's y lands on screen. The rules work in the 844-tall design's coordinates; on a
 * shorter screen the play field is squeezed between the header and the cheek meter: the sunflower
 * heads ride with the header and the ground with the meter, and the sprites keep their size.
 */
type ShowY = (y: number) => number;
function playField(top: number, bottom: number): { show: ShowY; game: ShowY } {
  const span = B.groundY - B.headY;
  const c = (span + bottom - top) / span;
  return {
    show: (y) => B.headY + top + (y - B.headY) * c,
    game: (y) => B.headY + (y - B.headY - top) / c,
  };
}

/** Draw a sprite so that the point (ax, ay) in its own viewBox lands on (x, y) at scale k. */
function at(def: SpriteDef, x: number, y: number, k: number, ax: number, ay: number) {
  const [vx, vy, vw, vh] = def.viewBox;
  return { left: x + (vx - ax) * k, top: y + (vy - ay) * k, width: vw * k, height: vh * k };
}

export function SeedShower({ id }: { id: string }) {
  const s = useGame();
  const nav = useNav();
  const g = game(id)!;
  const p = place(g.place)!;
  const host = g.host ? friend(g.host) : null;
  useSceneBg('scene.game.seed-shower');
  const lay = useLayout();
  const field = playField(lay.top, lay.bottom);
  const Y = field.show;
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro');
  const [reward, setReward] = useState<GameReward | null>(null);
  const [summary, setSummary] = useState({ basket: 0, golden: 0, spilled: 0 });
  const round = useRef<SS.Round>(SS.newRound());
  const [, setFrame] = useState(0);
  const coat = s.pip.coat;

  // Make the coat versions of Pip's game poses before the round starts.
  useEffect(() => preloadCoat(PIP_POSES.map((pose) => sprite(`ss.pip.${pose}`).url), coat), [coat]);

  const begin = () => {
    const err = run(startGame, id);
    if (err) return toast(err);
    round.current = SS.newRound();
    setPhase('play');
  };

  const finish = () => {
    const r = round.current;
    if (!r.over) {
      // Finishing early still banks what's in Pip's cheeks.
      r.t = B.durationMs;
      SS.step(r, 0);
    }
    const res = finishGame(getState(), clock.now(), id, r.basket, { stars: SS.starsFor(r.basket), taskSteps: r.goldenCaught });
    apply(res);
    setReward(res.reward ?? null);
    setSummary({ basket: r.basket, golden: r.goldenCaught, spilled: r.spilled });
    setPhase('result');
  };

  // The game loop.
  useEffect(() => {
    if (phase !== 'play') return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      SS.step(round.current, now - last);
      last = now;
      setFrame((n) => n + 1);
      if (round.current.over) return finish();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // ── Input: one thumb. Tap a glowing sunflower, drag (or tap) to move Pip, tap Pip or the basket to stash.
  const gesture = useRef<null | { id: number; x: number; y: number; at: number; onPip: boolean; moved: boolean }>(null);
  const onDown = (e: React.PointerEvent) => {
    if (phase !== 'play') return;
    const r = round.current;
    const st = toStage(e.clientX, e.clientY);
    const pt = { x: st.x, y: field.game(st.y) };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const fi = SS.flowerAt(r, pt.x, pt.y);
    if (fi >= 0) {
      SS.tapFlower(r, fi);
      gesture.current = null;
      return;
    }
    if (pt.x < 100 && pt.y > 712) {
      SS.stash(r);
      gesture.current = null;
      return;
    }
    const onPip = Math.abs(pt.x - r.pip.x) < 46 && pt.y > 580 && pt.y < 730;
    gesture.current = { id: e.pointerId, x: pt.x, y: pt.y, at: performance.now(), onPip, moved: false };
    if (!onPip) SS.setTarget(r, pt.x);
  };
  const onMove = (e: React.PointerEvent) => {
    const gs = gesture.current;
    if (!gs || gs.id !== e.pointerId) return;
    const st = toStage(e.clientX, e.clientY);
    const pt = { x: st.x, y: field.game(st.y) };
    if (!gs.moved && Math.hypot(pt.x - gs.x, pt.y - gs.y) > 12) gs.moved = true;
    if (gs.moved || !gs.onPip) SS.setTarget(round.current, pt.x);
  };
  const onUp = (e: React.PointerEvent) => {
    const gs = gesture.current;
    if (!gs || gs.id !== e.pointerId) return;
    gesture.current = null;
    if (gs.onPip && !gs.moved && performance.now() - gs.at < 450 && !SS.stash(round.current)) toast('Catch some seeds first!');
  };

  // Keyboard, for computers: ← → to run, Space to stash, 1 2 3 to shake a sunflower.
  useEffect(() => {
    if (phase !== 'play') return;
    const down = (e: KeyboardEvent) => {
      const r = round.current;
      if (e.key === 'ArrowLeft') SS.setTarget(r, B.pipMinX);
      else if (e.key === 'ArrowRight') SS.setTarget(r, B.pipMaxX);
      else if (e.key === ' ' || e.key === 'Enter') SS.stash(r);
      else if (['1', '2', '3'].includes(e.key)) SS.tapFlower(r, Number(e.key) - 1);
      else return;
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') SS.setTarget(round.current, null);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [phase]);

  const r = round.current;
  // For checks in the dev build: the live round.
  if (import.meta.env.DEV) (window as unknown as { __seedShower?: SS.Round }).__seedShower = r;
  const playing = phase === 'play';
  const left = SS.timeLeft(r);
  const shownStars = SS.starsFor(r.caughtValue);

  return (
    <div className="screen ss" style={{ overflow: 'hidden' }}>
      <Band dy={lay.top}>
        <Sprite id="scene.game.seed-shower" anchor="origin" x={0} y={0} />
      </Band>

      {/* Sunflowers */}
      {r.flowers.map((f, i) => {
        const state = f.state === 'shake' ? (Math.floor((r.t - (f.until - B.shakeMs)) / 150) % 2 ? 'shake-right' : 'shake-left') : f.state;
        const def = sprite(`ss.sunflower.${state}`);
        return <img key={i} className="sprite" src={def.url} alt="" draggable={false} style={{ ...at(def, f.x, Y(B.headY), FLOWER_K, 80, 80), zIndex: 2 }} />;
      })}

      {/* The basket, bottom left */}
      <BasketSprite value={r.basketShown} Y={Y} />

      {/* Seeds and petals */}
      {r.fallers.map((fa) => {
        const def = sprite(fa.kind === 'golden' ? 'ss.seed.golden' : fa.kind === 'petal' ? 'ss.petal' : 'ss.seed');
        const k = fa.kind === 'petal' ? 0.3 : fa.kind === 'golden' ? 0.3 : 0.26;
        const fade = fa.landedAt !== null ? Math.max(0, 1 - (r.t - fa.landedAt) / 700) : 1;
        return (
          <img
            key={fa.id}
            className="sprite"
            src={def.url}
            alt=""
            draggable={false}
            style={{ ...at(def, fa.x, Y(fa.y), k, 80, 64), zIndex: fa.kind === 'petal' ? 3 : 6, opacity: fade, transform: `rotate(${fa.rot}deg)` }}
          />
        );
      })}

      {/* Pip */}
      <PipInGame r={r} coat={coat} Y={Y} />

      {/* Seeds flying to the basket */}
      {r.flyers.map((fl) => {
        const u = (r.t - fl.at) / 450;
        if (u < 0 || u > 1) return null;
        const [x0, y0] = fl.from;
        const [x1, y1] = [SS.BASKET.x, SS.BASKET.y];
        const cx = (x0 + x1) / 2;
        const cy = Math.min(y0, y1) - 130;
        const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1;
        const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
        const def = sprite(fl.golden ? 'ss.seed.golden' : 'ss.seed');
        return <img key={fl.id} className="sprite" src={def.url} alt="" draggable={false} style={{ ...at(def, x, Y(y), 0.22, 80, 64), zIndex: 12, transform: `rotate(${u * 540}deg)` }} />;
      })}

      {/* Pops */}
      {r.pops.map((pp) => {
        const age = r.t - pp.at;
        if (age < 0) return null;
        return <PopFx key={pp.id} pop={pp} age={age} Y={Y} />;
      })}

      {/* Cheeks-full badge over Pip */}
      {SS.isFull(r) && !SS.isStashing(r) && r.pip.fullAt !== null && (
        <img
          key={r.pip.fullAt}
          className="sprite ss-badge"
          src={sprite('ss.fx.cheeks-full').url}
          alt=""
          style={{ ...at(sprite('ss.fx.cheeks-full'), r.pip.x, Y(556), 0.42, 100, 76), zIndex: 14 }}
        />
      )}

      {/* The play area: takes every touch below the header */}
      <div
        className="abs"
        style={{ left: 0, right: 0, top: 112 + lay.top, bottom: 0, zIndex: 20, touchAction: 'none', cursor: playing ? 'pointer' : 'default' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        aria-label="Seed Shower. Tap a glowing sunflower to shake it, drag to move, tap Pip to stash."
      />

      <GameHeader g={g} p={p} host={host}>
        <div className="pill ss-chip" aria-label="Time left">
          <img src={sprite('ss.ui.sunflower').url} alt="" width={24} height={24} />
          <span className="display">{clockText(left)}</span>
        </div>
      </GameHeader>

      {/* Seed count, stars so far, and Finish */}
      <Band dy={lay.top}>
      <div className="abs row" style={{ left: 12, right: 12, top: 120, zIndex: 25, gap: 8, pointerEvents: 'none' }}>
        <div className="pill ss-chip" aria-label="Seeds caught">
          <Icon id="seed" size={20} />
          <span className="display">{r.caughtValue}</span>
          <span className="ss-stars" aria-label={`${shownStars} of 3 stars so far`}>
            {'★'.repeat(shownStars)}
            <span style={{ color: 'var(--parchment)' }}>{'★'.repeat(3 - shownStars)}</span>
          </span>
        </div>
        <div className="grow" />
        {playing && (
          <button className="btn sm" style={{ pointerEvents: 'auto' }} onClick={finish}>
            Finish
          </button>
        )}
      </div>
      </Band>

      {/* Cheek meter */}
      <CheekMeter slots={r.cheeks.slots} look={lookOf(s)} top={750 + lay.bottom} />

      {phase === 'intro' && (
        <GameIntro g={g} onStart={begin} onBack={nav.back}>
          {t('Tap a glowing sunflower to shake it, then drag to move {name} under the falling seeds. When {his} cheeks are full, tap {him} to stash the seeds in the basket. Golden seeds are worth 5.')}
        </GameIntro>
      )}
      {phase === 'result' && reward && (
        <GameResult
          g={g}
          p={p}
          reward={reward}
          summary={
            <>
              {summary.basket} seeds in the basket
              {summary.golden ? ` · ${summary.golden} golden` : ''}
            </>
          }
          onAgain={() => setPhase('intro')}
        />
      )}
    </div>
  );
}

function clockText(ms: number) {
  const secs = Math.ceil(ms / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

function PipInGame({ r, coat, Y }: { r: SS.Round; coat: string; Y: ShowY }) {
  const pose = SS.pipPose(r);
  const def = sprite(`ss.pip.${pose}`);
  const x = r.pip.x;
  return (
    <img
      className="sprite"
      src={coatUrlNow(def.url, coat)}
      alt=""
      draggable={false}
      style={{ ...at(def, x, Y(B.groundY), PIP_K, 100, 196), zIndex: 8 }}
    />
  );
}

function BasketSprite({ value, Y }: { value: number; Y: ShowY }) {
  const id = value >= 40 ? 'ss.basket.heaped' : value > 0 ? 'ss.basket.some' : 'ss.basket.empty';
  const def = sprite(id);
  // The basket's rim (about y 50 in its drawing) sits at the basket point.
  return <img className="sprite" src={def.url} alt="" draggable={false} style={{ ...at(def, SS.BASKET.x, Y(SS.BASKET.y), 0.46, 100, 50), zIndex: 4 }} />;
}

function PopFx({ pop, age, Y }: { pop: SS.Pop; age: number; Y: ShowY }) {
  const id = { catch: 'ss.fx.catch-pop', golden: 'ss.fx.golden-pop', basket: 'ss.fx.basket-total', flutter: 'ss.fx.petal-flutter', spill: 'ss.fx.spill' }[pop.kind];
  const def = sprite(id);
  const life = pop.kind === 'basket' ? 1000 : pop.kind === 'golden' ? 800 : 650;
  if (age > life) return null;
  const u = age / life;
  const k = pop.kind === 'basket' ? 0.52 : pop.kind === 'flutter' ? 0.5 : pop.kind === 'spill' ? 0.45 : 0.46;
  const rise = pop.kind === 'catch' || pop.kind === 'golden' ? -40 * u : pop.kind === 'basket' ? -18 * u : 0;
  const grow = pop.kind === 'basket' ? Math.min(1, 0.6 + age / 200) : 1;
  const opacity = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
  const [ax, ay] = pop.kind === 'basket' ? [100, 70] : [100, 80];
  const box = at(def, pop.x, Y(pop.y) + rise, k, ax, ay);
  const label = pop.kind === 'catch' ? '+1' : pop.kind === 'golden' ? `+${B.goldenValue}` : pop.kind === 'basket' ? `+${pop.value}` : null;
  return (
    <div className="abs" style={{ ...box, zIndex: 16, opacity, transform: `scale(${grow})`, pointerEvents: 'none' }}>
      <img src={def.url} alt="" draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} />
      {label && (
        <span
          className="display"
          style={{
            position: 'absolute',
            left: ((pop.kind === 'basket' ? 100 : 110) - def.viewBox[0]) * k,
            top: (ay - def.viewBox[1]) * k,
            transform: 'translate(-50%, -52%)',
            fontSize: (pop.kind === 'basket' ? 34 : 27) * k,
            color: 'var(--ink)',
            lineHeight: 1,
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

/** Pip's face and four segments: butter as the cheeks fill, all coral with a badge when full. */
function CheekMeter({ slots, look, top }: { slots: number; look: { stage: string; coat: string; scarf: string }; top: number }) {
  const per = B.cheekSlots / B.meterSegments;
  const full = slots >= B.cheekSlots;
  return (
    <div className="abs ss-meter" style={{ left: 112, right: 12, top, zIndex: 25 }} aria-label={`Cheeks ${slots} of ${B.cheekSlots}`}>
      <Avatar look={look} size={30} />
      {Array.from({ length: B.meterSegments }, (_, i) => (
        <span key={i} className={`seg ${full ? 'full' : slots >= (i + 1) * per ? 'on' : slots > i * per ? 'part' : ''}`} />
      ))}
      {full && <span className="ss-meter-badge">!</span>}
    </div>
  );
}
