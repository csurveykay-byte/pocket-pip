import type { CareStatId, NeedId } from '../data';

export type StageId = 'seed' | 'pipling' | 'sproutling' | 'blossom' | 'berry' | 'forest';
export type Pronoun = 'he' | 'she' | 'they';
export type Needs = Record<NeedId, number>;
export type CareStats = Record<CareStatId, number>;

/** One placed item. (x, y) is its point in design px, drawn by its kind's anchor rule (see data/slots.json). */
export interface PlacedThing {
  uid: string;
  item: string;
  x: number;
  y: number;
  /** Layer, set when the player moves it in front of or behind something. Without it, things are
   *  layered by where their feet are (lower on screen = in front). Same scale as foot y. */
  z?: number;
}

export interface Plot {
  /** garden-seeds.json id */
  crop: string;
  /** 'grow' = first crop, 'regrow' = apple tree fruiting again */
  phase: 'grow' | 'regrow';
  /** Growth time banked so far, in ms (only accrues while watered). */
  grownMs: number;
  /** Growth is paused until the plot is watered. */
  needsWater: boolean;
  /** Has the halfway watering been asked for this crop? */
  halfwayAsked: boolean;
  ready: boolean;
  plantedAt: number;
}

export interface DailyTaskProgress {
  id: string;
  progress: number;
  done: boolean;
}

export interface GameState {
  schemaVersion: number;
  createdAt: number;
  /** Simulation time: everything up to here has been applied. */
  lastTick: number;
  /** Dev clock offset (ms added to the device clock). */
  clockOffsetMs: number;
  /** Local day key ("2026-12-13") of the last daily reset. */
  dayKey: string;

  firstRun: {
    stage: 'seed' | 'naming' | 'tip' | 'done';
    taps: number;
    hatchOnTap: number;
  };

  pip: {
    name: string;
    pronoun: Pronoun;
    stage: StageId;
    bornAt: number | null;
    traits: string[];
    coat: string;
    scarf: string;
  };

  needs: Needs;

  sleep: {
    asleep: boolean;
    since: number;
    /** Dozed off where he stood (Energy hit 0) rather than put to bed. */
    dozed: boolean;
    /** This sleep has already paid its Rest. */
    restPaid: boolean;
    restCountToday: number;
  };

  poorly: {
    is: boolean;
    /** Awake time with Tummy, Joy or Clean at 0, in ms. */
    zeroMs: number;
    since: number | null;
  };

  care: {
    stats: CareStats;
    lastRaised: CareStatId | null;
    careDays: number;
    lastCareDayKey: string | null;
    fedToday: boolean;
    playedToday: boolean;
    petAffectionToday: number;
    evolvedAt: number | null;
  };

  level: number;
  xp: number;
  seeds: number;
  dewdrops: number;

  inventory: {
    /** food id → count (shop food, harvested food, the tonic) */
    food: Record<string, number>;
    /** garden-seed.<plant> → count */
    gardenSeeds: Record<string, number>;
    /** item id → count owned */
    items: Record<string, number>;
    coats: string[];
    scarves: string[];
  };

  /** Decor in the room and the garden, each at the point the player put it. */
  placed: {
    home: PlacedThing[];
    garden: PlacedThing[];
  };

  wheel: { running: boolean; startedAt: number };
  yarn: { playingUntil: number; cooldownUntil: number };
  pet: { cooldownUntil: number };

  garden: {
    plots: Record<string, Plot | null>;
    tasks: DailyTaskProgress[];
  };

  places: {
    visited: string[];
    /** place id → rounds' progress today */
    taskProgress: Record<string, number>;
    taskDone: Record<string, boolean>;
  };

  games: { playedToday: string[] };

  molly: { lastTonicDay: string | null; cardPending: boolean };

  ui: {
    installHintDismissed: boolean;
    /** A final form waiting for its evolution moment. */
    pendingEvolution: StageId | null;
  };
}

export type GameEvent =
  | { type: 'toast'; text: string }
  | { type: 'float'; text: string }
  | { type: 'levelUp'; level: number; unlocks: string[] }
  | { type: 'careDay'; day: number }
  | { type: 'stage'; stage: StageId }
  | { type: 'evolve'; stage: StageId }
  | { type: 'woke' }
  | { type: 'dozed' }
  | { type: 'poorly' }
  | { type: 'molly' }
  | { type: 'cropReady'; plot: string; crop: string }
  | { type: 'taskDone'; text: string; seeds: number };

export interface Result {
  state: GameState;
  events: GameEvent[];
  /** Set when an action was refused; the UI shows it as a toast. */
  error?: string;
}
