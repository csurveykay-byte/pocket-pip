import { useEffect, useRef, useState } from 'react';
import { BALANCE } from '../balance';
import { friend, game, place } from '../data';
import { finishGame, startGame, type GameReward } from '../game/actions';
import { apply, getState, run, t, useGame } from '../store';
import { clock } from '../game/clock';
import { Icon, lookOf, PipSprite, Sprite, SpriteFit, toast, useNav, useSceneBg } from './kit';

type Faller = { id: number; x: number; born: number; icon: string };
const ICONS: Record<string, string[]> = {
  affection: ['heart', 'star', 'seed'],
  appetite: ['apple', 'seed', 'seed'],
  rest: ['moon', 'star', 'seed'],
};
const FLOOR = 640;

/** The shared stub every mini-game opens: a 30-second "tap what falls" round. */
export function MiniGame({ id }: { id: string }) {
  const s = useGame();
  const nav = useNav();
  const g = game(id)!;
  const p = place(g.place)!;
  useSceneBg(p.scene);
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
      {p.scene && <Sprite id={p.scene} anchor="origin" x={0} y={0} />}
      <div className="abs" style={{ inset: 0, background: 'rgba(251,243,228,.55)' }} />
      <div className="abs panel row" style={{ left: 12, right: 12, top: 50, padding: '8px 12px', zIndex: 10 }}>
        {host ? <SpriteFit id={host.sprite} w={40} h={44} /> : <Icon id="star" size={32} />}
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="display" style={{ fontSize: 19 }}>
            {g.name}
          </div>
          <div className="small muted">
            {host ? `with ${host.name}` : 'on your own'} · {p.name}
          </div>
        </div>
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
      </div>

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

      {phase === 'play' && (
        <button className="btn sm abs" style={{ left: 12, bottom: 24, zIndex: 10 }} onClick={finish}>
          Finish early
        </button>
      )}

      {phase === 'intro' && (
        <div className="abs panel" style={{ left: 24, right: 24, top: 200, padding: 20, textAlign: 'center', zIndex: 10 }}>
          <SpriteFit id={g.card} w={280} h={146} style={{ borderRadius: 14, border: '2.5px solid var(--ink)' }} />
          <h2 className="h2" style={{ marginTop: 10 }}>
            {g.description}
          </h2>
          <p className="small muted" style={{ margin: '6px 0 14px' }}>
            Prototype round: tap everything that falls. {one}, {two} or {three} catches earn 1, 2 or 3 stars. Costs <Icon id="bolt" size={14} />
            {g.energyCost} Energy.
          </p>
          <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
            <button className="btn" onClick={nav.back}>
              Back
            </button>
            <button className="btn primary" onClick={begin}>
              ▶ Start
            </button>
          </div>
        </div>
      )}

      {phase === 'result' && reward && (
        <div className="abs panel" style={{ left: 24, right: 24, top: 170, padding: 20, textAlign: 'center', zIndex: 10, animation: 'pop 300ms ease-out' }}>
          <div style={{ fontSize: 44, letterSpacing: 6, color: 'var(--butter)', WebkitTextStroke: '2px var(--ink)' }}>
            {'★'.repeat(reward.stars)}
            <span style={{ color: 'var(--parchment)' }}>{'★'.repeat(3 - reward.stars)}</span>
          </div>
          <h1 className="h1">{reward.stars === 3 ? 'Brilliant!' : reward.stars === 2 ? 'Well played!' : 'What fun!'}</h1>
          <p className="muted" style={{ margin: '4px 0 12px' }}>
            {catches} caught
          </p>
          <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
            <span className="chip">
              <Icon id="seed" size={16} /> +{reward.seeds} seeds{reward.doubled ? ' (first round ×2)' : ''}
            </span>
            {Object.entries(reward.needEffects).map(([k, v]) => (
              <span key={k} className="chip">
                {k[0].toUpperCase() + k.slice(1)} +{v}
              </span>
            ))}
            {reward.careStat && (
              <span className="chip" style={{ background: '#FCE6EC' }}>
                {reward.careStat[0].toUpperCase() + reward.careStat.slice(1)} +{Math.round(reward.careAmount * 10) / 10}
              </span>
            )}
            {reward.xp > 0 && <span className="chip">+{reward.xp} xp</span>}
            {reward.dewdrops > 0 && (
              <span className="chip" style={{ background: '#E4F1F2' }}>
                <Icon id="dew" size={16} /> +{reward.dewdrops} dewdrop
              </span>
            )}
          </div>
          {reward.task && (
            <p className="small" style={{ fontWeight: 800 }}>
              {reward.task.justDone ? `Task done: ${reward.task.text} · +${BALANCE.placeTaskSeeds} seeds` : reward.task.done ? `${reward.task.text}: done today` : `${reward.task.text}: ${reward.task.progress}/${reward.task.target}`}
            </p>
          )}
          <div className="row" style={{ justifyContent: 'center', gap: 12, marginTop: 10 }}>
            <button className="btn" onClick={() => nav.go({ name: 'place', id: g.place })}>
              Back to {p.name}
            </button>
            <button
              className="btn primary"
              onClick={() => {
                if (getState().needs.energy < g.energyCost) return toast(t("{name}'s too tired. Let {him} rest first."));
                setPhase('intro');
              }}
            >
              Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
