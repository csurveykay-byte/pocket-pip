import { HOUR_MS, MINUTE } from '../src/balance';
import { finishTip, namePip, tapSeed } from '../src/game/actions';
import { newGame } from '../src/game/newGame';
import type { GameState } from '../src/game/types';

export const H = HOUR_MS;
export const M = MINUTE;

/** A local time on a fixed date (Wed 9 Dec 2026), whatever the test machine's zone. */
export function at(hour: number, minute = 0, dayOffset = 0): number {
  return new Date(2026, 11, 9 + dayOffset, hour, minute, 0, 0).getTime();
}

/** A freshly hatched, named Pip at `t` with full needs. */
export function hatched(t: number = at(9)): GameState {
  let s = newGame(t, () => 0); // hatches on the 5th tap
  for (let i = 0; i < 8 && s.firstRun.stage === 'seed'; i++) s = tapSeed(s, t).state;
  s = namePip(s, t, 'Pip', 'he').state;
  s = finishTip(s, t).state;
  s.needs = { tummy: 100, joy: 100, energy: 100, clean: 100 };
  return s;
}

export function sproutling(t: number = at(9)): GameState {
  const s = hatched(t);
  s.pip.stage = 'sproutling';
  s.care.careDays = 3;
  return s;
}

/** Wake Pip, clear the sniffles and set needs, as a caring player would have. */
export function refresh(s: GameState, needs: Partial<GameState['needs']> = {}): GameState {
  s.sleep.asleep = false;
  s.sleep.dozed = false;
  s.poorly = { is: false, zeroMs: 0, since: null };
  s.needs = { tummy: 50, joy: 80, energy: 100, clean: 80, ...needs };
  return s;
}
