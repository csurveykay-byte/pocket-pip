import { useEffect, useRef, useState } from 'react';
import { BALANCE } from '../balance';
import { bathComplete, bathRoll } from '../game/actions';
import { getState, run, useGame } from '../store';
import { pipSprite } from '../sprites';
import { Band, Icon, lookOf, Sprite, useLayout, useNav, useSceneBg } from './kit';

export function BathScreen() {
  const s = useGame();
  const nav = useNav();
  useSceneBg(null, '#F3E6CC');
  // On a short screen the room keeps the tub in view above the tip panel; the wall goes under the header.
  const lay = useLayout(1);
  const startClean = useRef(Math.round(s.needs.clean));
  const [rolls, setRolls] = useState(0);
  const [frame, setFrame] = useState(0); // 0 = sitting, 1..6 rolling
  const [done, setDone] = useState(false);
  const [paid, setPaid] = useState(false);
  const [puff, setPuff] = useState(0);
  const completed = useRef(false);
  const full = useRef(false);
  const clean = Math.round(s.needs.clean);
  const look = lookOf(s);

  useEffect(() => {
    if (frame === 0) return;
    const id = window.setTimeout(() => {
      if (frame < BALANCE.bath.rollFrames) setFrame(frame + 1);
      else {
        setFrame(0);
        if (full.current && !completed.current) {
          completed.current = true;
          setPaid(startClean.current < BALANCE.bath.rewardIfCleanBelow);
          run(bathComplete, startClean.current);
          setDone(true);
        }
      }
    }, BALANCE.bath.rollFrameMs);
    return () => window.clearTimeout(id);
  }, [frame]);

  const roll = () => {
    if (frame !== 0 || done) return; // taps during a roll are ignored
    const err = run(bathRoll);
    if (err) return;
    // Remember whether this roll filled the meter: the clock drains Clean a hair before the roll ends.
    if (getState().needs.clean >= 100) full.current = true;
    setRolls((r) => r + 1);
    setPuff((p) => p + 1);
    setFrame(1);
  };

  // Dust specks fade as the meter fills: the dusty drawing sits over the clean one.
  const dust = Math.max(0, Math.min(1, (100 - clean) / 80));
  const sitClean = pipSprite(look, 'bath-sit.clean');
  const sitDusty = pipSprite(look, 'bath-sit.dusty');
  const rollDef = frame ? pipSprite(look, 'roll', frame) : null;

  return (
    <div className="screen" style={{ background: '#D9A86E' }}>
      <Band dy={lay.scene}>
      <div className="abs" style={{ inset: 0, background: 'linear-gradient(#F6EBD6 0 58%, #E6C99E 58% 62%, #D9A86E 62%)' }} />
      <div className="abs" style={{ inset: '0 0 42% 0', backgroundImage: 'linear-gradient(rgba(201,142,90,.25) 1px, transparent 1px), linear-gradient(90deg, rgba(201,142,90,.25) 1px, transparent 1px)', backgroundSize: '38px 38px' }} />
      <div className="abs" style={{ left: 0, right: 0, top: 0, height: 22, background: 'var(--bark)' }} />
      {/* The tub, Pip in the sand, and the front wall over him. */}
      <Sprite id="bath.tub.back" anchor="bottom" x={180} y={650} scale={1.0} />
      <button className="abs" aria-label="Roll in the sand" onClick={roll} style={{ left: 60, top: 380, width: 240, height: 260, background: 'none', border: 'none', cursor: 'pointer', zIndex: 5 }} />
      {rollDef ? (
        <Sprite def={rollDef} anchor="bottom" x={180} y={612} scale={1.0} style={{ zIndex: 2 }} />
      ) : (
        <>
          <Sprite def={sitClean} anchor="bottom" x={180} y={585} scale={1.15} style={{ zIndex: 2 }} />
          <Sprite def={sitDusty} anchor="bottom" x={180} y={585} scale={1.15} style={{ zIndex: 2, opacity: dust }} />
        </>
      )}
      <Sprite id="bath.tub.front" anchor="bottom" x={180} y={650} scale={1.0} style={{ zIndex: 3 }} />
      {puff > 0 && (
        <div key={puff} style={{ position: 'absolute', left: 0, top: 0, zIndex: 4, pointerEvents: 'none' }}>
          {[-90, -40, 40, 90].map((dx, i) => (
            <span key={i} style={{ position: 'absolute', left: 170 + dx, top: 520, width: 30, height: 24, borderRadius: '50%', background: '#F3E1B8', border: '2px solid var(--ink)', animation: `puff 700ms ${i * 60}ms ease-out forwards`, opacity: 0 }} />
          ))}
          <div className="bubble" style={{ position: 'absolute', left: 230, top: 400, background: 'var(--pond)', animation: 'floatup 1200ms ease-out forwards' }}>
            +{BALANCE.bath.perRoll}% clean
          </div>
        </div>
      )}
      <style>{'@keyframes puff { 0% { transform: scale(.3); opacity: 1 } 100% { transform: translateY(-40px) scale(1.4); opacity: 0 } }'}</style>

      </Band>
      <Band dy={lay.top}>
      <button className="btn square abs" style={{ left: 12, top: 52 }} onClick={nav.back} aria-label="Close">
        ✕
      </button>
      <div className="abs pill display" style={{ left: 100, top: 54, height: 46, fontSize: 22, background: 'var(--pond)', borderRadius: 16 }}>
        <Icon id="sandbath" size={26} /> Sand bath
      </div>
      <div className="abs pill" style={{ right: 12, top: 58, height: 38 }}>
        Rolls {rolls}
      </div>

      {/* Clean meter */}
      <div className="abs" style={{ right: 16, top: 150, width: 48, textAlign: 'center', fontWeight: 800 }}>
        Clean
        <div style={{ margin: '6px auto', width: 38, height: 38, borderRadius: '50%', background: 'var(--butter)', border: '2.5px solid var(--ink)', display: 'grid', placeItems: 'center' }}>
          <Icon id="star" size={22} />
        </div>
        <div style={{ position: 'relative', margin: '0 auto', width: 32, height: Math.min(340, 438 + lay.bottom - lay.top), border: '2.5px solid var(--ink)', borderRadius: 999, background: 'var(--barTrack)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${clean}%`, background: 'var(--pond)', transition: 'height 400ms' }} />
        </div>
        <div className="pill" style={{ marginTop: 6, padding: '2px 6px', fontSize: 14 }}>
          {clean}%
        </div>
      </div>
      </Band>

      <div className="abs panel" style={{ left: 12, right: 12, top: 700 + lay.bottom, padding: '12px 16px' }}>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Icon id="sandbath" size={36} />
          <div className="small" style={{ fontSize: 14 }}>
            Hamsters keep their fur clean by rolling in sand. They never need a water bath.
          </div>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <span className="grow" style={{ fontWeight: 800 }}>
            {done ? 'All sparkly!' : `Tap ${s.pip.name} to roll`}
          </span>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} style={{ width: 18, height: 18, borderRadius: '50%', border: '2.5px solid var(--ink)', background: i < Math.min(6, rolls) ? 'var(--pond)' : 'transparent' }} />
          ))}
        </div>
      </div>

      {done && (
        <>
          <div className="scrim" />
          <div className="modal panel">
            <div style={{ position: 'relative', height: 150 }}>
              <Sprite def={sitClean} anchor="bottom" x={150} y={150} scale={0.8} />
            </div>
            <h1 className="h1" style={{ fontSize: 30 }}>
              Squeaky clean!
            </h1>
            <p className="muted">
              {s.pip.name} rolled {rolls} {rolls === 1 ? 'time' : 'times'} and is fluffy and shiny again.
            </p>
            <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              <span className="chip" style={{ background: '#E4F1F2' }}>
                <Icon id="sandbath" size={18} /> Clean 100%
              </span>
              {paid && (
                <>
                  <span className="chip">
                    <Icon id="star" size={18} /> Joy +{BALANCE.bath.rewardJoy}
                  </span>
                  <span className="chip">
                    <Icon id="seed" size={18} /> +{BALANCE.bath.rewardSeeds} seeds
                  </span>
                </>
              )}
            </div>
            <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
              <button className="btn" onClick={() => setDone(false)}>
                Roll again
              </button>
              <button className="btn primary" onClick={nav.back}>
                Back to room
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
