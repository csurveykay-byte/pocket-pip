import { BALANCE } from '../balance';
import { xpToNext } from '../game/progress';
import { formatDayTime, isNight } from '../game/time';
import { clock } from '../game/clock';
import { useGame } from '../store';
import { useDev } from './DevPanel';
import { Avatar, comingSoon, Icon, lookOf, useLongPress, useNav } from './kit';
import type { NeedId } from '../data';

export function NameCard() {
  const s = useGame();
  const nav = useNav();
  const pct = (s.xp / xpToNext(s.level)) * 100;
  return (
    <button className="abs panel namecard" onClick={() => nav.go({ name: 'journal' })} style={{ cursor: 'pointer' }}>
      <Avatar look={lookOf(s)} size={40} />
      <div style={{ textAlign: 'left', flex: 1, minWidth: 0 }}>
        <div className="display" style={{ fontSize: 17, lineHeight: '19px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {s.pip.name}
        </div>
        <div className="row" style={{ gap: 5, fontSize: 12, fontWeight: 800 }}>
          Lv {s.level}
          <div className="xpbar grow" style={{ height: 9 }}>
            <div style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
    </button>
  );
}

/** Seeds and dewdrops. Long-press the seed counter for the dev panel. */
export function Currencies({ seedsOnly = false, top = 58 }: { seedsOnly?: boolean; top?: number }) {
  const s = useGame();
  const openDev = useDev();
  const lp = useLongPress(openDev);
  return (
    <>
      <div className="abs pill seedpill" style={{ right: seedsOnly ? 12 : 84, top }} {...lp.handlers} onClick={() => !lp.wasLong() && comingSoon('Buying seeds')}>
        <Icon id="seed" size={20} />
        <span style={{ fontSize: 16 }}>{s.seeds.toLocaleString('en-GB')}</span>
        <span className="plus">+</span>
      </div>
      {!seedsOnly && (
        <button className="abs pill dewpill" style={{ top }} onClick={() => comingSoon('Dewdrop purchases')}>
          <Icon id="dew" size={18} />
          <span style={{ fontSize: 16 }}>{s.dewdrops}</span>
        </button>
      )}
    </>
  );
}

export function DayTimePill() {
  useGame();
  const now = clock.now();
  return (
    <div className="abs pill" style={{ left: 12, top: 116, height: 36 }}>
      <Icon id={isNight(now) ? 'moon' : 'sun'} size={20} />
      <span style={{ fontSize: 15 }}>{formatDayTime(now)}</span>
    </div>
  );
}

export function IconButtons({ map = true, gift = true, top = 116 }: { map?: boolean; gift?: boolean; top?: number }) {
  const nav = useNav();
  const btns: { id: string; label: string; onClick: () => void }[] = [];
  if (map) btns.push({ id: 'map', label: 'Map', onClick: () => nav.go({ name: 'map' }) });
  if (gift) btns.push({ id: 'gift', label: 'Gifts', onClick: () => comingSoon('Gifts') });
  btns.push({ id: 'camera', label: 'Photos', onClick: () => comingSoon('Photos') });
  btns.push({ id: 'gear', label: 'Settings', onClick: () => comingSoon('Settings') });
  return (
    <div className="abs row" style={{ right: 12, top, gap: 8 }}>
      {btns.map((b) => (
        <button key={b.id} className="btn icon" aria-label={b.label} onClick={b.onClick}>
          <Icon id={b.id} size={26} />
        </button>
      ))}
    </div>
  );
}

export const NEED_ICONS: Record<NeedId, string> = { tummy: 'apple', joy: 'star', energy: 'bolt', clean: 'sandbath' };
export const NEED_NAMES: Record<NeedId, string> = { tummy: 'Tummy', joy: 'Joy', energy: 'Energy', clean: 'Clean' };

export function NeedsBar({ top = 632 }: { top?: number }) {
  const s = useGame();
  return (
    <div className="abs panel needsbar" style={{ top }}>
      {(['tummy', 'joy', 'energy', 'clean'] as NeedId[]).map((k) => (
        <div className="need" key={k}>
          <div className="nm">
            <Icon id={NEED_ICONS[k]} size={18} />
            {NEED_NAMES[k]}
          </div>
          <div className="bar" style={{ height: 12 }}>
            <div style={{ width: `${s.needs[k]}%`, background: `var(--need-${k})` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export const needLow = (v: number) => v < BALANCE.dockBadgeBelow;
