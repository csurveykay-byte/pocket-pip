# Progress

## Done
- Phase 1 scaffold: Vite + React + TS, tokens → CSS variables, bundled fonts, phone frame with safe areas, IndexedDB save with schema version and migrations, the game clock, `src/balance.ts`, the sprite manifest loader with fallbacks and placeholders, the dev panel, the GitHub Pages workflow.
- Pure game logic for every system (needs, sleep, poorly, care days, care stats, levels, evolution, garden, daily tasks, mini-game rewards, shop and decorating), with 45 Vitest tests including the 12-hour offline catch-up.
- First run: seed, hatching, naming with pronouns, the Feed tip.
- Home: top bar, needs bar, dock, petting, drag-to-feed, wheel, yarn, sleep and wake, Molly's tonic card, thought bubble, decorating.
- Sand bath, Bramble & Co. shop (all five tabs and the buy bar), journal (profile, growth path and care shares), garden (plant, water, harvest, dig up, daily tasks, veggie beds), map, the six place screens, the mini-game stub, the evolution moment, the install hint.
- Checked in a headless browser: hatch → feed → pet → wheel → bath → map → place → mini-game round → shop → plant → ripen → harvest → care days → Sproutling → Blossom.

- Fixes from the first play on a phone: side tabs sit flush on the screen edge, the flowerpot Menu button on Home and the Garden, food-count badges no longer cut off in the Feed tray.
- Free decorating: drag any item anywhere in its zone and confirm with Place (Put away, Swap, Add); the shop's Place it goes straight to placing a new item; old saves convert on load (schema 2).
- Layering in Decorate: Send back / Bring forward past whatever an item overlaps (Pip and crops too), saved per item; scene art drawn in its own layer under the interface.
- Garden: two starter plots, evenly spaced on the left in front of the Pot House, drawn as soil patches, with seedling stand-ins while growing.
- Fixed an endless re-render loop in the phone frame (the scene colour effect re-ran on every render).

## Next
- Merge to `main` so the Pages workflow deploys the game.
- Real art for the placeholder poses and crops (no code change needed).

## Known issues
- Final-form descriptions in the data say "it" rather than using pronoun tokens.
- The dev panel's level boxes don't refresh while the panel is open.
