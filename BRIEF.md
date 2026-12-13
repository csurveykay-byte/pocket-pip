# Pocket Pip: build brief

You are building **Pocket Pip**, a cosy virtual-pet game for the web. Pip is a tiny dwarf hamster with a leaf sprout. He hatches from a sunflower seed and lives in the Pot House in Pipwood Hollow. Build the **whole game as a rough, playable prototype**: every screen reachable by tapping, the care loop and the garden working end to end, and the mini-games as one shared stub. Use the real art where the pack has it and plain placeholder shapes where it doesn't.

## Sources
- Work only from the handover pack in `handover/` at the repo root. Read `handover/README.md` first:
  - `design-notes.md`: names, rules, character lines and flavour text;
  - `tokens.json`: palette, fonts and type sizes, outline widths, radii and the button drop;
  - `data/*.json`: items, wheels, sofas, plants, garden seeds, foods (with the tonic), skins, scarves, places, games, friends, stages, slots, traits, garden tasks and the starter kit;
  - `sprites/*.svg`, listed in `sprites/manifest.json`;
  - `screens/*.png`: reference screenshots. Match their layout and look. Their numbers (Lv 12, 2,480 seeds, Day 9) are sample values, not the starting state.
- There is no design canvas to open; everything you need is in the pack.
- When sources disagree, this prompt wins, then `data/*.json`, then `design-notes.md`, then the screenshots. Note each clash in `DECISIONS.md`.
- If something isn't specified, pick the simplest option that fits and record it in `DECISIONS.md`.

## Platform and stack
- A web app only, installable to the phone's Home Screen (PWA) and playable offline. No app store builds.
- React, TypeScript and Vite. Animation in CSS and SVG. No game engine.
- Host on GitHub Pages from this repo (`pocket-pip`), deployed by a GitHub Actions workflow on every push to `main`. Set Vite's `base` to `/pocket-pip/`, and make the web app manifest (`start_url`, `scope`) and the service worker work under that path.
- Portrait only, design size 390 × 844. On a phone, scale to fit and fill spare space with the scene's background colour. On a tablet or desktop, show a centred phone-width frame.
- Use `viewport-fit=cover` and `env(safe-area-inset-*)` for the notch and home bar; don't hard-code inset sizes.
- Bundle Fredoka 600 and Nunito 600–800 from the `@fontsource` packages so text works offline.
- Save in the browser: IndexedDB behind one save module, with a versioned save schema and migrations. Call `navigator.storage.persist()`. No accounts.
- Vitest unit tests for the pure game logic: need drain, sleep, offline catch-up, care days, poorly, evolution, garden growth and daily resets. No UI tests.

## Architecture rules
- **Art is separate from code.** Load every sprite by id through `sprites/manifest.json`, read straight from `handover/sprites` at build time so the pack stays the single source. Swapping an SVG must never need a code change. Placeholders go through the same manifest, marked `"placeholder": true`.
- **Pip's sprite ids** follow `pip.<stage>.<coat>.<pose>`, plus `.<frame>` for animation frames. Sproutling's standing sprites come once per scarf: `pip.sproutling.<coat>.stand.<scarf>`. To find a pose, try `pip.<stage>.<coat>.<pose>`, then `pip.<stage>.wild-grey.<pose>`, then `pip.any.wild-grey.<pose>` (poses drawn once for every stage, such as the run cycle and the sand-bath roll), then the placeholder. Adding a coat's pose later is a new file and a manifest entry, never code.
- **Scenes** (`scene.*`) are full-screen backgrounds with no furniture, crops or Pip. Place furniture, plots and Pip from `data/slots.json`.
- **Data is separate from code.** Prices, effects, unlock levels, slots, hosts, lines and tasks come from `data/*.json`.
- **Rules and rates live in one file**, `src/balance.ts`: need drain, sleep, poorly, care days, care-stat gains, XP, rewards, cooldowns, garden timers and star thresholds. Start from the values under "Balance" below; we'll tune by playing.
- **One game clock** that every system reads, with a dev fast-forward. Game logic is pure functions of (state, now), so tests, live play and offline catch-up run the same code.
- **Offline time:** when the game reopens, replay the time that passed in steps, in order: needs, sleep and the 7 am wake-up, the poorly timer, garden growth and daily resets.
- **A day** is the device's local calendar day, rolling over at midnight. Care days, daily bonuses, daily tasks and Molly's free tonic all use it.
- **A hidden dev panel** (long-press the seed counter) to: set needs; add seeds and dewdrops; set level and XP; fast-forward by hours; skip to the next care day; set the time of day and the month (to test the Lantern and Toboggan locks); trigger and cure poorly; set the stage and final form; ripen every garden plot; reset the save.
- **Pronoun tokens** in all game text: `{name}`, `{he}`, `{He}`, `{him}`, `{his}`, `{His}` and `{himself}`, filled from the player's choice (He, She or They). Write lines so verbs follow Pip's name, not a pronoun ("Pip is sleepy", not "{He} is sleepy"), so "they" always reads right.

