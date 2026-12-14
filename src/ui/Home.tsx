import { useEffect, useRef, useState } from 'react';
import { BALANCE } from '../balance';
import { food, FOODS, item, SLOTS, type NeedId } from '../data';
import { dismissMolly, feed, finishTip, goToSleep, hopOffWheel, pet, playYarn, startWheel, wake } from '../game/actions';
import { thingOfKind } from '../game/decor';
import { clock } from '../game/clock';
import { formatMinSec } from '../game/time';
import type { GameState } from '../game/types';
import { getState, onGameEvent, run, t, useGame } from '../store';
import { pipSprite, sprite } from '../sprites';
import { Band, Icon, lookOf, Modal, PipSprite, placeRect, PotMenuButton, Sheet, SideTab, Sprite, SpriteFit, toast, comingSoon, toStage, useLayout, useNav, useSceneBg } from './kit';
import { DecorateLayer, PickedSprites, PlacedItems, thingDepth, usePlaceOnArrival, zOf, type Layered, type Picked } from './Placed';
import { Currencies, DayTimePill, IconButtons, NameCard, NEED_ICONS, needLow, NeedsBar } from './TopBar';

const PIP_SLOT = SLOTS.home.pip;
const PIP_W = 200 * PIP_SLOT.scale;
const PIP_H = 210 * PIP_SLOT.scale;

type Ask = null | { what: string; then: () => void };

/** Press and hold a snack this long to pick it up without lifting it first. */
const FEED_HOLD_MS = 280;

