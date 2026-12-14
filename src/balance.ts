// Every tunable rule and rate in Pocket Pip lives here. Prices, item effects,
// unlock levels and lines live in handover/data/*.json instead.

const MIN = 60_000;
const HOUR = 60 * MIN;

export const BALANCE = {
  // ── Needs ────────────────────────────────────────────────────────────
  /** Hours for each need to drain from 100 to 0 while Pip is awake. */
  drainHoursAwake: { tummy: 3.5, joy: 4, energy: 6, clean: 10 },
  /** While asleep Tummy, Joy and Clean drain at this fraction of the awake rate. */
  sleepDrainFactor: 0.5,
  /** Hours for Energy to refill from 0 to 100 while asleep. */
  energyRefillHours: 2,
  /** The dock shows a "!" badge on Feed, Bath or Sleep below this. */
  dockBadgeBelow: 30,
  /** Pip turns food away at or above this Tummy (the tonic is always taken). */
  fullTummyAt: 95,

  // ── Night ────────────────────────────────────────────────────────────
  nightStartHour: 21,
  nightEndHour: 7,

  // ── Sleep ────────────────────────────────────────────────────────────
  /** A sleep of at least this long pays Rest once. */
  restSleepMinMs: 30 * MIN,
  restPerSleep: 4,
  restSleepsPerDay: 2,

  // ── Poorly ───────────────────────────────────────────────────────────
  /** Awake time with Tummy, Joy or Clean at 0 before Pip gets the sniffles. */
  poorlyAfterMs: 6 * HOUR,
  mollyTonicPerDay: 1,

  // ── First run ────────────────────────────────────────────────────────
  hatchTapMin: 5,
  hatchTapMax: 8,
  traitsPicked: 3,
  nameMaxLength: 12,

  // ── Petting ──────────────────────────────────────────────────────────
  pet: { joy: 3, affection: 1, cooldownMs: 60_000, affectionCapPerDay: 10 },

  // ── Wheel ────────────────────────────────────────────────────────────
  wheel: {
    joyPerMin: 2,
    energyPerMin: 1,
    maxRunMs: 1 * MIN,
    /** A run shorter than this pays no Affection or XP and doesn't count as play. */
    minRunMs: 10_000,
    stopAtEnergy: 10,
    affectionPerRun: 2,
    fps: 10,
    frames: 6,
    degPerFrame: 7.5,
  },

  // ── Yarn ball ────────────────────────────────────────────────────────
  yarn: { durationMs: 20_000, joy: 6, affection: 2, cooldownMs: 10 * MIN },

  // ── Feeding ──────────────────────────────────────────────────────────
  appetitePerFood: 2,
  biteMs: 450, // three bites

  // ── Sand bath ────────────────────────────────────────────────────────
  bath: {
    perRoll: 14,
    rollFrameMs: 120,
    rollFrames: 6,
    rewardIfCleanBelow: 60,
    rewardJoy: 10,
    rewardSeeds: 15,
  },

  // ── Boosts ───────────────────────────────────────────────────────────
  /** Per + of strength: 1 = +10%, 2 = +20%, 3 = +30%. */
  boostPerStrength: 0.1,
  boostCap: 0.5,

  // ── Growth ───────────────────────────────────────────────────────────
  sproutlingAfterCareDay: 3,
  evolveAtCareDay: 10,
  evolutionMomentMs: 3000,

  // ── XP and levels ────────────────────────────────────────────────────
  xp: {
    feed: 2,
    pet: 1,
    wheelRun: 3,
    yarn: 3,
    bath: 5,
    sleep: 3,
    gardenAction: 1,
    careDay: 25,
    perStar: 4,
    placeTask: 5,
    gardenTask: 2,
  },
  /** XP needed to go from level L to L+1. A care day a day plus a few
   *  mini-games (~90 XP a day) reaches Lv 12 by care day 10 and Lv 15 in about two weeks. */
  xpToNext: (level: number) => 40 + 6 * level,
  maxLevel: 50,

  // ── Mini-game stub ───────────────────────────────────────────────────
  stub: {
    durationMs: 30_000,
    starsAt: [10, 20, 30] as const,
    spawnEveryMs: 650,
    fallMs: 2600,
    firstRoundSeedMultiplier: 2,
    /** Care-stat nudge share for 1, 2 and 3 stars. */
    careShareByStars: [1 / 3, 2 / 3, 1] as const,
    dewdropGame: 'lily-pad-hop',
    dewdropsAt3Stars: 1,
  },

  // ── Seed Shower (Sunflower Meadow) ───────────────────────────────────
  // Distances are design px (390 × 844), times ms, speeds px a second.
  seedShower: {
    durationMs: 45_000,
    /** Seeds Pip's cheeks hold before he must stash. The cheek meter shows them in 4 segments. */
    cheekSlots: 12,
    meterSegments: 4,
    /** Cheek drawing by seeds held: little from 1, half from 4, full from 8. */
    cheekStages: [1, 4, 8] as const,
    goldenValue: 5,
    pipSpeed: 560,
    pipMinX: 44,
    pipMaxX: 346,
    /** Where the three sunflowers' heads are, and how close a tap must be to shake one. */
    flowerX: [70, 195, 320] as const,
    headY: 212,
    tapRadius: 62,
    /** Before a flower ripens: first time, then after each regrow. */
    firstRipeMs: [250, 1500] as const,
    idleMs: [900, 2600] as const,
    shakeMs: 900,
    pickedMs: 1800,
    seedsPerShake: [5, 7] as const,
    petalsPerShake: [1, 2] as const,
    goldenChance: 0.14,
    gravity: 560,
    goldenGravity: 400,
    petalSpeed: 75,
    /** A seed is caught if it crosses the top of Pip's head within this distance of his middle. */
    catchHalfWidth: 36,
    catchLineY: 648,
    groundY: 716,
    /** Stash animation: squeeze, pour, done. The seeds reach the basket at the end of pour. */
    stashMs: [180, 420, 260] as const,
    overflowMs: 700,
    /** Seeds in the basket for 2 and 3 stars (1 star always). */
    starsAt: [40, 80] as const,
  },

  // ── Daily tasks ──────────────────────────────────────────────────────
  placeTaskSeeds: 20,
  placeTaskRounds: 3,
  gardenTaskSeeds: 10,
  gardenTasksPerDay: 3,

  // ── Garden ───────────────────────────────────────────────────────────
  /** Grow times in minutes, watered on time. Overrides garden-seeds.json if set. */
  gardenGrowMinutes: { sunflower: 60, 'flower-bush': 120, 'apple-tree': 180 } as Record<string, number>,
  gardenRegrowMinutes: { 'apple-tree': 120 } as Record<string, number>,
  starterPlots: 2,
  plotsPerVeggieBed: 2,

  // ── Inventory ────────────────────────────────────────────────────────
  /** How many of an item can be owned. Everything else is one each. */
  itemMaxOwned: { 'veggie-bed': 2 } as Record<string, number>,
  maxQuantityPerPurchase: 20,

  // ── Simulation ───────────────────────────────────────────────────────
  simStepMs: MIN,
  /** Offline catch-up replays at most this much time. */
  maxCatchUpMs: 30 * 24 * HOUR,
} as const;

export type Balance = typeof BALANCE;
export const MINUTE = MIN;
export const HOUR_MS = HOUR;
