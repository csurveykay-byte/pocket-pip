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

- Dec 14, 2026 round:
  - Feed tray: swipe (or drag with a mouse) along it to scroll through every snack; lift a snack up, or press and hold it, to drag it to Pip.
  - Pip closes his eyes while asleep.
  - Garden: the Pot House sign shows the player's chosen name; the sun and moon rise and set on the game clock, with a sky that moves through dawn, day, dusk and night (stars, a night tint on the land, a glowing window and lantern); a new blue rural mailbox after the user's reference; the yellow butterfly flits just above the mailbox and follows it; the pink bud is gone from the roof leaf; vines now trail over the front of the Pot House.
  - Seed Shower (Sunflower Meadow) is the first full mini-game, with the canvas asset sheet's art: shake ripe sunflowers, catch seeds in Pip's cheeks, stash them in the basket. Every other game is still the stub.

- Dec 14, 2026 · filling the screen:
  - On phones the game now fills the screen's width in a browser tab too, with no bands down the sides. The bars use the spare status-bar and home-indicator room first, then each scene keeps its important part in view (see DECISIONS.md, "Filling the screen").
  - The Map's and the journal's Back buttons could be hidden behind the page title; they're fully tappable now.

## Next
- **Fix at the next update (noted Dec 14, 2026):**
  - Seed Shower: draw Pip's game poses (cheek stages, catch, run, stash) for the Seedling, Sproutling and final forms too, so the game shows Pip at his real growth stage, not always as a Pipling.
  - Canvas: bring the Garden board and the World kit up to date with the app (blue rural mailbox with the butterfly above it, trailing vines on the Pot House, no bud on the roof leaf, the name sign, the live sky).
- The next full mini-game (Pollen Path has a finished asset sheet).
- Merge to `main` so the Pages workflow deploys the game.
- Real art for the placeholder poses and crops (no code change needed).

## Known issues
- Seed Shower draws Pip as a Pipling at every growth stage (its art exists for the Pipling only); the coat is right.
- Final-form descriptions in the data say "it" rather than using pronoun tokens.
- The dev panel's level boxes don't refresh while the panel is open.
