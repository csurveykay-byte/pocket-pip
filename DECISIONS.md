# Decisions

Choices the brief didn't cover, and places where the sources disagreed. Every number mentioned here lives in `src/balance.ts` unless it says otherwise.

## Source clashes

- **Hatch taps.** The design notes say the seed hatches on the 8th tap; the brief says 5 to 8. I followed the brief: each save rolls a number from 5 to 8 (`hatchTap`).
- **Sand bath starting Clean.** The bath screen mock shows Clean starting at 20%. The bath starts from Pip's real Clean need instead, so the meter always matches the needs bar.
- **Sand bath reward.** Joy and seeds are paid only if Clean was below 60% when the bath started (`bath.rewardIfCleanBelow`), so the bath can't be farmed while already clean. The result card shows the reward chips only when they were paid.
- **Starter plots.** The canvas had three plots (two overlapping by the door, one on the hill bush). The garden now has two, evenly spaced on the left of the path in front of the Pot House; tap areas split at the midpoint, each at least 48 px wide.
- **"Pip's Pot House".** `places.json` hard-codes "Pip's". The map shows the player's chosen name instead.
- **Final-form descriptions say "it"** ("Hums when you pet it"). They come straight from the data and aren't run through the pronoun tokens; changing the data to use `{him}` will fix it with no code change.
- **Home Menu button.** The mock's Menu button is a tall yellow tile; the garden mock's is a flowerpot. I used the yellow tile on Home and a terracotta tile on the garden, matching each mock.

## Sprites

- **Coat fallback.** Besides the brief's lookup order I also try `pip.any.<coat>.<pose>` before `pip.any.wild-grey.<pose>`, so a coat can ship one pose for every stage.
- **Stand-ins for placeholder poses.** When a Pip pose is still a placeholder, the game draws the stand pose with a CSS treatment: Zzz for sleep, desaturated and slumped for poorly, crack lines on the seed. When the real art lands (placeholder flag dropped in the manifest) it shows automatically.
- **Sprout crops.** If a crop's sprout sprite is still a placeholder, the plot shows the growing sprite at 55% size.
- **Evolution flash.** `fx.evolution` is used only when it isn't a placeholder; otherwise the moment is a CSS glow.
- **Letterbox colour.** The colour around the stage is sampled from the top and bottom rows of the current scene SVG, so it always matches the art.

## Needs, sleep and poorly

- **Starting needs** for a new Pip: Tummy 80, Joy 80, Energy 100, Clean 90.
- **The 7 am rule.** Night holds Pip asleep until 7 am; after that he wakes as soon as Energy is full.
- **Rest care stat.** A sleep earns Rest once it passes 30 minutes, at most twice a day.
- **Tonic.** Feeding the tonic cures poorly only if Pip is poorly, and doesn't count as "fed" for the care day. Molly's free tonic is one a day.
- **Petting** gives Joy and Affection with a 60-second cooldown and a daily Affection cap of 10.
- **Wheel.** A run pays its Affection and XP only if it lasts at least 10 seconds. Pip hops off on his own at Energy 10 or after one minute.
- **Yarn** effects are paid when play starts (20 s animation), then a 10-minute cooldown.

## Growth and levels

- **XP curve.** Level L needs `40 + 6L` XP. With the XP values in `balance.ts` a player who does each day's care reaches Lv 11 at evolution and Lv 14 at day 14 (tested).
- **Care-stat ties** go to the stat raised most recently.
- **No XP while poorly**, to nudge the cure.

## Shop and decorating

- **One of each item**, except the veggie bed (two). Food and garden seeds come in stacks up to 20 per purchase.
- **Veggie beds** add two plots each. A bed can't be removed while its plots are planted; "Dig up" on a plot clears it first.
- **Fixed kinds** (bed, wheel, mailbox, watering can) can be moved and swapped but not put away.
- **Rest boosts** from sofas apply at any time; boosts marked `atNight` only at night. Boosts stack to the 50% cap.
- **Buying seeds and dewdrops** (the + buttons) shows "Coming soon".

## Garden

- **Garden tasks.** Three a day, picked from the task list with a random seed made from the day, preferring three different actions.
- **Watering.** Each crop asks for water once, halfway through growing, and pauses until watered. Regrowing apple trees ask again.
- **Menu button** on the garden opens the day's tasks plus Map, Journal, Shop and Settings.