export function Home() {
  const s = useGame();
  const nav = useNav();
  useSceneBg('scene.home');
  // On a short screen the room keeps its floor in view: Pip and everything he uses are down there.
  const lay = useLayout(1);
  const [sheet, setSheet] = useState<null | 'feed' | 'play' | 'menu'>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const [decorating, setDecorating] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const startDecorating = () => {
    if (getState().wheel.running) run(hopOffWheel);
    setDecorating(true);
  };
  // Arriving from the shop's "Place it": open Decorate with the item in hand.
  usePlaceOnArrival('home', startDecorating, setPicked);
  const [drag, setDrag] = useState<null | { foodId: string; x: number; y: number }>(null);
  const [anim, setAnim] = useState<{ cls: string; key: number }>({ cls: '', key: 0 });
  const [floats, setFloats] = useState<{ id: number; text: string; x: number; y: number }[]>([]);
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number; dx: number }[]>([]);
  const [eatingUntil, setEatingUntil] = useState(0);
  const pipRef = useRef<HTMLDivElement>(null);
  const now = clock.now();

  const asleep = s.sleep.asleep;
  const inBed = asleep && !s.sleep.dozed;
  const yarnPlaying = now < s.yarn.playingUntil;

  // Where Pip is drawn.
  const bedThing = thingOfKind(s, 'home', 'bed');
  const bedSlot = bedThing ?? SLOTS.home.bed;
  const pos = inBed ? { left: bedSlot.x - PIP_W * 0.42, top: bedSlot.y - PIP_H * 0.98, w: PIP_W * 0.84 } : { left: PIP_SLOT.x, top: PIP_SLOT.y, w: PIP_W };
  const pipCenter = { x: pos.left + pos.w / 2, y: pos.top + pos.w * 0.5 };
  // Pip's layer: where his feet are, or just in front of the bed while he's in it.
  const pipDepth = inBed && bedThing ? thingDepth('home', bedThing) : PIP_SLOT.y + 196 * PIP_SLOT.scale;
  const pipH = (pos.w * 210) / 200;
  const pipLayer: Layered = { d: pipDepth, box: { left: pos.left + pos.w * 0.15, top: pos.top + pipH * 0.2, width: pos.w * 0.7, height: pipH * 0.8 } };

  const addFloat = (text: string, dy = 0) => {
    const id = Math.random();
    setFloats((f) => [...f, { id, text, x: pipCenter.x - 30 + (Math.random() * 40 - 20), y: pipCenter.y - 40 + dy }]);
    window.setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1400);
  };
  const play = (cls: string) => setAnim((a) => ({ cls, key: a.key + 1 }));

  // Floats from game events (food effects, Joy from petting).
  useEffect(
    () =>
      onGameEvent((e) => {
        if (e.type === 'float') addFloat(e.text, Math.random() * 20);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pos.left, pos.top],
  );

  const wakeFirst = (what: string, then: () => void) => {
    if (getState().sleep.asleep) setAsk({ what, then });
    else then();
  };

  // ── Petting and tapping ───────────────────────────────────────────────
  const gesture = useRef<{ x: number; y: number; dist: number; petted: boolean; t: number } | null>(null);
  const onPipDown = (e: React.PointerEvent) => {
    const p = toStage(e.clientX, e.clientY);
    gesture.current = { x: p.x, y: p.y, dist: 0, petted: false, t: Date.now() };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPipMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const p = toStage(e.clientX, e.clientY);
    g.dist += Math.hypot(p.x - g.x, p.y - g.y);
    g.x = p.x;
    g.y = p.y;
    if (!g.petted && g.dist > 50 && !getState().sleep.asleep) {
      g.petted = true;
      const err = run(pet);
      burstHearts(err ? 2 : 5);
      if (!err) play('squeak');
    }
  };
  const onPipUp = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.petted || g.dist > 20) return;
    if (getState().sleep.asleep) {
      run(wake);
      toast('{name} wakes up with a yawn.');
      return;
    }
    if (getState().wheel.running) {
      run(hopOffWheel);
      return;
    }
    play('squeak');
    addFloat('squeak!');
  };
  const burstHearts = (n: number) => {
    const list = Array.from({ length: n }, () => ({ id: Math.random(), x: pipCenter.x - 10 + (Math.random() * 60 - 30), y: pipCenter.y - 30, dx: Math.random() * 40 - 20 }));
    setHearts((h) => [...h, ...list]);
    window.setTimeout(() => setHearts((h) => h.filter((x) => !list.includes(x))), 1200);
  };

  // ── Feeding by drag ───────────────────────────────────────────────────
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const p = toStage(e.clientX, e.clientY);
      setDrag((d) => (d ? { ...d, x: p.x, y: p.y } : d));
    };
    const up = (e: PointerEvent) => {
      const p = toStage(e.clientX, e.clientY);
      const r = pipRef.current?.getBoundingClientRect();
      const tl = r ? toStage(r.left, r.top) : null;
      const br = r ? toStage(r.right, r.bottom) : null;
      const onPip = tl && br && p.x >= tl.x - 10 && p.x <= br.x + 10 && p.y >= tl.y - 10 && p.y <= br.y + 10;
      const id = drag.foodId;
      setDrag(null);
      if (!onPip) return;
      const err = run(feed, id);
      if (err === 'full') {
        play('turnaway');
        toast('{name} is full and turns away.');
      } else if (err) toast(err);
      else {
        play('eating');
        setEatingUntil(Date.now() + BALANCE.biteMs * 3);
        if (food(id)?.cures) setSheet(null);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [drag?.foodId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Wheel ─────────────────────────────────────────────────────────────
  const tapWheel = () => {
    if (decorating) return;
    if (getState().wheel.running) run(hopOffWheel);
    else
      wakeFirst('run on the wheel', () => {
        const err = run(startWheel);
        if (err) toast(err);
      });
  };

  const eating = Date.now() < eatingUntil;
  const pose = asleep ? 'sleep' : eating ? 'eat' : s.poorly.is ? 'poorly' : 'stand';
  const [bite, setBite] = useState(1);
  useEffect(() => {
    if (!eating) return;
    const id = window.setInterval(() => setBite((b) => (b % 3) + 1), BALANCE.biteMs);
    return () => window.clearInterval(id);
  }, [eating]);

  const thought = !asleep && !s.wheel.running ? lowestNeed(s) : null;
  const tip = s.firstRun.stage === 'tip';

  return (
    <div className="screen">
      <Band dy={lay.scene}>
      <Sprite id="scene.home" anchor="origin" x={0} y={0} />
      {/* Everything in the room's scene, layered by depth; the interface paints above it. */}
      <div className="scene-layer">
      <PlacedItems area="home" skipKinds={['wheel']} hide={picked?.uid} />
      <Wheel s={s} onTap={tapWheel} hide={picked?.uid} />
      {yarnPlaying && <YarnBall until={s.yarn.playingUntil} />}
      <PickedSprites area="home" picked={decorating ? picked : null} />

      {!s.wheel.running && (
        <div
          ref={pipRef}
          className={`pip ${anim.cls || (yarnPlaying ? 'yarn' : asleep ? '' : 'idle')} ${s.poorly.is ? 'standin-poorly' : ''}`}
          key={anim.key}
          style={{ left: pos.left, top: pos.top, width: pos.w, height: pipH, zIndex: zOf(pipDepth) + (inBed ? 1 : 0), cursor: 'pointer' }}
          onPointerDown={onPipDown}
          onPointerMove={onPipMove}
          onPointerUp={onPipUp}
          onAnimationEnd={() => setAnim((a) => ({ ...a, cls: '' }))}
          role="button"
          aria-label={`${s.pip.name}. Rub to pet, tap to say hello.`}
        >
          <PipSprite look={lookOf(s)} pose={pose} frame={pose === 'eat' ? bite : undefined} width={pos.w} />
        </div>
      )}
      </div>
      {thought && !decorating && (
        <div className="bubble abs" style={{ left: pos.left + pos.w * 0.62, top: pos.top - 36, zIndex: 650, padding: '4px 10px' }}>
          <Icon id={NEED_ICONS[thought]} size={24} />
        </div>
      )}
      {floats.map((f) => (
        <div key={f.id} className="float" style={{ left: f.x, top: f.y }}>
          {f.text}
        </div>
      ))}
      {hearts.map((h) => (
        <div key={h.id} className="heart" style={{ left: h.x, top: h.y, ['--dx' as string]: `${h.dx}px` }}>
          <Icon id="heart" size={22} />
        </div>
      ))}
      {!decorating && <WheelChip s={s} onTap={tapWheel} minTop={170 + lay.top - lay.scene} />}
      </Band>
      {asleep && <div className="night-dim" style={{ zIndex: 600 }} />}

      {decorating ? (
        <DecorateLayer
          area="home"
          picked={picked}
          setPicked={setPicked}
          others={s.wheel.running ? [] : [pipLayer]}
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
            <DayTimePill />
            <IconButtons />
            <SideTab side="right" top={196} height={129} label="Garden" icon="sprout" onClick={() => nav.go({ name: 'garden' })} />
            <SideTab side="right" top={330} height={147} label="Decorate" icon="brush" onClick={startDecorating} />
          </Band>
          <Band dy={lay.bottom}>
          {s.molly.cardPending && <MollyCard />}
          <NeedsBar />
          <Dock
            s={s}
            onFeed={() => wakeFirst('eat', () => setSheet('feed'))}
            onPlay={() => wakeFirst('play', () => setSheet('play'))}
            onBath={() => wakeFirst('have a sand bath', () => nav.go({ name: 'bath' }))}
            onSleep={() => {
              if (s.sleep.asleep) run(wake);
              else run(goToSleep);
            }}
            onMenu={() => setSheet('menu')}
          />
          </Band>
        </>
      )}

      {tip && (
        <>
          <div className="scrim" style={{ background: 'rgba(60,40,30,.25)' }} onClick={() => run(finishTip)} />
          <div className="abs bubble" style={{ left: 8, top: 600 + lay.bottom, zIndex: 960, fontSize: 16, width: 250 }}>
            {t('{name} looks peckish. Tap Feed, then drag a snack onto {him}.')}
            <button className="btn sm primary" style={{ display: 'block', marginTop: 8 }} onClick={() => run(finishTip)}>
              Got it
            </button>
          </div>
        </>
      )}

      {sheet === 'feed' && <FeedTray onClose={() => setSheet(null)} onDragStart={(foodId, x, y) => setDrag({ foodId, x, y })} hidden={!!drag} />}
      {sheet === 'play' && <PlayChooser onClose={() => setSheet(null)} onWheel={() => { setSheet(null); tapWheel(); }} />}
      {sheet === 'menu' && <MenuSheet onClose={() => setSheet(null)} />}
      {drag && (
        <div className="abs" style={{ left: drag.x - 32, top: drag.y - 32, zIndex: 999, pointerEvents: 'none' }}>
          <SpriteFit id={food(drag.foodId)!.sprite} w={64} h={64} />
        </div>
      )}
      {ask && (
        <Modal onClose={() => setAsk(null)}>
          <Icon id="moon" size={48} />
          <h2 className="h2" style={{ margin: '8px 0' }}>
            {t('{name} is asleep. Wake {him}?')}
          </h2>
          <p className="muted" style={{ marginTop: 0 }}>
            {t(`Then {name} can ${ask.what}.`)}
          </p>
          <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
            <button className="btn" onClick={() => setAsk(null)}>
              {t('Let {him} sleep')}
            </button>
            <button
              className="btn primary"
              onClick={() => {
                run(wake);
                const then = ask.then;
                setAsk(null);
                then();
              }}
            >
              Wake
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function lowestNeed(s: GameState): NeedId | null {
  let low: NeedId | null = null;
  for (const k of ['tummy', 'joy', 'energy', 'clean'] as NeedId[]) if (needLow(s.needs[k]) && (!low || s.needs[k] < s.needs[low])) low = k;
  return low;
}

// ── Wheel ───────────────────────────────────────────────────────────────

/** Where the room's wheel is: its placed spot, drawn at the wheel's own scale. */
function wheelAt(s: GameState) {
  const thing = thingOfKind(s, 'home', 'wheel');
  return { uid: thing?.uid, item: thing?.item ?? 'wheel-w1', x: thing?.x ?? SLOTS.home.wheel.x, y: thing?.y ?? SLOTS.home.wheel.y, z: thing?.z, scale: SLOTS.home.wheel.scale };
}

function Wheel({ s, onTap, hide }: { s: GameState; onTap: () => void; hide?: string | null }) {
  const slot = wheelAt(s);
  const wheelItem = item(slot.item);
  const base = wheelItem?.sprite ?? 'wheel.w1';
  const [frame, setFrame] = useState(0);
  const running = s.wheel.running;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setFrame((f) => f + 1), 1000 / BALANCE.wheel.fps);
    return () => window.clearInterval(id);
  }, [running]);
  if (hide && hide === slot.uid) return null;
  const z = zOf(thingDepth('home', slot));
  const whole = sprite(base);
  const r = placeRect(whole, 'origin', slot.x, slot.y, slot.scale);
  const spin = sprite(`${base}.spin`);
  const hub = spin.anchors?.hub ?? [110, 112];
  const sr = placeRect(spin, 'origin', slot.x, slot.y, slot.scale);
  const origin = `${(hub[0] - spin.viewBox[0]) * slot.scale}px ${(hub[1] - spin.viewBox[1]) * slot.scale}px`;
  const runner = pipSprite({ stage: s.pip.stage, coat: s.pip.coat, scarf: s.pip.scarf }, 'wheel-run', (frame % BALANCE.wheel.frames) + 1);
  return (
    <>
      {running ? (
        <>
          <Sprite id={`${base}.stand`} anchor="origin" x={slot.x} y={slot.y} scale={slot.scale} style={{ zIndex: z }} />
          <img
            className="sprite"
            src={spin.url}
            alt=""
            style={{ ...sr, zIndex: z, transformOrigin: origin, transform: `rotate(${(frame % BALANCE.wheel.frames) * BALANCE.wheel.degPerFrame}deg)` }}
          />
          <Sprite def={runner} anchor="origin" x={slot.x} y={slot.y} scale={slot.scale} style={{ zIndex: z + 1 }} />
        </>
      ) : (
        <Sprite def={whole} anchor="origin" x={slot.x} y={slot.y} scale={slot.scale} style={{ zIndex: z }} />
      )}
      <button
        aria-label={running ? 'Stop the wheel' : 'Run on the wheel'}
        onClick={onTap}
        className="abs scene-hit"
        style={{ ...r, zIndex: z + 2, background: 'none', border: 'none', cursor: 'pointer' }}
      />
    </>
  );
}

/** The wheel's chip, in the scene's coordinates. `minTop` keeps the Run chip below the top bar. */
function WheelChip({ s, onTap, minTop }: { s: GameState; onTap: () => void; minTop: number }) {
  const slot = wheelAt(s);
  const now = clock.now();
  if (s.sleep.asleep) return null;
  if (s.wheel.running) {
    const ran = now - s.wheel.startedAt;
    return (
      <>
        <button className="abs pill" style={{ left: 20, top: 448, zIndex: 700, height: 40, fontSize: 15 }} onClick={onTap}>
          <Icon id="wheel" size={22} /> Running · {formatMinSec(ran)} · Stop
        </button>
        <div className="abs pill" style={{ left: 196, top: 400, zIndex: 700, height: 36, fontSize: 14 }}>
          <Icon id="star" size={18} /> Joy +{BALANCE.wheel.joyPerMin} a minute
        </div>
      </>
    );
  }
  return (
    <button className="abs pill" style={{ left: Math.min(slot.x + 30, 390 - 96), top: Math.max(slot.y - 46, minTop), zIndex: 700, height: 38, fontSize: 15 }} onClick={onTap}>
      <Icon id="wheel" size={20} /> Run
    </button>
  );
}

function YarnBall({ until }: { until: number }) {
  const s = useGame();
  const toy = thingOfKind(s, 'home', 'toy');
  const slot = toy ?? SLOTS.home.toy;
  const z = toy ? zOf(thingDepth('home', toy)) + 2 : zOf(slot.y) + 2;
  const left = Math.max(0, until - clock.now());
  return (
    <>
      <div className="abs" style={{ left: slot.x - 70, top: slot.y - 40, zIndex: z, animation: 'yarnroll 1.8s ease-in-out infinite alternate' }}>
        <SpriteFit id="item.yarn-ball" w={42} h={32} />
      </div>
      <div className="abs pill" style={{ left: 20, top: 448, zIndex: 700, height: 36, fontSize: 14 }}>
        <Icon id="yarn" size={20} /> Batting the yarn · {formatMinSec(left)}
      </div>
      <style>{'@keyframes yarnroll { from { transform: translateX(-40px) rotate(-200deg) } to { transform: translateX(120px) rotate(260deg) } }'}</style>
    </>
  );
}

// ── Dock ────────────────────────────────────────────────────────────────

function Dock({ s, onFeed, onPlay, onBath, onSleep, onMenu }: { s: GameState; onFeed: () => void; onPlay: () => void; onBath: () => void; onSleep: () => void; onMenu: () => void }) {
  const b = (low: boolean) => (low ? <span className="badge">!</span> : null);
  return (
    <div className="abs dock">
      <PotMenuButton onClick={onMenu} />
      <button className="dockbtn" onClick={onFeed}>
        {b(needLow(s.needs.tummy))}
        <Icon id="bowl" size={34} />
        Feed
      </button>
      <button className="dockbtn" onClick={onPlay}>
        <Icon id="yarn" size={34} />
        Play
      </button>
      <button className="dockbtn" onClick={onBath}>
        {b(needLow(s.needs.clean))}
        <Icon id="sandbath" size={34} />
        Bath
      </button>
      <button className="dockbtn" onClick={onSleep}>
        {b(needLow(s.needs.energy) && !s.sleep.asleep)}
        <Icon id={s.sleep.asleep ? 'sun' : 'moon'} size={34} />
        {s.sleep.asleep ? 'Wake' : 'Sleep'}
      </button>
    </div>
  );
}

// ── Sheets ──────────────────────────────────────────────────────────────

function FeedTray({ onClose, onDragStart, hidden }: { onClose: () => void; onDragStart: (id: string, x: number, y: number) => void; hidden: boolean }) {
  const s = useGame();
  const nav = useNav();
  const owned = FOODS.filter((f) => (s.inventory.food[f.id] ?? 0) > 0);
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const updateEdges = () => {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft < el.scrollWidth - el.clientWidth - 2;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  };
  useEffect(updateEdges, [owned.length]);

  // One gesture on the row: swipe sideways to scroll, lift a snack up (or press and hold it) to drag it to Pip.
  const g = useRef<null | { id: number; food: string | null; x0: number; y0: number; sx: number; mode: 'pending' | 'scroll'; hold: number; lastX: number; lastT: number; v: number }>(null);
  const glide = useRef(0);
  const pickUp = (pointerId: number, food: string, x: number, y: number) => {
    const cur = g.current;
    if (cur) window.clearTimeout(cur.hold);
    g.current = null;
    row.current?.releasePointerCapture?.(pointerId);
    onDragStart(food, x, y);
  };
  const onDown = (e: React.PointerEvent) => {
    if (g.current) return;
    cancelAnimationFrame(glide.current);
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-food]');
    const food = card?.dataset.food ?? null;
    const p = toStage(e.clientX, e.clientY);
    e.preventDefault();
    row.current?.setPointerCapture?.(e.pointerId);
    const hold = food
      ? window.setTimeout(() => {
          if (g.current?.mode === 'pending') pickUp(e.pointerId, food, g.current.lastX, g.current.y0);
        }, FEED_HOLD_MS)
      : 0;
    g.current = { id: e.pointerId, food, x0: p.x, y0: p.y, sx: row.current?.scrollLeft ?? 0, mode: 'pending', hold, lastX: p.x, lastT: performance.now(), v: 0 };
  };
  const onMove = (e: React.PointerEvent) => {
    const cur = g.current;
    if (!cur || cur.id !== e.pointerId) return;
    const p = toStage(e.clientX, e.clientY);
    const dx = p.x - cur.x0;
    const dy = p.y - cur.y0;
    if (cur.mode === 'pending') {
      if (Math.hypot(dx, dy) < 8) return;
      window.clearTimeout(cur.hold);
      if (cur.food && dy < 0 && -dy > Math.abs(dx)) return pickUp(e.pointerId, cur.food, p.x, p.y);
      cur.mode = 'scroll';
    }
    const el = row.current;
    if (!el) return;
    el.scrollLeft = cur.sx - dx;
    const now = performance.now();
    const dt = Math.max(1, now - cur.lastT);
    cur.v = 0.7 * cur.v + 0.3 * ((p.x - cur.lastX) / dt);
    cur.lastX = p.x;
    cur.lastT = now;
  };
  const onUp = (e: React.PointerEvent) => {
    const cur = g.current;
    if (!cur || cur.id !== e.pointerId) return;
    window.clearTimeout(cur.hold);
    g.current = null;
    if (cur.mode === 'pending' && cur.food) {
      toast(`Drag it up onto ${getState().pip.name}.`);
      return;
    }
    // Let a flick glide on and slow down.
    let v = cur.v * 16; // px per frame
    const step = () => {
      const el = row.current;
      if (!el || Math.abs(v) < 0.3) return;
      el.scrollLeft -= v;
      v *= 0.93;
      glide.current = requestAnimationFrame(step);
    };
    if (performance.now() - cur.lastT < 80) glide.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(glide.current), []);
  const fade = `linear-gradient(to right, ${edges.left ? 'transparent 0, #000 22px' : '#000 0'}, ${edges.right ? '#000 calc(100% - 28px), transparent 100%' : '#000 100%'})`;

  return (
    <>
      <div className="sheet" style={{ visibility: hidden ? 'hidden' : 'visible', paddingBottom: 18 }}>
        <div className="row" style={{ marginBottom: 0 }}>
          <h2 className="h2 grow">Feed {s.pip.name}</h2>
          <span className="small muted">{owned.length > 4 ? 'Swipe for more · drag one up to feed' : `Drag a snack onto ${s.pip.name}`}</span>
          <button className="btn icon" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {owned.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 10 }}>
            <p className="muted">The pantry is empty.</p>
            <button className="btn primary" onClick={() => nav.go({ name: 'shop', tab: 'food' })}>
              Shop for food
            </button>
          </div>
        ) : (
          <div
            ref={row}
            className="row feed-row"
            style={{ overflowX: 'auto', gap: 10, padding: '10px 8px 6px 2px', touchAction: 'none', WebkitMaskImage: fade, maskImage: fade }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onScroll={updateEdges}
            onWheel={(e) => {
              // A mouse wheel scrolls the row sideways.
              if (row.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) row.current.scrollLeft += e.deltaY;
            }}
          >
            {owned.map((f) => (
              <div
                key={f.id}
                data-food={f.id}
                className="panel"
                style={{ flex: 'none', width: 82, padding: 6, textAlign: 'center', position: 'relative', cursor: 'grab', background: f.cures ? '#EAF3E0' : undefined }}
              >
                <SpriteFit id={f.sprite} w={52} h={52} />
                <div style={{ fontSize: 12, fontWeight: 800, lineHeight: '14px', minHeight: 28 }}>{f.name}</div>
                <span className="badge" style={{ background: 'var(--ink)', top: -8, right: -6 }}>
                  {s.inventory.food[f.id]}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function PlayChooser({ onClose, onWheel }: { onClose: () => void; onWheel: () => void }) {
  const s = useGame();
  const nav = useNav();
  const hasYarn = (s.inventory.items['yarn-ball'] ?? 0) > 0;
  const now = clock.now();
  const cool = s.yarn.cooldownUntil > now;
  return (
    <Sheet onClose={onClose} title="Play">
      <div className="row" style={{ gap: 12 }}>
        <button className="panel grow" style={{ padding: 14, cursor: 'pointer' }} onClick={onWheel}>
          <SpriteFit id={item(wheelAt(s).item)?.sprite ?? 'wheel.w1'} w={80} h={80} />
          <div className="display" style={{ fontSize: 18 }}>
            Wheel
          </div>
          <div className="small muted">Joy +{BALANCE.wheel.joyPerMin} a minute</div>
        </button>
        {hasYarn ? (
          <button
            className="panel grow"
            style={{ padding: 14, cursor: cool ? 'default' : 'pointer', opacity: cool ? 0.6 : 1 }}
            onClick={() => {
              const err = run(playYarn);
              if (err === 'yarn-cooldown') toast(`The yarn ball needs a rest. Ready in ${formatMinSec(s.yarn.cooldownUntil - clock.now())}.`);
              else if (err) toast(err);
              else onClose();
            }}
          >
            <SpriteFit id="item.yarn-ball" w={80} h={80} />
            <div className="display" style={{ fontSize: 18 }}>
              Yarn ball
            </div>
            <div className="small muted">{cool ? `Ready in ${formatMinSec(s.yarn.cooldownUntil - now)}` : `Joy +${BALANCE.yarn.joy}`}</div>
          </button>
        ) : (
          <button className="panel grow" style={{ padding: 14, cursor: 'pointer', opacity: 0.75 }} onClick={() => nav.go({ name: 'shop', tab: 'furniture' })}>
            <SpriteFit id="item.yarn-ball" w={80} h={80} style={{ filter: 'grayscale(1)' }} />
            <div className="display" style={{ fontSize: 18 }}>
              Yarn ball
            </div>
            <div className="small muted">In the shop · 30 seeds</div>
          </button>
        )}
      </div>
      <p className="small muted" style={{ marginBottom: 0 }}>
        Mini-games are out on the map.
      </p>
    </Sheet>
  );
}

function MenuSheet({ onClose }: { onClose: () => void }) {
  const nav = useNav();
  const items: { icon: string; label: string; go: () => void }[] = [
    { icon: 'map', label: 'Map', go: () => nav.go({ name: 'map' }) },
    { icon: 'book', label: 'Journal', go: () => nav.go({ name: 'journal' }) },
    { icon: 'bag', label: 'Shop', go: () => nav.go({ name: 'shop' }) },
    { icon: 'gear', label: 'Settings', go: () => comingSoon('Settings') },
  ];
  return (
    <Sheet onClose={onClose} title="Menu">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {items.map((i) => (
          <button key={i.label} className="btn" style={{ height: 76, fontSize: 20 }} onClick={i.go}>
            <Icon id={i.icon} size={30} /> {i.label}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function MollyCard() {
  return (
    <div className="abs panel row" style={{ left: 16, right: 16, top: 520, padding: 10, zIndex: 720, gap: 10 }}>
      <div style={{ width: 56, height: 64, flex: 'none' }}>
        <SpriteFit id="host.molly" w={56} h={64} />
      </div>
      <div className="grow">
        <div className="display" style={{ fontSize: 16 }}>
          A parcel from Molly
        </div>
        <div className="small">{t('“I heard {name} has the sniffles. Here’s a Chamomile tonic, on the house!”')}</div>
      </div>
      <button className="btn sm primary" onClick={() => run(dismissMolly)}>
        Thanks!
      </button>
    </div>
  );
}
