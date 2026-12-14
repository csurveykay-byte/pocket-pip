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