## Core systems

### 1. Needs
- Tummy, Joy, Energy and Clean, each 0–100, shown in the needs bar. They drain while Pip is awake so that he wants food and play every 3–4 hours (rates under "Balance").
- The dock shows a `!` badge on Feed, Bath or Sleep when its need is below 30.
- When Energy reaches 0, Pip dozes off where he is; this counts as sleep. Only Tummy, Joy and Clean can make Pip poorly.

### 2. Currencies
- Seeds (earned in play) and dewdrops (premium). There are no real purchases yet.
- Dewdrops come from Lily Pad Hop (1 for a 3-star round) and the dev panel. Only the Glowcap jar costs dewdrops.
- Keep ids distinct: the currency is `seeds`, the food is `sunflower-seeds`, and garden seed packets are `garden-seed.<plant>`.

### 3. Sleep and gentle nights
- Sleep dims the room and Pip sleeps in the basket bed. Energy refills and Rest rises.
- While Pip sleeps, Tummy, Joy and Clean drain at half speed and the poorly timer pauses, so he can't get poorly.
- Tap Pip to wake him early. Between 7 am and 9 pm he also wakes on his own when Energy is full. Between 9 pm and 7 am he sleeps until tapped or until 7 am, so he can be put to bed for the night.
- While Pip sleeps, Feed, Play and Bath ask "Pip is asleep. Wake {him}?". The map, shop and garden still work, but mini-games say Pip is asleep.

### 4. Care stats
- Affection, Appetite and Rest. They count only during the Sproutling stage, from care day 4 until evolution.
- Feeding raises Appetite. Petting, the wheel and the yarn ball raise Affection. A sleep raises Rest. Each mini-game raises only its own care stat, set in `games.json`.
- Placed plants and furniture with a care-stat boost enlarge those gains (see Decorate).
- Balance the gains so a player who leans into any one stat can reach its final form. No stat may win by default from passive play such as overnight sleep, so sleep pays Rest per sleep, not per hour (see "Balance").
- The journal shows each stat as its share of the total, adding up to 100%, with "Leaning toward Blossom" (or Berry, or Forest) and the days left. Before Sproutling it shows "Care style is tracked from Sproutling (care day 4)".

### 5. Care days and growth
- A care day completes the moment, within one calendar day, Pip has been fed and played with and isn't poorly. Play means the wheel, the yarn ball or a mini-game; petting doesn't count. If Pip is poorly, the day can still complete once he's cured, fed and played with. At most one care day per calendar day. Missed days never undo progress.
- Stages: Seed (the first run), then Pipling until care day 3 completes, then Sproutling.
- When care day 10 completes, Pip evolves into the final form with the highest care stat: Affection → Blossom Pip, Appetite → Berry Pip, Rest → Forest Pip. A tie goes to the stat raised most recently.
- Play a short evolution moment (glow, sparkles, reveal, about 3 seconds), then show the new form in the journal.
- After evolution, care days, needs and levels carry on. Care stats stop changing.
- The journal's "Day N" is the number of completed care days; "Born" is the hatch date.