## Map, places and mini-games

- **Next stop** is the first unlocked place not yet visited, then the first with an open daily task.
- **Locked places** (Old Oak Library before Lv 15) can still be opened for a peek, but their games show "Opens at Lv 15" and the visit doesn't count.
- **Host speech bubbles** sit above each host; on Lantern Hill Pip speaks.
- **Mini-game stub.** Items spawn every ~650 ms and take 2.6 s to fall; a miss makes Pip tumble and giggle but costs nothing. Every round earns at least one star. The first round of each game each day pays double seeds. The care-stat nudge is a third, two thirds or all of the game's amount for 1, 2 or 3 stars. Lily Pad Hop pays one dewdrop at 3 stars.
- **Daily place tasks** move forward by one step per round played there (target ÷ 3, rounded up), so three rounds finish one.

## Dev tools

- **Next care day** cures Pip, completes a care day and lets another happen the same calendar day.
- **Set month** jumps the clock without simulating the gap; **time of day** moves forward up to 24 hours and simulates it.
- The dev panel opens with a long press on the seed counter.

## App shell

- **Install hint** appears on Home after 20 seconds in a browser tab (not when installed), with Add (Android) or Share-sheet steps (iPhone), and never again once dismissed.
- **Desktop frame.** Shown when the window is at least 700 px wide with a mouse or trackpad.
- **Offline catch-up** is capped at 30 days and simulated in one-minute steps, clipped at midnight, 7 am, 9 pm and the wheel's end.

## Screen edges and the Menu button (Dec 13, 2026)
- The 390 x 844 design already leaves room for the status bar and home indicator, so the stage no longer shrinks for the bottom safe-area inset.
- When the screen is wider than the design's shape, the stage spans the full width and the design sits in its middle. `--edge` (design px) is the spare width on each side. Side tabs, sheets and scrims reach out by `--edge`, so the tabs' straight side meets the real screen edge, as on the canvas.
- Side tabs follow the canvas markup (36 px wide, chevron, vertical label, icon; straight side on the edge).
- Home and the Garden both use the Garden board's flowerpot Menu button (M6a), from `handover/sprites/ui/ui.menu-pot.svg`.

## Filling the screen (Dec 14, 2026)
Replaces the first two points above. In a phone's browser tab the screen is shorter than 390 x 844 (an iPhone tab is about 390 x 676), so scaling the design to fit left wide bands down both sides.
- **Phones fill the width.** The stage scales to the screen's width and the layout's height follows the screen, from 620 up to 844 design px (`src/ui/layout.ts`). A taller screen centres the 844 design with the scene's colours above and below. Below 620 (an iPhone SE's browser tab), the stage shrinks to fit 620 and slim bands show at the sides. Tablets, phones on their side and computers are unchanged.
- **The bars give back spare room first.** On a shorter screen the top bar moves up into the 40 px kept for the status bar, and the dock moves down into the 36 px kept for the home indicator (less the real safe-area inset when installed).
- **Bands.** Each screen is still drawn in the 390 x 844 design's coordinates, in up to four bands that move up by different amounts (`useLayout` and `Band` in `kit.tsx`): the top bar (`top`), the dock and needs bar (`bottom`), things on the very bottom edge (`low`: a place's games panel, the Map's Next stop bar), and the scene (`scene`). A band sets no z-index, so layering works as before.
- **Which part of each scene stays in view** when there isn't room for all of it:
  - Home: the floor (Pip, bed, wheel, bowl). The top of the wall goes under the top bar.
  - Garden: mostly the Pot House (k 0.35). The roof's leaf tips and the far end of the lawn go under the bars.
  - Places: Pip and the host, just above the games panel, which keeps its full height. The sky goes under the header.
  - Sand bath: the tub, above the tip panel. The Clean meter shortens if it must.
  - Seed Shower: the sunflower heads stay with the header and the ground with the cheek meter. The play field between is squeezed; sprites keep their size, and taps are mapped back, so the rules and balance are unchanged.
  - Map, journal and shop: the header moves up; the map page scrolls under the Next stop bar when it doesn't fit.
  - First run and the evolution moment: their cards rise only as far as they must to fit.
- **Titles let taps through.** The Map's and the journal's page titles span the screen and were covering most of the Back button. They no longer catch taps.

