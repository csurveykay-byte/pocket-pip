import { useState } from 'react';
import { STAGES, type CareStatId } from '../data';
import { rename } from '../game/actions';
import { careDaysLeft, careShares, isFinalStage, leadingStat, xpToNext } from '../game/progress';
import { formatDate } from '../game/time';
import { BALANCE } from '../balance';
import { run, useGame } from '../store';
import { Avatar, Band, Bar, comingSoon, Icon, Modal, PipSprite, toast, useLayout, useNav, useSceneBg } from './kit';
import type { GameState, StageId } from '../game/types';

const FORM: Record<CareStatId, StageId> = { affection: 'blossom', appetite: 'berry', rest: 'forest' };
const FORM_NAME: Record<CareStatId, string> = { affection: 'Blossom', appetite: 'Berry', rest: 'Forest' };
const stageName = (id: string) => STAGES.find((x) => x.id === id)?.name ?? id;
const TRAIT_ICONS = ['star', 'dew', 'seed', 'moon', 'heart', 'sun'];

export function Journal({ initialTab }: { initialTab?: 'profile' | 'growth' | 'memories' }) {
  const s = useGame();
  const nav = useNav();
  useSceneBg(null, '#FBF3E4');
  const lay = useLayout();
  const [tab, setTab] = useState(initialTab ?? 'profile');
  const [renaming, setRenaming] = useState(false);
  return (
    <div className="screen dots" style={{ background: 'var(--paper)' }}>
      <Band dy={lay.top}>
      <button className="btn square abs" style={{ left: 12, top: 52 }} onClick={nav.back} aria-label="Back">
        ‹
      </button>
      {/* The title spans the page, so it lets taps through to the buttons either side. */}
      <h1 className="h1 abs" style={{ left: 0, right: 0, top: 58, textAlign: 'center', pointerEvents: 'none' }}>
        {s.pip.name}'s journal
      </h1>
      <button className="btn square abs" style={{ right: 12, top: 52 }} onClick={() => setRenaming(true)} aria-label="Rename">
        <Icon id="pencil" size={26} />
      </button>
      <div className="abs seg" style={{ left: 12, right: 12, top: 110, background: 'var(--parchment)' }}>
        {(['profile', 'growth', 'memories'] as const).map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => (t === 'memories' ? comingSoon('Memories') : setTab(t))}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      </Band>
      <div className="abs scroll" style={{ left: 12, right: 12, top: 166 + lay.top, bottom: 100 }}>
        {tab === 'profile' && <Profile s={s} />}
        <Growth s={s} />
      </div>
      <div className="abs row" style={{ left: 12, right: 12, bottom: 22, gap: 12 }}>
        <button className="btn primary grow" style={{ height: 56, fontSize: 20 }} onClick={() => comingSoon('Gifts')}>
          <Icon id="gift" size={26} /> Give a gift
        </button>
        <button className="btn" style={{ height: 56, fontSize: 20 }} onClick={() => comingSoon('Photos')}>
          <Icon id="camera" size={26} /> Photo
        </button>
      </div>
      {renaming && <Rename onClose={() => setRenaming(false)} />}
    </div>
  );
}

