// Every sprite is loaded by id through handover/sprites/manifest.json, read
// straight from the pack at build time. Swapping an SVG needs no code change.
import manifestJson from '../../handover/sprites/manifest.json';

export interface SpriteDef {
  id: string;
  url: string;
  viewBox: [number, number, number, number];
  placeholder: boolean;
  generated: boolean;
  anchors?: { feet?: [number, number]; hub?: [number, number]; avatar?: [number, number, number, number] };
}

const files = import.meta.glob('../../handover/sprites/**/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

type RawDef = {
  file: string;
  viewBox: number[];
  placeholder?: boolean;
  generated?: boolean;
  anchors?: SpriteDef['anchors'];
};

const raw = (manifestJson as unknown as { sprites: Record<string, RawDef> }).sprites;
const SPRITES = new Map<string, SpriteDef>();
for (const [id, d] of Object.entries(raw)) {
  const url = files[`../../handover/sprites/${d.file}`];
  if (!url) continue;
  SPRITES.set(id, {
    id,
    url,
    viewBox: d.viewBox as SpriteDef['viewBox'],
    placeholder: !!d.placeholder,
    generated: !!d.generated,
    anchors: d.anchors,
  });
}

/** A labelled stand-in for any id the pack doesn't have yet (also marked placeholder). */
function makePlaceholder(id: string, w = 100, h = 100): SpriteDef {
  const label = id.split('.').slice(-2).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="14" fill="#F3E6CC" stroke="#C98E5A" stroke-width="3" stroke-dasharray="8 6"/><text x="${w / 2}" y="${h / 2}" text-anchor="middle" dominant-baseline="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="11" fill="#8A5734">${label}</text></svg>`;
  return { id, url: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, viewBox: [0, 0, w, h], placeholder: true, generated: false };
}

const missing = new Map<string, SpriteDef>();

export function hasSprite(id: string): boolean {
  return SPRITES.has(id);
}

export function sprite(id: string): SpriteDef {
  const s = SPRITES.get(id);
  if (s) return s;
  let p = missing.get(id);
  if (!p) {
    p = makePlaceholder(id);
    missing.set(id, p);
  }
  return p;
}

/** The first id that exists, else a placeholder for the first. */
export function firstSprite(ids: string[]): SpriteDef {
  for (const id of ids) if (SPRITES.has(id)) return SPRITES.get(id)!;
  return sprite(ids[0]);
}

export interface PipLook {
  stage: string;
  coat: string;
  scarf: string;
}

/** Candidate ids for a Pip pose: pip.<stage>.<coat>.<pose>, then the wild grey
 *  version, then the pose drawn once for every stage, then the placeholder. */
export function pipCandidates(look: PipLook, pose: string, frame?: number): string[] {
  const p = frame != null ? `${pose}.${frame}` : pose;
  const { stage, coat, scarf } = look;
  const ids: string[] = [];
  if (pose === 'stand' && stage === 'sproutling') {
    ids.push(`pip.sproutling.${coat}.stand.${scarf}`, `pip.sproutling.wild-grey.stand.${scarf}`);
  }
  ids.push(`pip.${stage}.${coat}.${p}`, `pip.${stage}.wild-grey.${p}`, `pip.any.${coat}.${p}`, `pip.any.wild-grey.${p}`);
  return ids;
}

export function pipSprite(look: PipLook, pose: string, frame?: number): SpriteDef {
  return firstSprite(pipCandidates(look, pose, frame));
}

export function allSpriteIds(): string[] {
  return [...SPRITES.keys()];
}
