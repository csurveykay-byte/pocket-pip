# Pocket Pip handover pack

Everything the build needs from the design, exported from the "Pocket Pip redesign" canvas on Dec 13, 2026. The build prompt (pasted into Claude Code) says how the game works; this folder holds the art, numbers and names. Where the two disagree, the prompt wins.

## What's here

| Path | What it holds |
| --- | --- |
| `design-notes.md` | The design notes doc: character, visual language, rules, every board's details and changelog. Background reading. |
| `tokens.json` | Palette, needs and care-stat bar colours, fonts and type sizes, outlines, button drop, radii, touch targets, the sprite spec. |
| `data/items.json` | Furniture, decor, wheels and sofas, with prices, unlock levels, slot types and boosts, plus the Hearth set bundle. |
| `data/plants.json` | The 12 boost plants. |
| `data/garden-seeds.json` | Sunflower, Flower bush and Apple tree: grow times, waterings and harvests. |
| `data/foods.json` | The 10 foods, the flower bloom (harvest only) and the Chamomile tonic. |
| `data/skins.json`, `data/scarves.json` | The 10 coats and 6 scarves. |
| `data/places.json` | The 7 Map C places: host lines, daily tasks, sticker positions, games. |
| `data/games.json` | The 18 mini-games: controls label, Energy cost, seed range, need effects, care stat, locks. |
| `data/friends.json`, `data/stages.json`, `data/traits.json`, `data/garden-tasks.json`, `data/starter.json` | Hosts, growth stages, personality traits, the garden task pool and the starter kit. |
| `data/slots.json` | Default spots for decor in Home and the Garden (players then place things freely), the zones things can be dragged in, the planting plots, and where Pip stands in every scene. |
| `sprites/manifest.json` | Every sprite id, its file, viewBox, anchors and flags. Load sprites through this only. |
| `sprites/…` | 301 SVG sprites (see below). |
| `screens/*.png` | Each canvas screen at 2x, for layout reference. Their numbers (Lv 12, 2,480 seeds, Day 9) are sample values. |
| `screens/reference/*.png` | The canvas's reference boards: style guide, growth line, coats, world kit, food, sofas, wheel and sand bath, friends, mini-games. |

## Sprite folders

| Folder | Contents |
| --- | --- |
| `pip/` | Pip standing, every coat × every stage. Sproutling comes once per scarf: `pip.sproutling.<coat>.stand.<scarf>`. |
| `pip-poses/` | Poses drawn once for every stage (`pip.any.wild-grey.*`): run cycle, Pip on the wheel, sand-bath sit and roll frames; placeholders for eat, sleep, poorly and the seed cracking. |
| `wheels/` | W1–W4, each as the whole wheel, the stand and the spinning part. |
| `bath/` | The sand bath (whole, back and front layers) and its effects sheet. |
| `kit/`, `map/` | World kit furniture, decor and plants, the sofas, and the map landmarks. |
| `food/`, `outfits/`, `icons/` | Food, scarf swatches and the 34-icon set. |
| `hosts/`, `game-cards/` | The six hosts and the 18 mini-game card pictures. |
| `scenes/` | Full-screen backgrounds: Pip's room and the garden (empty, for slots), Map C, and the 6 place scenes (hosts drawn in, Pip removed). |
| `crops/`, `fx/` | Garden crop stages and the evolution glow (placeholders). |
| `sky/`, `garden/` | The garden's sun, moon and night star (the game moves them), and the yellow butterfly that flies above the mailbox. |
| `games/seed-shower/` | Seed Shower, exported from the "Seed Shower · asset sheet" board on Dec 14, 2026: Pip's cheek stages and moves (Pipling, wild grey), the sunflower states, seeds and petal, the basket, the effects and the timer's sunflower. |

## Flags in the manifest

- **generated** (85 sprites): the canvas draws 8 of the coats on the Pipling only. Their other stages are recoloured from the wild grey drawing. Plain colours are right; these patterns are missing: golden banded's white band, sable's cream eye rings, black's white bib and paws, tortoiseshell's patches, and cinnamon and dove's ruby eyes.
- **placeholder** (17 sprites): not drawn yet. Labelled stand-ins at the right size: Pip eating, asleep and poorly; the seed cracking; the evolution glow; the sprout and growing stages of the 3 garden seeds; the flower bloom and the Chamomile tonic.

To replace any of these, draw the SVG at the same viewBox, save it over the file and drop the flag in `manifest.json`. No code change.

## Other notes

- Dec 14, 2026: `scene.garden.svg` has no sky, sun, name sign or yellow butterfly any more (the game draws them), and the Pot House has trailing vines and no bud on its roof leaf (also in `item.pot-house.svg`). `item.mailbox.svg` is a new blue rural mailbox. `scene.game.seed-shower.svg` is the Seed Shower play field.

- The canvas's Garden board has the newer campfire (C2b) and flowerpot Menu button. The campfire sprite here is the newer one.
- The Home board's Menu button is the older yellow one; the newer flowerpot Menu button is only on the Garden board.
- The Veggie bed drawing has carrots and cabbages built in; crops planted on it are drawn on top.
- Default spots and the Veggie-bed plots come from where things sit on the canvas mock-ups; the game has two starter plots, on the left in front of the Pot House. Tune them in `slots.json`.
- `sprites/coat-colour-maps.json` records the colour swaps used for the generated coats.