### 6. Poorly
- If Tummy, Joy or Clean stays at 0 for 6 awake hours, Pip gets the sniffles.
- While poorly: a droopy sprout and a sad face; no XP or care-stat gains; mini-games locked; the care day can't complete.
- The cure is the Chamomile tonic, 40 seeds, in a Remedies group on the shop's Food tab. Drag it onto Pip like food; one dose cures.
- If Pip is poorly and the player has under 40 seeds and no tonic, Molly the mouse (the Bramble Market baker) sends one free tonic, at most once a day, shown as a card on Home.
- Pip never dies or leaves.

### 7. Levels
- A new game starts at Lv 1. XP comes from care actions (feeding, petting, play, baths, sleep, garden work), completed care days and mini-game stars.
- The level shows in the top bar; the journal shows XP to the next level. A level-up toast names anything it unlocked.
- Unlock levels come from the data: plants (Lv 5–30), the Rolled-arm sofas (Lv 10), Old Oak Library (Lv 15) and the Glowcap jar (Lv 30).
- Tune the starting XP curve so a player who completes a care day every day and plays a few mini-games is about Lv 10–12 at evolution, and reaches Lv 15 within about two weeks.

### 8. First run
- Seed in the moss nest. The player warms it by tapping: a warmth meter fills, the shell cracks in stages, and it hatches on a random tap from the 5th to the 8th.
- Naming screen: a name field (default "Pip", up to 12 characters) and a pronoun choice (He / She / They).
- Then a one-line tip pointing at the Feed button.
- Pick 3 personality traits at random from `traits.json` for the journal. They're cosmetic.
- The journal's Rename button changes the name later.

### 9. Home
- As in the Home screenshot: a top bar (name, level, seeds, dewdrops, day and time), Garden and Decorate buttons, the room with Pip, the needs bar, a Menu button and the dock (Feed, Play, Bath, Sleep).
- Menu opens a sheet: Map, Journal, Shop, and Settings ("Coming soon").
- As in the Home and Garden screenshots, the top bar's Map button opens the map, and its gift, camera and settings buttons show "Coming soon".
- Petting: rubbing a finger across Pip gives Joy and a little Affection, with a cooldown and a few hearts. A plain tap makes Pip look up and squeak.

### 10. Feeding
- The Feed button slides up a tray of the food the player owns, with counts: shop food, harvested food and the tonic.
- Drag a food onto Pip and he eats it in three bites. Apply its effects from `foods.json` and raise Appetite.
- Dropping it anywhere else cancels. When Tummy is 95 or more, Pip turns away; he still takes the tonic.
- An empty tray shows a button to the shop's Food tab.

### 11. Play: wheel and yarn ball
- Play opens a small chooser: Wheel, plus Yarn ball once it's owned (Furniture › Play, 30 seeds).
- **Wheel:** tap the wheel (or pick it) and Pip hops on. Tap again, or wait 1 minute, and he hops off; he also stops if Energy falls to 10. While he runs, show "Running 0:42 · Stop".
  - Animation: 6 frames at 10 fps, looping. The wheel turns 7.5° a frame, 45° a loop.
  - The axle hub is drawn behind Pip. The run cycle is a separate layer from the wheel, and the stand is a separate layer from the spinning part.
  - While running: Joy +2 a minute and Energy −1 a minute.
  - The four wheels look different and play the same. W1 Open spokes is owned from the start; the player swaps between owned wheels from the shop's Wheels page.
- **Yarn ball:** Pip bats the yarn ball around the floor for about 20 seconds, for Joy and Affection, then a cooldown.

