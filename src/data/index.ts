// Typed access to the handover pack's data. Read straight from handover/data
// at build time so the pack stays the single source.
import foodsJson from '../../handover/data/foods.json';
import friendsJson from '../../handover/data/friends.json';
import gamesJson from '../../handover/data/games.json';
import gardenSeedsJson from '../../handover/data/garden-seeds.json';
import gardenTasksJson from '../../handover/data/garden-tasks.json';
import itemsJson from '../../handover/data/items.json';
import placesJson from '../../handover/data/places.json';
import plantsJson from '../../handover/data/plants.json';
import scarvesJson from '../../handover/data/scarves.json';
import skinsJson from '../../handover/data/skins.json';
import slotsJson from '../../handover/data/slots.json';
import stagesJson from '../../handover/data/stages.json';
import starterJson from '../../handover/data/starter.json';
import traitsJson from '../../handover/data/traits.json';
import tokensJson from '../../handover/tokens.json';

export type NeedId = 'tummy' | 'joy' | 'energy' | 'clean';
export type CareStatId = 'affection' | 'appetite' | 'rest';
export type BoostTarget = NeedId | CareStatId;

export interface Boost {
  target: BoostTarget;
  strength: number;
  atNight: boolean;
}

export interface Food {
  id: string;
  name: string;
  type: 'staple' | 'fresh' | 'treat' | 'harvest' | 'remedy';
  price: number | null;
  effects: Partial<Record<NeedId, number>>;
  description: string;
  forSale: boolean;
  sprite: string;
  cures?: string;
  shopGroup?: string;
}

export interface Item {
  id: string;
  name: string;
  group: string;
  shopTab: 'furniture' | 'decor' | 'plants';
  price: number | null;
  currency: 'seeds' | 'dewdrops';
  unlockLevel: number | null;
  slot: string;
  boost: Boost | null;
  starter?: boolean;
  forSale: boolean;
  sprite: string;
  shopSection?: string;
  note?: string;
  /** true for entries from plants.json */
  isPlant?: boolean;
}

export interface Bundle {
  id: string;
  name: string;
  contents: string[];
  price: number;
  wasPrice: number;
  shopTab: string;
  note?: string;
}

export interface Game {
  id: string;
  name: string;
  place: string;
  host?: string;
  controls: string;
  description: string;
  energyCost: number;
  seeds: [number, number];
  needEffects: Partial<Record<NeedId, number>>;
  careStat: { stat: CareStatId; amount: number };
  locks: { fromHour?: number; months?: number[]; level?: number };
  prizeNotInBuild?: string;
  card: string;
}

export interface GardenSeed {
  id: string;
  name: string;
  price: number;
  growMinutes: number;
  regrowMinutes: number | null;
  waterings: string[];
  harvest: { food: Record<string, number>; seeds: number };
  clearsPlot: boolean;
  sprites: { sprout: string; growing: string; ready: string };
  scale: number;
}

export interface GardenTaskDef {
  id: string;
  text: string;
  action: 'water' | 'plant' | 'harvest' | 'place-garden-item';
  target: number;
}

export interface Place {
  id: string;
  name: string;
  mood: string | null;
  hosts: string[];
  hostLines: Record<string, string>;
  dailyTask: { text: string; target: number } | null;
  sticker: { x: number; y: number; r: number };
  unlockLevel: number | null;
  scene: string | null;
  games: string[];
  label?: string;
  opens?: string;
  shopButton?: boolean;
}

export interface Friend {
  id: string;
  name: string;
  species: string;
  place: string;
  role?: string;
  line?: string;
  sprite: string;
}

export interface Skin {
  id: string;
  name: string;
  basedOn: string;
  tier: string;
  price: number;
  description: string;
}

export interface Scarf {
  id: string;
  name: string;
  colours: string;
  price: number;
  default?: boolean;
  icon: string;
}

export interface Slot {
  types?: string[];
  anchor: 'bottom' | 'center' | 'origin';
  x: number;
  y: number;
  scale: number;
  default?: string | null;
  width?: number;
  fixed?: boolean;
  /** Draw the item once at each offset from its point (the fence is two pieces side by side). */
  copies?: [number, number][];
  plots?: [number, number][];
  /** Planting plots: width of the soil patch under the crop. */
  soil?: number;
  note?: string;
}

export interface Stage {
  id: string;
  name: string;
  final?: boolean;
  careStat?: CareStatId;
  description: string;
  notInBuild?: boolean;
}

export const FOODS = foodsJson.foods as unknown as Food[];
export const FRIENDS = friendsJson.friends as unknown as Friend[];
export const GAMES = gamesJson.games as unknown as Game[];
export const GARDEN_SEEDS = gardenSeedsJson.seeds as unknown as GardenSeed[];
export const GARDEN_TASKS = gardenTasksJson.tasks as unknown as GardenTaskDef[];
export const PLACES = placesJson.places as unknown as Place[];
export const SKINS = skinsJson.skins as unknown as Skin[];
export const SCARVES = scarvesJson.scarves as unknown as Scarf[];
export const STAGES = stagesJson.stages as unknown as Stage[];
export const TRAITS = traitsJson.traits as unknown as string[];
export const STARTER = starterJson;
export const TOKENS = tokensJson;
export const BUNDLES = itemsJson.bundles as unknown as Bundle[];

const PLANT_ITEMS: Item[] = (plantsJson.plants as Omit<Item, 'group' | 'shopTab' | 'forSale'>[]).map((p) => ({
  ...p,
  group: 'Plants',
  shopTab: 'plants',
  forSale: true,
  isPlant: true,
}));

/** Every placeable thing: furniture, decor, wheels, sofas and the boost plants. */
export const ITEMS: Item[] = [...(itemsJson.items as Item[]), ...PLANT_ITEMS];

export const SLOTS = slotsJson as unknown as {
  home: Record<string, Slot>;
  garden: Record<string, Slot>;
  places: Record<string, { pip: Slot }>;
};

/** Where decor can be dragged: [left, top, right, bottom]. A zone with `kinds` takes those item kinds; the one without takes the rest. */
export interface Zone {
  rect: [number, number, number, number];
  kinds?: string[];
}
export const ZONES = (slotsJson as unknown as { zones: Record<'home' | 'garden', Record<string, Zone>> }).zones;

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
const foodMap = byId(FOODS);
const itemMap = byId(ITEMS);
const gameMap = byId(GAMES);
const placeMap = byId(PLACES);
const seedMap = byId(GARDEN_SEEDS);
const friendMap = byId(FRIENDS);
const skinMap = byId(SKINS);
const scarfMap = byId(SCARVES);

export const food = (id: string) => foodMap.get(id);
export const item = (id: string) => itemMap.get(id);
export const game = (id: string) => gameMap.get(id);
export const place = (id: string) => placeMap.get(id);
export const gardenSeed = (id: string) => seedMap.get(id);
export const friend = (id: string) => friendMap.get(id);
export const skin = (id: string) => skinMap.get(id);
export const scarf = (id: string) => scarfMap.get(id);

/** Garden seed packets are kept in the inventory as `garden-seed.<plant>`. */
export const gardenSeedPacketId = (plant: string) => `garden-seed.${plant}`;

export const FINAL_FORMS: Record<CareStatId, 'blossom' | 'berry' | 'forest'> = {
  affection: 'blossom',
  appetite: 'berry',
  rest: 'forest',
};
