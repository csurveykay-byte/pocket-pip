import { BALANCE } from '../balance';
import { item, type BoostTarget } from '../data';
import { isNight } from './time';
import type { GameState } from './types';

/** Total boost for a need or care stat from everything placed, capped (0 to 0.5). */
export function boostFor(state: GameState, target: BoostTarget, t: number): number {
  let total = 0;
  const night = isNight(t);
  for (const area of [state.placed.home, state.placed.garden]) {
    for (const id of Object.values(area)) {
      const b = item(id)?.boost;
      if (!b || b.target !== target) continue;
      if (b.atNight && !night) continue;
      total += b.strength * BALANCE.boostPerStrength;
    }
  }
  return Math.min(total, BALANCE.boostCap);
}
