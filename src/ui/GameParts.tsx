// Pieces every mini-game screen shares: the header, the card before a round and the result card.
import type { ReactNode } from 'react';
import { BALANCE } from '../balance';
import type { Friend, Game, Place } from '../data';
import type { GameReward } from '../game/actions';
import { getState, t } from '../store';
import { Icon, SpriteFit, toast, useLayout, useNav } from './kit';

/** The header panel: the game's name, its host and place, and anything the game shows on the right. */
export function GameHeader({ g, p, host, children }: { g: Game; p: Place; host: Friend | null | undefined; children?: ReactNode }) {
  const lay = useLayout();
  return (
    <div className="abs panel row" style={{ left: 12, right: 12, top: 50 + lay.top, padding: '8px 12px', zIndex: 10 }}>
      {host ? <SpriteFit id={host.sprite} w={40} h={44} /> : <Icon id="star" size={32} />}
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="display" style={{ fontSize: 19 }}>
          {g.name}
        </div>
        <div className="small muted">
          {host ? `with ${host.name}` : 'on your own'} · {p.name}
        </div>
      </div>
      {children}
    </div>
  );
}

/** The card before a round: the game's picture, how to play, its Energy cost, Back and Start. */
export function GameIntro({ g, onStart, onBack, children }: { g: Game; onStart: () => void; onBack: () => void; children: ReactNode }) {
  const lay = useLayout();
  return (
    <div className="abs panel" style={{ left: 24, right: 24, top: 200 + lay.top, padding: 20, textAlign: 'center', zIndex: 30 }}>
      <SpriteFit id={g.card} w={280} h={146} style={{ borderRadius: 14, border: '2.5px solid var(--ink)' }} />
      <h2 className="h2" style={{ marginTop: 10 }}>
        {t(g.description).replace(/\bPip's\b/g, `${getState().pip.name}'s`)}
      </h2>
      <p className="small muted" style={{ margin: '6px 0 14px' }}>
        {children} Costs <Icon id="bolt" size={14} />
        {g.energyCost} Energy.
      </p>
      <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
        <button className="btn" onClick={onBack}>
          Back
        </button>
        <button className="btn primary" onClick={onStart}>
          ▶ Start
        </button>
      </div>
    </div>
  );
}

/** The card after a round: stars, what was earned, the daily task, and Back or Again. */
export function GameResult({ g, p, reward, summary, onAgain }: { g: Game; p: Place; reward: GameReward; summary: ReactNode; onAgain: () => void }) {
  const nav = useNav();
  const lay = useLayout();
  return (
    <div className="abs panel" style={{ left: 24, right: 24, top: 170 + lay.top, padding: 20, textAlign: 'center', zIndex: 30, animation: 'pop 300ms ease-out' }}>
      <div style={{ fontSize: 44, letterSpacing: 6, color: 'var(--butter)', WebkitTextStroke: '2px var(--ink)' }}>
        {'★'.repeat(reward.stars)}
        <span style={{ color: 'var(--parchment)' }}>{'★'.repeat(3 - reward.stars)}</span>
      </div>
      <h1 className="h1">{reward.stars === 3 ? 'Brilliant!' : reward.stars === 2 ? 'Well played!' : 'What fun!'}</h1>
      <p className="muted" style={{ margin: '4px 0 12px' }}>
        {summary}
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
            onAgain();
          }}
        >
          Again
        </button>
      </div>
    </div>
  );
}