### 12. Sand bath
- The Bath button opens it. Pip sits in a ceramic tub next to a vertical Clean meter that starts at Pip's current Clean.
- Tap Pip to roll: 6 frames at 120 ms, with sand puffs. Each roll adds 14%, and taps during a roll are ignored. Show the roll count.
- Dust specks on Pip's fur fade as the meter fills.
- At 100%: a "Squeaky clean!" card with Clean 100%, Joy +10 and 15 seeds, plus Roll again and Back to room.
- The Joy and seeds are paid only if the bath started with Clean below 60. Roll again is just for fun.
- Tip shown in the game: hamsters clean their fur by rolling in sand and never need a water bath.

### 13. Shop (Bramble & Co.)
- Five tabs: Furniture, Decor, Plants, Food and Outfits.
- Furniture has a toggle: All furniture, Sofas & chairs, and Wheels. Outfits has a toggle: Coats and Scarves.
- World kit groups map to tabs. Hearth, Care and Play go under Furniture; Walls, Floors, Decor and Garden go under Decor. Plants holds the boost plants and a "Garden seeds" group (Sunflower, Flower bush, Apple tree). Food holds the 10 foods and a Remedies group with the Chamomile tonic.
- Show prices, level locks ("Unlocks Lv 14"), Owned, In your room / Equipped, and boost tags.
- Tapping an item shows its details and a bottom bar, "Buy for 600". Food and garden seeds have a quantity stepper. One item per purchase: the basket in the Shop screenshot is not in this build. A bundle (the Hearth set) gives all its pieces at the bundle price.
- **Coats:** 10 skins. A coat changes Pip at every stage and keeps his outfits. Equipping one swaps sprite ids, with the fallback above.
- **Scarves:** a Sproutling outfit; the final forms wear their own outfits instead. Coral knit is the free default. Sproutling's standing sprites come with each scarf drawn in; other poses show no scarf for now.

### 14. Decorate
- The Decorate button on Home and in the Garden enters edit mode. Each slot shows its item or a +. Tap a slot to see the owned items that fit it, then place one or clear the slot.
- Slots are fixed for now; free dragging comes later. Their positions and types are in `slots.json`, and each item names its slot type. The bed and wheel slots can be swapped but not emptied.
- **Boosts:** an item with a boost works while it's placed, in the room or the garden.
  - A need boost (Joy or Clean) makes that need drain 10%, 20% or 30% slower for +, ++ or +++.
  - A care-stat boost (Affection, Appetite or Rest) makes those gains 10%, 20% or 30% bigger.
  - Boosts stack, up to +50% per need or stat. An "at night" boost works only from 9 pm to 7 am. The Glowcap jar's full-moon effect is not in this build.

### 15. Garden
- Reached from Home's Garden button; its Home button goes back. It shows Pip outside the Pot House, placed garden decor, the planting plots, Water / Plant / Harvest buttons, the Garden tasks chip and the mailbox.
- **Plots:** 3 to start. Each placed Veggie bed (a Garden item, 200 seeds) adds 2.
- **Plant:** pick an empty plot and a garden seed packet the player owns.
- **Water:** a plant needs watering when it's planted and again halfway through growing. Tap Water (the watering can), then the plot. Growth pauses until it's watered; plants never wilt or die.
- **Grow:** three looks (sprout, growing, ready) and a "<crop> ready!" bubble. Starting times, watered on time: Sunflower 1 h, Flower bush 2 h, Apple tree 3 h. The apple tree then fruits again every 2 h, with a watering before each crop.
- **Harvest:** tap Harvest, then a ready plot. Sunflower gives 5 sunflower seeds (food) and 5 seeds. Flower bush gives 1 flower bloom (a treat in the Feed tray, Joy +8) and 8 seeds. Apple tree gives 2 apples and 10 seeds, and stays to fruit again. Sunflower and Flower bush plots empty after harvest.
- **Garden tasks:** 3 a day, picked from `garden-tasks.json` (for example: water 3 plants, plant 1 seed, harvest 2 crops). Each pays 10 seeds, and the chip shows "Garden tasks 2/3". They reset daily.
- Garden work gives a little XP, costs no Energy and doesn't count as play.