## Free decorating and garden plots (Dec 13, 2026)
- **Place anything anywhere.** Decor has no fixed slots. Each placed item is saved with its own point (`placed.home` / `placed.garden` are lists of `{ uid, item, x, y }`). In Decorate, touching an item picks it up (dragging moves it straight away); with an item picked up, dragging anywhere on the screen moves it, so small things are easy to grab. Nothing is saved until **Place**; **Cancel** leaves everything as it was. **Put away** returns an item to storage, **Swap** trades it for another owned item of the same kind, and **Add** lists owned items that aren't out yet.
- **Zones.** To keep the room sensible, wall pieces (pictures, windows, clocks, the hanging fern) stay on the wall and everything else stands on the floor; in the garden, lights stay in the sky and everything else on the grass. Zones are in `slots.json` (`zones`).
- **Layers.** Things can overlap freely. By default they're drawn by depth: where their feet are (lower on screen = in front), with rugs under everything and wall pieces behind anything standing. In Decorate, **Send back** and **Bring forward** move the picked item past the next thing it overlaps, including Pip and the garden's crops (things level with each other are passed together). The preview shows the real layer; while a finger is dragging, the item is drawn on top. The chosen layer is saved as the item's `z` (same scale as foot y) and kept when it's moved; Cancel throws it away. Pip in bed is drawn just in front of the bed, and veggie-bed crops just in front of their bed.
- **Scene layer.** All scene art (decor, Pip, the wheel, yarn, soil and crops) is drawn inside one `.scene-layer`, so its fine-grained paint order (`zOf` in `Placed.tsx`) never mixes with the interface's: the top bar, needs bar, dock and side tabs always paint above it. (Before, a picture hung high on the wall could paint over the name card.)
- **The placing bar** moves to the top of the screen when the item is low down, so it never covers what's being placed.
- **slots.json entries are default spots now**: where the starter kit goes, where old saves' items are put, and where a newly added item first appears. Each kind's anchor and scale still come from its spot, so a sofa is drawn at the same size wherever it goes.
- **The fence** is one item drawn twice side by side (`copies`), as it was in its old two-position slot.
- **Buying.** After buying furniture or decor, the shop's **Place it** button opens the room (or the garden, for garden pieces) in Decorate with the item in hand. Once it's placed, the button becomes **Move it**. Bundles go to storage (Decorate › Add).
- **Wheel, bed, yarn, mailbox** follow wherever they're placed: Pip runs on the wheel, sleeps in the bed and bats the yarn at their spots. Entering Decorate hops Pip off the wheel.
- **Veggie beds** can go anywhere on the grass; their two plots sit on the bed and move with it, crops and all.
- **Old saves** (schema 1) convert on load: each slot's item becomes a placed item at that slot's spot (the slot id as its uid, so veggie-bed plots still match). The old third plot is removed; its crop moves into a free plot, or back into its seed packet if both are in use.
- **Soil patches.** Each starter plot is drawn as a mound of dug soil (`soil` in `slots.json` is its width) with a seed hole while empty. Veggie-bed plots get no patch: the bed is the soil.
- **Growing stand-ins.** While a crop's sprout or growing art is still a placeholder, a drawn seedling stands in (small for sprout, taller with a bud for growing); a regrowing apple tree shows the tree. Real art shows automatically when the flag is dropped.
- **Tool rings.** With Water, Plant or Harvest chosen, only the plots that tool works on get a pulsing ring, drawn above everything (veggie beds included). Plot bubbles are kept inside the screen.

## Feed tray, sleep, garden and Seed Shower (Dec 14, 2026)