function Profile({ s }: { s: GameState }) {
  const need = xpToNext(s.level);
  return (
    <div className="panel" style={{ padding: 14, marginBottom: 12 }}>
      <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
        <div className="panel dots" style={{ width: 130, height: 140, background: '#E6F0F1', position: 'relative', flex: 'none', borderRadius: 18, overflow: 'hidden' }}>
          <div className="pip idle" style={{ position: 'absolute', left: 5, top: 8, width: 120, height: 126 }}>
            <PipSprite look={{ stage: s.pip.stage, coat: s.pip.coat, scarf: s.pip.scarf }} width={120} />
          </div>
        </div>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="h1" style={{ fontSize: 34, lineHeight: '40px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {s.pip.name}
          </div>
          <div style={{ fontWeight: 800, color: 'var(--bark)', fontSize: 14 }}>
            {stageName(s.pip.stage)} · Day {s.care.careDays} · Born {s.pip.bornAt ? formatDate(s.pip.bornAt) : '—'}
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <span className="chip" style={{ background: 'var(--sage)', fontSize: 15 }}>
              Lv {s.level}
            </span>
            <div className="grow">
              <Bar value={(s.xp / need) * 100} color="var(--leaf)" height={14} />
            </div>
          </div>
          <div className="small muted" style={{ marginTop: 4 }}>
            {s.xp.toLocaleString('en-GB')} / {need.toLocaleString('en-GB')} xp to Lv {s.level + 1}
          </div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 12, flexWrap: 'wrap', gap: 6 }}>
        {s.pip.traits.map((t, i) => (
          <span key={t} className="chip" style={{ fontSize: 14, padding: '4px 10px' }}>
            <Icon id={TRAIT_ICONS[i % TRAIT_ICONS.length]} size={16} /> {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function Growth({ s }: { s: GameState }) {
  const final = isFinalStage(s.pip.stage);
  const tracking = s.pip.stage === 'sproutling' || final;
  const shares = careShares(s);
  const lead = final ? (Object.keys(FORM) as CareStatId[]).find((k) => FORM[k] === s.pip.stage)! : leadingStat(s);
  const left = careDaysLeft(s);
  const path: { stage: string; label: string; sub: string; state: 'done' | 'now' | 'next' }[] = [
    { stage: 'seed', label: 'Seed', sub: 'Day 0', state: 'done' },
    { stage: 'pipling', label: 'Pipling', sub: 'Day 1', state: s.pip.stage === 'pipling' ? 'now' : 'done' },
    { stage: 'sproutling', label: 'Sproutling', sub: `Day ${BALANCE.sproutlingAfterCareDay + 1}`, state: s.pip.stage === 'pipling' ? 'next' : s.pip.stage === 'sproutling' ? 'now' : 'done' },
    { stage: final ? s.pip.stage : '???', label: final ? stageName(s.pip.stage).replace(' Pip', '') : '???', sub: `Day ${BALANCE.evolveAtCareDay}`, state: final ? 'now' : 'next' },
  ];
  return (
    <div className="panel" style={{ padding: 14 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {path.map((p, i) => (
          <div key={i} style={{ textAlign: 'center', width: 78 }}>
            <div style={{ position: 'relative', width: 64, height: 64, margin: '0 auto' }}>
              {p.stage === '???' ? (
                <div style={{ width: 64, height: 64, borderRadius: '50%', border: '3px dashed var(--oak)', display: 'grid', placeItems: 'center', fontSize: 26, color: 'var(--oak)' }} className="display">
                  ?
                </div>
              ) : (
                <div style={{ borderRadius: '50%', boxShadow: p.state === 'now' ? '0 0 0 4px var(--butter)' : undefined }}>
                  <Avatar look={{ stage: p.stage, coat: s.pip.coat, scarf: s.pip.scarf }} size={64} />
                </div>
              )}
              {p.state === 'done' && (
                <span className="badge" style={{ background: 'var(--leaf)', top: 'auto', bottom: -4, right: -4 }}>
                  ✓
                </span>
              )}
            </div>
            <div className="display" style={{ fontSize: 15, marginTop: 4 }}>
              {p.label}
            </div>
            <div className="small muted">{p.state === 'now' ? 'Now' : p.sub}</div>
          </div>
        ))}
      </div>
      <hr style={{ border: 'none', borderTop: '2px solid var(--parchment)', margin: '12px 0' }} />
      {!tracking ? (
        <p style={{ margin: 0, fontWeight: 700 }}>Care style is tracked from Sproutling (care day {BALANCE.sproutlingAfterCareDay + 1}).</p>
      ) : (
        <>
          <div className="row" style={{ marginBottom: 8 }}>
            <span className="h2 grow" style={{ fontSize: 19 }}>
              {final ? `Grew into ${stageName(s.pip.stage)}` : Object.values(s.care.stats).some((v) => v > 0) ? `Leaning toward ${FORM_NAME[lead]}` : 'No lean yet'}
            </span>
            <span className="small" style={{ fontWeight: 800, color: 'var(--bark)' }}>
              {final ? 'All grown up' : `${left} ${left === 1 ? 'day' : 'days'} left`}
            </span>
          </div>
          {(['affection', 'appetite', 'rest'] as CareStatId[]).map((k) => (
            <div key={k} className="row" style={{ marginBottom: 10 }}>
              <Avatar look={{ stage: FORM[k], coat: s.pip.coat, scarf: s.pip.scarf }} size={40} />
              <div className="grow">
                <div className="row" style={{ fontWeight: 800 }}>
                  <span className="grow">
                    {k[0].toUpperCase() + k.slice(1)} → {FORM_NAME[k]}
                  </span>
                  {shares[k]}%
                </div>
                <Bar value={shares[k]} color={`var(--care-${k})`} height={14} />
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function Rename({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const [name, setName] = useState(s.pip.name);
  return (
    <Modal onClose={onClose}>
      <h2 className="h2">Rename</h2>
      <input className="text" style={{ margin: '12px 0' }} value={name} maxLength={BALANCE.nameMaxLength} onChange={(e) => setName(e.target.value)} autoFocus aria-label="Name" />
      <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
        <button className="btn" onClick={onClose}>
          Cancel
        </button>
        <button
          className="btn primary"
          onClick={() => {
            run(rename, name);
            toast(`Hello, ${name.trim() || 'Pip'}!`);
            onClose();
          }}
        >
          Save
        </button>
      </div>
    </Modal>
  );
}
