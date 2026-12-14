import { useEffect, useState } from 'react';
import { BALANCE } from '../balance';
import { STAGES } from '../data';
import { finishEvolution } from '../game/actions';
import { run, useGame } from '../store';
import { sprite } from '../sprites';
import { Band, lookOf, PipSprite, SpriteFit, useLayout, useNav } from './kit';

/** About 3 seconds: glow, sparkles, reveal. Then a card with the new form. */
export function Evolution() {
  const s = useGame();
  const nav = useNav();
  const [phase, setPhase] = useState<'glow' | 'reveal'>('glow');
  const form = s.ui.pendingEvolution!;
  useEffect(() => {
    const id = window.setTimeout(() => setPhase('reveal'), BALANCE.evolutionMomentMs * 0.6);
    return () => window.clearTimeout(id);
  }, []);
  const fx = sprite('fx.evolution');
  const name = STAGES.find((x) => x.id === form)?.name ?? form;
  const before = { ...lookOf(s), stage: 'sproutling' };
  // Pip and the card end about y 710; on a short screen they rise just enough to fit.
  const lay = useLayout();
  return (
    <div className="abs" style={{ inset: 0, zIndex: 980, background: 'radial-gradient(circle at 50% 42%, #FFF9EE 0%, #F4C95D 55%, #C98E5A 100%)', animation: 'fade 400ms' }}>
      <style>{`
        @keyframes evoGlow { 0% { filter: brightness(1) } 70% { filter: brightness(3) saturate(0) } 100% { filter: brightness(6) saturate(0); transform: scale(1.1) } }
        @keyframes evoReveal { 0% { filter: brightness(6) saturate(0); transform: scale(1.15) } 100% { filter: none; transform: scale(1) } }
        @keyframes sparkle { 0% { transform: scale(0) rotate(0) ; opacity: 0 } 50% { opacity: 1 } 100% { transform: scale(1.2) rotate(90deg) translateY(-30px); opacity: 0 } }
      `}</style>
      <Band dy={lay.fit(710)}>
      {!fx.placeholder && <SpriteFit def={fx} w={320} h={320} style={{ position: 'absolute', left: 35, top: 160 }} />}
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            left: 195 + Math.cos(i * 0.9) * (90 + (i % 3) * 30) - 12,
            top: 320 + Math.sin(i * 0.9) * (90 + (i % 3) * 30) - 12,
            fontSize: 24,
            color: '#fff',
            textShadow: '0 0 6px #F4C95D',
            animation: `sparkle 1.2s ${i * 0.12}s ease-out infinite`,
          }}
        >
          ✦
        </span>
      ))}
      <div className="pip abs" style={{ left: 85, top: 210, width: 220, height: 231 }}>
        <div style={{ animation: phase === 'glow' ? `evoGlow ${BALANCE.evolutionMomentMs * 0.6}ms ease-in forwards` : 'evoReveal 900ms ease-out forwards', position: 'absolute', inset: 0 }}>
          <PipSprite look={phase === 'glow' ? before : lookOf(s)} width={220} />
        </div>
      </div>
      {phase === 'reveal' && (
        <div className="abs panel" style={{ left: 30, right: 30, top: 500, padding: 20, textAlign: 'center', animation: 'pop 400ms ease-out' }}>
          <h1 className="h1">{s.pip.name} became {name}!</h1>
          <p className="muted">{STAGES.find((x) => x.id === form)?.description}</p>
          <div className="row" style={{ justifyContent: 'center', gap: 10 }}>
            <button className="btn" onClick={() => run(finishEvolution)}>
              Lovely
            </button>
            <button
              className="btn primary"
              onClick={() => {
                run(finishEvolution);
                nav.go({ name: 'journal', tab: 'growth' });
              }}
            >
              See journal
            </button>
          </div>
        </div>
      )}
      </Band>
    </div>
  );
}