### 16. World map and places
- The map is Map C, "Pip's map": stickers for 7 places. Pip's Pot House goes to the Garden. Old Oak Library is locked until Lv 15 ("opens at Lv 15").
- "Places I've been n/7" counts the places visited; the Pot House counts from the start.
- "Today" lists what's on today: timed games (such as "Lantern walk at 7 pm"), open daily tasks and ready crops.
- "Next stop" suggests a place with an open task or one not yet visited. "Walk there" goes straight there; travel is instant.
- Each place screen has:
  - a header with Map back, the place name, the time of day with the place's mood word (such as "Dusk · breezy") and seeds;
  - a daily task chip and a photo button ("Coming soon");
  - the scene with Pip and the host's speech bubble (Lantern Hill has no host, so Pip speaks);
  - a "Games here" panel of cards, each with the game's name, controls, rewards and a Play button, plus Pip's Energy;
  - at Bramble Market only, a Shop button that opens the shop.
- Time of day comes from the device clock: Morning 5–11 am, Midday 11 am–2 pm, Afternoon 2–5 pm, Dusk 5–7 pm, Evening 7–9 pm, Night 9 pm–5 am. The mood word comes from `places.json`.
- **Daily place tasks:** each place has one in `places.json` (such as "Spot 3 dragonflies"). In this build, each stub round played at that place moves it a third of the way to its target, rounded up, so every task takes 3 rounds whatever its wording. Completing it pays 20 seeds. Tasks reset daily.

### 17. Mini-game stubs
- Every game in `games.json` (18 games, three per place) opens one shared stub: a 30-second "tap what falls" round with the game's name, host and place backdrop, then a 1–3 star result card.
- Apply the real rules:
  - a round costs the game's Energy (5–10, from `games.json`); without enough, show "Pip's too tired. Let {him} rest first.";
  - it pays seeds within the game's range, scaled by stars; its need effects (such as Joy +12); its care-stat nudge, scaled by stars (Sproutling only); and XP for stars;
  - the first round of each game each day pays double seeds;
  - locks: Light the Lanterns only from 7 pm; Toboggan Run only from December to February; Old Oak Library games from Lv 15; every game while Pip is poorly or asleep. A locked card says why;
  - no harsh fails: a miss makes Pip tumble and giggle, and nothing is lost.
- The design's special prizes (pies, rosettes, ingredients, story stickers, the Snowy scarf, shop discounts, records) are not in this build.

### 18. Journal
- Three tabs: Profile, Growth and Memories.
- Profile: name, stage, "Day N", born date, level and XP bar, 3 traits, Rename, Give a gift ("Coming soon") and Photo ("Coming soon").
- Growth: the path Seed → Pipling → Sproutling → final form (??? until evolution), the care-stat shares, "Leaning toward …" and the days left.
- Memories: "Coming soon".

### 19. Not in this build
Show these as buttons with a "Coming soon" toast: letters (the mailbox), gifts, photos, Memories, settings, accounts and cloud saves, dewdrop purchases, push notifications, sound, seasonal variants, the secret form, final-form perks (flower decor, the Bake-off bonus, the night garden), Pot House upgrades and the shop basket.

## Balance: starting values for `src/balance.ts`