**Feed tray**
- Swiping sideways scrolls the row, by touch or mouse drag, and a flick glides on. A mouse wheel scrolls it too.
- A snack is picked up by lifting it upward (the gesture's first move is mostly up) or by pressing and holding it for 280 ms. A plain tap shows "Drag it up onto {name}".
- When more snacks are hidden, the row's edges fade. With more than four snacks the hint reads "Swipe for more · drag one up to feed".

**Sleeping eyes**
- The sleep pose is still a placeholder, so the stand-in is Pip's standing sprite with closed eyes, made in the browser (`src/sprites/svgEdit.ts`). Open eyes (an ink or ruby ellipse with white catch-lights) become ‿ arcs, Blossom Pip's happy ^ ^ eyes flip to ‿, and Forest Pip's are already closed.
- The closed-eye version is made ahead of time, so the eyes close the moment Pip falls asleep. Drawing the real sleep pose and dropping its placeholder flag replaces all of this.

**Garden sky** (`src/ui/GardenSky.tsx`)
- `scene.garden.svg` no longer has a sky or a sun. The game draws the sky behind the scene, from the game clock (so the dev panel's time jumps move it), and re-reads it every 5 seconds.
- The sun rises at 7 am (`nightEndHour`) from behind the hills just right of the Pot House. It follows an arc that peaks below the top buttons and sets at the right edge at 9 pm (`nightStartHour`). The moon follows the same arc from 9 pm to 7 am. The arc stays right of the house so the sun is never hidden behind it at midday.
- The sky colour moves through night, dawn (6–9 am), day, dusk (7:30–9:45 pm) and night. Stars twinkle at night.
- At dusk and night the land gets a tint (warm at dusk, blue at night). The tint is masked by the scene's own shape, so it covers the land, the house and everything standing on the grass, but not the sky, the moon or lights hung in the sky. The Pot House's window and lantern glow at night.
- The letterbox above and below the stage follows the sky and the tinted grass.

**Pot House**
- The name sign by the door is drawn by the game with the player's chosen name, in capitals like the original "PIP". The sign widens for longer names (up to the door), then the letters shrink to fit.
- Removed the pink bud and its bare stalk from the roof leaf.
- The old vine ran down the right edge with leaves sticking out past the pot. It's replaced by vines that trail over the rim and down the front: a long strand on the right that curls above the lantern, a swag that droops across toward the door, and a short strand on the left. The same change is in `item.pot-house.svg`.

**Mailbox and butterfly**
- The mailbox is redrawn as a blue rural mailbox on a wooden post, after the user's reference photo: a rounded back, a red flag down on its arm, the door open on its bottom hinge, a pink letter poking out, a wooden mounting block and grass at the foot. Its viewBox changed, but the post's foot is still 4 px above the sprite's bottom, so saved positions don't move. The garden's tap area follows the new drawing.
- The yellow butterfly that sat at the foot of the old mailbox is no longer part of the scene. It's its own sprite (`garden.butterfly-yellow`), drawn just above the mailbox's box, tilted 24° and flitting with flapping wings. It follows the mailbox when it's moved in Decorate. Reduced-motion settings stop the animation.

**Seed Shower** (`src/game/seedShower.ts`, `src/ui/SeedShower.tsx`, numbers in `BALANCE.seedShower`)
- Art: the canvas board "Seed Shower · asset sheet" was exported into `handover/sprites/games/seed-shower/` (30 sprites). The play field `scene.game.seed-shower` is the Sunflower Meadow scene with the hosts, sign, picnic and foreground sunflowers taken out. Text baked into the pop sprites was removed, and the game draws the numbers.
- Rules, following the asset sheet:
  - Three sunflowers ripen at random. A ripe one glows and waits to be tapped.
  - A tap shakes the flower for 0.9 s, dropping 5–7 seeds (14% golden) and a petal or two. Then the flower is picked for 1.8 s and regrows.
  - Drag anywhere (or tap) to send Pip there.
  - Pip's cheeks hold 12 seeds, shown as 4 meter segments of 3. A golden seed takes one place and is worth 5.
  - Tap Pip (or the basket) to stash. While he stashes he can't move or catch.
  - A seed that hits full cheeks spills and is lost. Pip shows the overflowing pose, and nothing else is lost.
  - Rounds last 45 s. At the end, or on Finish, whatever is in his cheeks goes into the basket.
- Stars: 1 always, 2 from 40 seeds in the basket, 3 from 80. The seed reward is the game's range in `games.json` by stars, doubled for the first round of the day, as for every game.
- The Meadow's daily task "Collect 20 golden seeds" moves by the golden seeds caught in Seed Shower. The other Meadow games are still stubs and move it a third, as before. `finishGame` takes an optional score (stars, task steps) for full games.
- Pip's game poses exist only as the wild grey Pipling. They're recoloured in the browser for the player's coat (`coat-colour-maps.json`), but every growth stage shows as a Pipling in this game for now.
- Computers: ← and → to run, Space to stash, and 1, 2 or 3 to shake a sunflower.
