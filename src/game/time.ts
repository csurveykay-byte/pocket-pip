import { BALANCE } from '../balance';

/** The device's local calendar day, e.g. "2026-12-13". */
export function dayKey(t: number): string {
  const d = new Date(t);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function localHour(t: number): number {
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60;
}

/** 9 pm to 7 am. */
export function isNight(t: number): boolean {
  const h = localHour(t);
  return h >= BALANCE.nightStartHour || h < BALANCE.nightEndHour;
}

/** Next local time strictly after t that is at the given hour (0-23). */
export function nextAtHour(t: number, hour: number): number {
  const d = new Date(t);
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, 0, 0, 0);
  if (c.getTime() <= t) c.setDate(c.getDate() + 1);
  return c.getTime();
}

export function nextMidnight(t: number): number {
  return nextAtHour(t, 0);
}

/** The next moment a time-of-day rule changes: midnight, 7 am or 9 pm. */
export function nextBoundary(t: number): number {
  return Math.min(nextMidnight(t), nextAtHour(t, BALANCE.nightEndHour), nextAtHour(t, BALANCE.nightStartHour));
}

export type TimeOfDay = 'Morning' | 'Midday' | 'Afternoon' | 'Dusk' | 'Evening' | 'Night';

/** Morning 5–11, Midday 11–14, Afternoon 14–17, Dusk 17–19, Evening 19–21, Night 21–5. */
export function timeOfDay(t: number): TimeOfDay {
  const h = localHour(t);
  if (h >= 5 && h < 11) return 'Morning';
  if (h >= 11 && h < 14) return 'Midday';
  if (h >= 14 && h < 17) return 'Afternoon';
  if (h >= 17 && h < 19) return 'Dusk';
  if (h >= 19 && h < 21) return 'Evening';
  return 'Night';
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatClock(t: number): string {
  const d = new Date(t);
  const h = d.getHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

export function formatDayTime(t: number): string {
  return `${DAYS[new Date(t).getDay()]} · ${formatClock(t)}`;
}

export function formatDate(t: number): string {
  const d = new Date(t);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function formatHour(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? 'am' : 'pm'}`;
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h} h ${m % 60} min`;
  }
  if (m >= 1) return `${m} min`;
  return `${s} s`;
}

export function formatMinSec(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