| Setting | Starting value |
| --- | --- |
| Drain while awake, full to empty | Tummy 3.5 h, Joy 4 h, Energy 6 h, Clean 10 h |
| Drain while asleep | Half speed for Tummy, Joy and Clean; poorly timer paused |
| Energy refill while asleep | Empty to full in 2 h |
| Night | 9 pm to 7 am |
| Poorly | Tummy, Joy or Clean at 0 for 6 awake hours |
| Dock badge | Need below 30 |
| Seed hatch | Random tap from the 5th to the 8th |
| Petting | Joy +3 and Affection +1, 60 s cooldown, Affection from petting capped at 10 a day |
| Wheel | Joy +2 and Energy −1 a minute; hops off after 1 min or at Energy 10; Affection +2 a run |
| Yarn ball | 20 s, Joy +6, Affection +2, 10 min cooldown |
| Feeding | Appetite +2 a food |
| Sleep | Rest +4 for a sleep of 30 min or more, counted at most twice a day |
| Sand bath | +14% a roll; Joy +10 and 15 seeds if Clean started below 60 |
| Boosts | +10% / +20% / +30% for + / ++ / +++, capped at +50% |
| Growth | Sproutling after care day 3; evolve when care day 10 completes |
| Molly's tonic | Once a day, while Pip is poorly and the player has under 40 seeds |
| Mini-game stub | 30 s; 1 / 2 / 3 stars at 10 / 20 / 30 catches; first round of the day pays double seeds |
| Care-stat nudge | The game's amount at 3 stars, two thirds at 2, one third at 1 |
| Daily tasks | Place task 20 seeds; garden task 10 seeds each |
| Garden | Sunflower 1 h, Flower bush 2 h, Apple tree 3 h, then fruit every 2 h |
| XP | Your proposal, to hit the pacing in section 7 |

The starter kit is in `starter.json`: 200 seeds and 0 dewdrops; 10 sunflower seeds, 5 pea flakes and 2 apples; the basket bed and the W1 Open spokes wheel, placed; the mailbox and the watering can; the Wild grey coat and the Coral knit scarf, equipped.

## Build order
First, save this whole brief as `BRIEF.md` at the repo root, so later sessions can read it. Then work through these phases. At the end of each one, leave the game playable, make sure the tests pass, commit and push, and update `PROGRESS.md` (done, next, known issues) so a new session can carry on.
1. Scaffold: Vite, tokens, fonts, the phone frame and safe areas, the save module, the game clock, `balance.ts`, the dev panel, the sprite manifest loader with fallbacks and placeholders, and the GitHub Pages deploy, so every phase can be played on the phone.
2. Pip and Home: the first run (seed, hatch, naming), idle Pip, the top bar, the needs bar, Menu, petting and feeding.
3. The dock: sleep and gentle nights, the sand bath, the wheel, the yarn ball, poorly and the cure, and offline catch-up.
4. Growth: care days, care stats, the journal, levels and evolution.
5. Shop and decorating: inventory, buying, coats, scarves, wheels, slots and boosts.
6. The garden: plots, planting, watering, harvest and garden tasks.
7. The world: Map C, the six place screens, daily place tasks, the mini-game stub and the hosts.
8. Installable web app: manifest, icons, offline cache, and a gentle "Add Pip to your Home Screen" hint (no notifications).

## Done when
- A new player can hatch and name Pip and, with the dev panel, raise him to each of the three final forms. Every screen above can be reached by tapping.
- Needs drain at the set rates, gentle nights protect a sleeping Pip, poorly starts after 6 hours at 0 and can be cured (Molly's free tonic included), care days count once a day, and the care-stat shares decide the final form.
- Closing the game for 12 hours and reopening it applies that time correctly, and a unit test proves it.
- A garden seed can be bought, planted, watered, grown and harvested, and the garden tasks complete.
- Equipping any coat changes Pip at every stage, with wild grey standing in for missing poses.
- Swapping any SVG in `handover/sprites` changes the game after a rebuild, with no code change.
- Every tunable rule is in `src/balance.ts`, and every price and item effect is in `data/*.json`.
- The game is live at `https://csurveykay-byte.github.io/pocket-pip/`, installs to an iPhone Home Screen and works with the network off.
- `DECISIONS.md` lists every choice you made that this prompt didn't cover.
