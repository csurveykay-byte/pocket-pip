import { useState } from 'react';
import { BALANCE } from '../balance';
import { namePip, tapSeed } from '../game/actions';
import type { Pronoun } from '../game/types';
import { run, useGame } from '../store';
import { Band, lookOf, PipSprite, useLayout, useSceneBg } from './kit';

export function FirstRun() {
  const s = useGame();
  useSceneBg(null, '#F1DDB8');
  return (
    <div className="screen">
      <SceneBackdrop />
      {s.firstRun.stage === 'seed' ? <Seed /> : <Naming />}
    </div>
  );
}

function SceneBackdrop() {
  return (
    <>
      <div className="abs" style={{ inset: 0, background: 'radial-gradient(circle at 50% 48%, #FFF4D6 0%, #F6E6C8 45%, #E7CFA4 100%)' }} />
      <div className="abs dots" style={{ inset: 0, opacity: 0.6 }} />
    </>
  );
}

function Seed() {
  const s = useGame();
  const [wobble, setWobble] = useState(0);
  const taps = s.firstRun.taps;
  const warmth = Math.min(100, (taps / BALANCE.hatchTapMax) * 100);
  const crack = taps >= 4 ? 3 : taps >= 3 ? 2 : taps >= 2 ? 1 : 0;
  const look = { ...lookOf(s), stage: 'seed' };
  // On a short screen the warmth panel rises just enough to fit (it ends about y 730), and the
  // seed sits halfway between it and the title.
  const lay = useLayout();
  const panelDy = lay.fit(730);
  const onTap = () => {
    setWobble((w) => w + 1);
    run(tapSeed);
  };
  return (
    <>
      <Band dy={lay.top}>
      <div className="abs" style={{ left: 0, right: 0, top: 96, textAlign: 'center' }}>
        <h1 className="h1" style={{ fontSize: 34 }}>A sunflower seed</h1>
        <p style={{ margin: '8px 40px 0', fontSize: 17 }}>Something tiny is asleep inside. Tap to keep it warm.</p>
      </div>
      </Band>
      <Band dy={(lay.top + panelDy) / 2}>
      <button
        key={wobble}
        className="pip abs"
        aria-label="Warm the seed"
        onClick={onTap}
        style={{ left: 45, top: 250, width: 300, height: 315, border: 'none', background: 'none', padding: 0, cursor: 'pointer', animation: wobble ? 'squeak 420ms ease-out' : undefined }}
      >
        <PipSprite look={look} pose={crack ? 'crack' : 'stand'} frame={crack || undefined} width={300} />
      </button>
      </Band>
      <Band dy={panelDy}>
      <div className="abs panel" style={{ left: 40, right: 40, top: 660, padding: '14px 18px' }}>
        <div className="row" style={{ marginBottom: 8 }}>
          <span className="display" style={{ fontSize: 18 }}>
            Warmth
          </span>
          <span className="grow" />
          <span className="muted small">{taps === 0 ? 'Tap the seed' : crack ? 'It’s cracking!' : 'Getting cosy…'}</span>
        </div>
        <div className="bar" style={{ height: 16 }}>
          <div style={{ width: `${warmth}%`, background: 'linear-gradient(90deg, var(--butter), var(--berry))' }} />
        </div>
      </div>
      </Band>
    </>
  );
}

function Naming() {
  const s = useGame();
  const [name, setName] = useState('Pip');
  const [pronoun, setPronoun] = useState<Pronoun>('he');
  // On a short screen the name card rises just enough to fit (it ends about y 692), and Pip sits
  // halfway between it and the title.
  const lay = useLayout();
  const panelDy = lay.fit(692);
  return (
    <>
      <Band dy={lay.top}>
      <div className="abs" style={{ left: 0, right: 0, top: 70, textAlign: 'center' }}>
        <h1 className="h1" style={{ fontSize: 34 }}>Hello, little one!</h1>
        <p style={{ margin: '6px 0 0', fontSize: 17 }}>A baby hamster hatched from the seed.</p>
      </div>
      </Band>
      <Band dy={(lay.top + panelDy) / 2}>
      <div className="pip idle abs" style={{ left: 105, top: 170, width: 180, height: 189, animation: 'pop 500ms ease-out' }}>
        <PipSprite look={lookOf(s)} width={180} />
      </div>
      </Band>
      <Band dy={panelDy}>
      <div className="abs panel" style={{ left: 24, right: 24, top: 390, padding: 20 }}>
        <label className="label muted">Name</label>
        <input
          className="text"
          style={{ marginTop: 6 }}
          value={name}
          maxLength={BALANCE.nameMaxLength}
          onChange={(e) => setName(e.target.value)}
          aria-label="Name"
        />
        <div className="small muted" style={{ textAlign: 'right', marginTop: 4 }}>
          {name.length}/{BALANCE.nameMaxLength}
        </div>
        <div className="label muted" style={{ marginTop: 10 }}>
          Pronoun
        </div>
        <div className="seg" style={{ marginTop: 6 }}>
          {(['he', 'she', 'they'] as Pronoun[]).map((p) => (
            <button key={p} className={pronoun === p ? 'on' : ''} onClick={() => setPronoun(p)}>
              {p === 'he' ? 'He' : p === 'she' ? 'She' : 'They'}
            </button>
          ))}
        </div>
        <button className="btn primary" style={{ width: '100%', marginTop: 20, fontSize: 20 }} onClick={() => run(namePip, name, pronoun)}>
          That’s {name.trim() || 'Pip'}!
        </button>
      </div>
      </Band>
    </>
  );
}
