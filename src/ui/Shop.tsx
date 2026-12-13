import type { Boost } from '../data';
import { useNav } from './kit';

const PLUS = ['', '+', '++', '+++'];
export function boostLabel(b: Boost): string {
  const name = b.target[0].toUpperCase() + b.target.slice(1);
  return `${name} ${PLUS[b.strength] ?? '+'}${b.atNight ? ' at night' : ''}`;
}

export function Shop(_props: any) {
  const nav = useNav();
  return (
    <div className="screen" style={{ padding: 80 }}>
      <button className="btn" onClick={nav.back}>Back</button>
    </div>
  );
}
