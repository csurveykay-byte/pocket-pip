import { createContext, useContext, useState } from 'react';
import { clock } from '../game/clock';
import {
  devAddCurrency,
  devCurePoorly,
  devNextCareDay,
  devRipenAll,
  devSetCareStats,
  devSetLevel,
  devSetNeeds,
  devSetStage,
  devTriggerPoorly,
} from '../game/dev';
import { formatDate, formatDayTime } from '../game/time';
import type { StageId } from '../game/types';
import { devFastForward, devResetClock, devResetSave, devSetHour, devSetMonth, run, useGame } from '../store';
import { Sheet } from './kit';
import type { CareStatId, NeedId } from '../data';

export const DevCtx = createContext<() => void>(() => {});
export const useDev = () => useContext(DevCtx);

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div style={{ margin: '10px 0' }}>
    <div className="label muted" style={{ marginBottom: 4 }}>
      {label}
    </div>
    <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
      {children}
    </div>
  </div>
);

export function DevPanel({ onClose }: { onClose: () => void }) {
  const s = useGame();
  const [level, setLevel] = useState(String(s.level));
  const [xp, setXp] = useState(String(s.xp));
  const [confirmReset, setConfirmReset] = useState(false);
  const now = clock.now();
  const B = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
    <button className="btn sm" onClick={onClick}>
      {children}
    </button>
  );
  return (
    <Sheet onClose={onClose} title="Dev panel">
      <div className="small muted">
        Clock: {formatDayTime(now)} · {formatDate(now)} {new Date(now).getFullYear()} {clock.offset ? `(offset ${(clock.offset / 3_600_000).toFixed(1)} h)` : ''}
        <br />
        Stage {s.pip.stage} · care day {s.care.careDays} · {s.sleep.asleep ? 'asleep' : 'awake'} · {s.poorly.is ? 'poorly' : 'well'} · zero{' '}
        {Math.round(s.poorly.zeroMs / 60000)} min
      </div>

      <Row label="Needs">
        {(['tummy', 'joy', 'energy', 'clean'] as NeedId[]).map((k) => (
          <label key={k} style={{ width: '100%' }} className="row">
            <span style={{ width: 60 }}>{k}</span>
            <input type="range" min={0} max={100} value={Math.round(s.needs[k])} className="grow" onChange={(e) => run(devSetNeeds, { [k]: Number(e.target.value) })} />
            <span style={{ width: 30, textAlign: 'right' }}>{Math.round(s.needs[k])}</span>
          </label>
        ))}
        <B onClick={() => run(devSetNeeds, { tummy: 100, joy: 100, energy: 100, clean: 100 })}>All full</B>
        <B onClick={() => run(devSetNeeds, { tummy: 0, joy: 0, clean: 0 })}>Empty (not Energy)</B>
      </Row>

      <Row label="Currency">
        <B onClick={() => run(devAddCurrency, 100, 0)}>+100 seeds</B>
        <B onClick={() => run(devAddCurrency, 1000, 0)}>+1,000 seeds</B>
        <B onClick={() => run(devAddCurrency, -s.seeds, 0)}>0 seeds</B>
        <B onClick={() => run(devAddCurrency, 0, 10)}>+10 dewdrops</B>
      </Row>

      <Row label="Level and XP">
        <input className="text" style={{ width: 80, fontSize: 16, padding: 6 }} value={level} onChange={(e) => setLevel(e.target.value)} inputMode="numeric" />
        <input className="text" style={{ width: 80, fontSize: 16, padding: 6 }} value={xp} onChange={(e) => setXp(e.target.value)} inputMode="numeric" />
        <B onClick={() => run(devSetLevel, Number(level) || 1, Number(xp) || 0)}>Set</B>
        <B onClick={() => run(devSetLevel, 15, 0)}>Lv 15</B>
        <B onClick={() => run(devSetLevel, 30, 0)}>Lv 30</B>
      </Row>

      <Row label="Time">
        {[1, 3, 6, 12, 24].map((h) => (
          <B key={h} onClick={() => devFastForward(h)}>
            +{h} h
          </B>
        ))}
        <select className="btn sm" value="" onChange={(e) => e.target.value && devSetHour(Number(e.target.value))}>
          <option value="">Time of day…</option>
          {[6, 7, 9, 12, 15, 17, 19, 20, 21, 23, 0, 3].map((h) => (
            <option key={h} value={h}>
              {h}:00
            </option>
          ))}
        </select>
        <select className="btn sm" value="" onChange={(e) => e.target.value && devSetMonth(Number(e.target.value))}>
          <option value="">Month…</option>
          {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <B onClick={devResetClock}>Real time</B>
      </Row>

      <Row label="Growth">
        <B onClick={() => run(devNextCareDay)}>Next care day</B>
        {(['pipling', 'sproutling', 'blossom', 'berry', 'forest'] as StageId[]).map((st) => (
          <B key={st} onClick={() => run(devSetStage, st)}>
            {st}
          </B>
        ))}
      </Row>
      <Row label={`Care stats (A ${s.care.stats.affection} · Ap ${s.care.stats.appetite} · R ${s.care.stats.rest})`}>
        {(['affection', 'appetite', 'rest'] as CareStatId[]).map((k) => (
          <B key={k} onClick={() => run(devSetCareStats, { [k]: s.care.stats[k] + 10 }, k)}>
            {k} +10
          </B>
        ))}
        <B onClick={() => run(devSetCareStats, { affection: 0, appetite: 0, rest: 0 })}>Zero</B>
      </Row>

      <Row label="Poorly and garden">
        <B onClick={() => run(devTriggerPoorly)}>Trigger poorly</B>
        <B onClick={() => run(devCurePoorly)}>Cure</B>
        <B onClick={() => run(devRipenAll)}>Ripen all plots</B>
      </Row>

      <Row label="Save">
        {!confirmReset ? (
          <B onClick={() => setConfirmReset(true)}>Reset save…</B>
        ) : (
          <>
            <span>Start over from the seed?</span>
            <button
              className="btn sm"
              style={{ background: 'var(--badge)', color: '#fff' }}
              onClick={() => {
                void devResetSave();
                onClose();
              }}
            >
              Reset
            </button>
            <B onClick={() => setConfirmReset(false)}>Cancel</B>
          </>
        )}
      </Row>
    </Sheet>
  );
}
