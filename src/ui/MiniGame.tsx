import { useEffect, useRef, useState } from 'react';
import { BALANCE } from '../balance';
import { friend, game, place } from '../data';
import { finishGame, startGame, type GameReward } from '../game/actions';
import { apply, getState, run, useGame } from '../store';
import { clock } from '../game/clock';
import { Band, Icon, lookOf, PipSprite, Sprite, toast, useLayout, useNav, useSceneBg } from './kit';
import { SeedShower } from './SeedShower';
import { GameHeader, GameIntro, GameResult } from './GameParts';

type Faller = { id: number; x: number; born: number; icon: string };
const ICONS: Record<string, string[]> = {
  affection: ['heart', 'star', 'seed'],
  appetite: ['apple', 'seed', 'seed'],
  rest: ['moon', 'star', 'seed'],
};
const FLOOR = 640;

/** A mini-game screen: the full game where one is built, else the shared stub. */
export function MiniGame({ id }: { id: string }) {
  if (id === 'seed-shower') return <SeedShower id={id} />;
  return <StubGame id={id} />;
}

/** The shared stub every unbuilt mini-game opens: a 30-second "tap what falls" round. */
function StubGame({ id }: { id: string }) {
  const s = useGame();
  const nav = useNav();
  const g = game(id)!;
  const p = place(g.place)!;
  useSceneBg(p.scene);
  // A stand-in game: its play field rides with the bottom of the screen, like the place it's in.
  const lay = useLayout(1);
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro');
  const [catches, setCatches] = useState(0);
  const [items, setItems] = useState<Faller[]>([]);
  const [now, setNow] = useState(0);
  const [tumble, setTumble] = useState(0);
  const [pops, setPops] = useState<{ id: number; x: number; y: number }[]>([]);
  const [reward, setReward] = useState<GameReward | null>(null);
  const start = useRef(0);
  const nextSpawn = useRef(0);
  const caught = useRef(0);
  const host = g.host ? friend(g.host) : null;

  const begin = () => {
    const err = run(startGame, id);
    if (err) return toast(err);
    caught.current = 0;
    setCatches(0);
    setItems([]);
    start.current = performance.now();
    nextSpawn.current = start.current;
    setPhase('play');
  };

  const finish = () => {
    const r = finishGame(getState(), clock.now(), id, caught.current);
    apply(r);
    setReward(r.reward ?? null);
    setPhase('result');
  };

  useEffect(() => {
    if (phase !== 'play') return;
    let raf = 0;
    const loop = () => {
      const tnow = performance.now();
      if (tnow - start.current >= BALANCE.stub.durationMs) {
        finish();
        return;
      }
      if (tnow >= nextSpawn.current) {
        nextSpawn.current += BALANCE.stub.spawnEveryMs * (0.75 + Math.random() * 0.5);
        const pool = ICONS[g.careStat.stat] ?? ['seed'];
        setItems((xs) => [...xs, { id: Math.random(), x: 30 + Math.random() * 300, born: tnow, icon: pool[Math.floor(Math.random() * pool.length)] }]);
      }
      // Items that reach the ground are misses: Pip tumbles and giggles; nothing is lost.
      setItems((xs) => {
        const missed = xs.filter((f) => tnow - f.born >= BALANCE.stub.fallMs);
        if (missed.length) setTumble((n) => n + 1);
        return missed.length ? xs.filter((f) => !missed.includes(f)) : xs;
      });
      setNow(tnow);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const catchIt = (f: Faller, y: number) => {
    caught.current += 1;
    setCatches(caught.current);
    setItems((xs) => xs.filter((x) => x.id !== f.id));
    const pid = Math.random();
    setPops((ps) => [...ps, { id: pid, x: f.x, y }]);
    window.setTimeout(() => setPops((ps) => ps.filter((x) => x.id !== pid)), 600);
  };

  const elapsed = phase === 'play' ? now - start.current : 0;
  const left = Math.max(0, BALANCE.stub.durationMs - elapsed);
  const [one, two, three] = BALANCE.stub.starsAt;
  const starsNow = catches >= three ? 3 : catches >= two ? 2 : catches >= one ? 1 : 0;

  return (
    <div className="screen">
      <Band dy={lay.scene}>{p.scene && <Sprite id={p.scene} anchor="origin" x={0} y={0} />}</Band>
      <div className="abs" style={{ inset: 0, background: 'rgba(251,243,228,.55)' }} />
      <GameHeader g={g} p={p} host={host}>
        {phase === 'play' && (
          <div style={{ textAlign: 'right', fontWeight: 800 }}>
            <div className="display" style={{ fontSize: 20 }}>
              0:{String(Math.ceil(left / 1000)).padStart(2, '0')}
            </div>
            <div className="small">
              {catches} caught · {'★'.repeat(starsNow)}
              {'☆'.repeat(3 - starsNow)}
            </div>
          </div>
        )}
      </GameHeader>

      <Band dy={lay.scene}>
      {phase === 'play' &&
        items.map((f) => {
          const y = 130 + ((now - f.born) / BALANCE.stub.fallMs) * (FLOOR - 130);
          return (
            <button
              key={f.id}
              className="abs"
              onPointerDown={() => catchIt(f, y)}
              aria-label="Catch"
              style={{ left: f.x - 26, top: y - 26, width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,249,238,.9)', border: '2.5px solid var(--ink)', display: 'grid', placeItems: 'center', cursor: 'pointer', zIndex: 8, padding: 0 }}
            >
              <Icon id={f.icon} size={30} />
            </button>
          );
        })}
      {pops.map((pp) => (
        <div key={pp.id} className="float" style={{ left: pp.x - 14, top: pp.y - 20 }}>
          +1
        </div>
      ))}

      <div key={tumble} className={`pip abs ${tumble ? 'tumble' : 'idle'}`} style={{ left: 135, top: FLOOR - 20, width: 120, height: 126, zIndex: 6 }}>
        <PipSprite look={lookOf(s)} width={120} />
      </div>
      {phase === 'play' && tumble > 0 && (
        <div key={`g${tumble}`} className="float" style={{ left: 240, top: FLOOR - 10 }}>
          hehe!
        </div>
      )}
      </Band>

      {phase === 'play' && (
        <button className="btn sm abs" style={{ left: 12, bottom: 24, zIndex: 10 }} onClick={finish}>
          Finish early
        </button>
      )}

      {phase === 'intro' && (
        <GameIntro g={g} onStart={begin} onBack={nav.back}>
          Prototype round: tap everything that falls. {one}, {two} or {three} catches earn 1, 2 or 3 stars.
        </GameIntro>
      )}

      {phase === 'result' && reward && <GameResult g={g} p={p} reward={reward} summary={`${catches} caught`} onAgain={() => setPhase('intro')} />}
    </div>
  );
}
