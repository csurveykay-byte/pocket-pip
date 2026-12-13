> Copied into the handover pack on Dec 13, 2026. These notes are background: where they disagree with the build prompt,
> the prompt wins (for example, the journal shows care stats as shares, and the game rules are final in the prompt).

# Pocket Pip redesign v2: design notes

Canvas: https://claude.ai/artifact/P2XXbMgzeuzLciVf3TTYTY (Pocket Pip redesign)

## Character concept
Pip is a tiny dwarf hamster that hatches from a sunflower seed. Its default coat is based on a Djungarian dwarf: a grey-brown ticked back, a dark forehead patch and dorsal stripe, darker sides, grey ears with pale pink insides, and a cream muzzle and belly. It has a leaf sprout growing from the top of its head, chubby cheeks, whiskers and little paws held at its chest. Pip lives in the Pot House, a giant terracotta flowerpot home in Pipwood Hollow. (Redesigned from a seed creature to a hamster on Dec 11, 2026, then recoloured as a dwarf the same day.)

## Evolution line
1. **Seed**: a newborn hamster asleep in a striped sunflower-seed shell, with the top half of the shell worn as a cap, in a moss nest. The player warms it by tapping, and it hatches by the 8th tap at the latest.
2. **Pipling** (care days 1–3): round baby hamster with one leaf. Learns its name.
3. **Sproutling** (care days 4–10): two leaves, coral knit scarf, waving paw. Care style is tracked during this stage.
4. **Final form** (when care day 10 completes): picked by the highest care stat.
   - Affection → **Blossom Pip**: pink flower crown, petal skirt. Unlocks flower decor.
   - Appetite → **Berry Pip**: berry cluster, stuffed cheeks, gingham apron, carries a tart. Unlocks the bake-off mini-game.
   - Rest → **Forest Pip** (renamed from Grove Pip): moss hood with ears poking through, toadstool, sapling, spectacles, lantern. Unlocks the night garden.
   - All forms use the player's chosen skin; the default is the wild grey dwarf coat.
   - Secret form (full-moon nights only), still to be designed.

Sprite spec: 200 × 210 canvas, 4 px outline #5A3B2B, cel shade offset (−9, −7), blush #F4A38C at 75%. Default coat #AFA49A with shade #8E8379, belly #FBF6EE, stripe and side line #4F4742, forehead patch #6A615B, ears #857970 with inner #EFCFC8, nose #E8848A.

## Visual language
- Palette: Ink #5A3B2B, Bark #8A5734, Oak #C98E5A, Paper #FBF3E4, Cream #FFF9EE, Parchment #F3E6CC, Leaf #8DB06A, Moss #5E7F45, Sage #A9C08A, Berry #E07A5F, Blush #F2A7A0, Petal #F49AB0, Butter #F4C95D, Pond #8FC6CB, Plum #9A6FA8.
- Type: Fredoka 600 for display and buttons, Nunito 600–800 for body and labels.
- UI: 2.5 px ink outlines, chunky buttons with a 0 4 px ink drop, cream panels, pill chips, gingham and polka-dot fills. Badges are #C2412D with white text (passes contrast).
- Flower petals overlap each other in a fan, so no gaps show the layers beneath. A back row of petals may peek out only at the tips.
- Shading stays inside each part's own outline. No shade line or stroke crosses another outline.
- Needs: Tummy, Joy, Energy, Clean. Currencies: seeds (soft, shown as a striped sunflower seed) and dewdrops (premium). Acorns were replaced by seeds on Dec 11, 2026.

## Game rules (decided Dec 13, 2026)
Proposed defaults for the details (numbers, the care-day rule, the cure) are in the doc "Pocket Pip build prompt" until confirmed.
- **Care days:** growth counts care days, not calendar days, so players go at their own pace.
- **Care stats:** Affection, Appetite and Rest are visible as three bars in Pip's journal. Feeding raises Appetite, petting and play raise Affection, sleep raises Rest. Plants and mini-games add on top.
- **Empty needs have real stakes:** Pip can get poorly and needs a cure bought in the shop. Pip never dies or runs away.
- **First run:** warm the seed with taps (8 at most), hatch, then name Pip.
- **Feeding:** the Feed button opens a tray of owned food; drag a food onto Pip.
- **Pronoun:** the player picks one on the naming screen. In-game text uses the player's choice.
- **First build:** the whole game as a rough, playable prototype with placeholder art and stubbed mini-games, built in Claude Code from the handover pack.

## Screens on the canvas
Home (Pip's room), Garden (outside the Pot House), World map (Pipwood Hollow), Pip's journal (profile and growth path), and the shop (Bramble & Co.). The screens are linked as a clickable prototype. The shop has five tabs: Furniture, Decor, Plants, Food and Outfits. Outfits has a Coats / Scarves toggle. Wall and garden items sit under Decor. Furniture has a toggle for All furniture, Sofas & chairs and Wheels. All three shop boards link to each other through it.

Garden details:
- **Campfire (C2b):** a ring of grey stones, five in front and four behind, with sticks pointing into the middle. It has a three-tone flame (red-orange #E0593A outer, orange #EFA23B middle, yellow #F6D04D core), floating embers and a soft warm glow. It is drawn only on the Garden board; the World kit's Campfire (Garden · 220) is still the old design.
- **Menu button (M6a):** a terracotta flowerpot the size of the old button (92 × 80) with a dotted rim like the Pot House. Three leaves grow out of the top like the Pot House roof, and a cream "Menu" label sits on the pot. It is drawn only on the Garden board; Home and Home · Pip on the wheel still show the old yellow Menu button.

## World kit
16 indoor pieces (Hearth collection), 13 outdoor pieces including the Pot House, 12 unlockable plants, 3 map landmarks (Bramble Market, Old Oak Library, Lantern Hill) and festival bunting.

Asset fixes (Dec 11, 2026): the pot-belly stove grate now has four evenly spaced bars across the whole fire window. The potted monstera now has stems from the soil to every leaf, and its leaves have real cut-outs. Veggie bed carrots now sit in the soil behind the front board. The watering can is one joined shape (handle, spout and rose). Fruit on the apple tree, flowers on the bush and lemons on the lemon tree are evenly spaced inside the leaves. The Lantern Hill lantern is planted in the hill. Bonsai branches now join the trunk.

## Sofas (added Dec 12, 2026)
The shop's Furniture tab now has an "All furniture / Sofas & chairs" toggle. Sofas & chairs shows:
- a large preview with colour swatches;
- a two-column list of every sofa;
- a Buy bar.

Each sofa is built from soft shapes (back cushions, arms, seat cushions and base), each with a Pip-style shade on the lower right. The designs follow the user's three reference photos.

| Sofa | Design | Colours | Price |
|---|---|---|---|
| Button-back loveseat | Chunky rounded arms, two tufted back cushions with star-crease buttons, puffy seats, peg legs | Rose, Sage | 900 seeds |
| Comfy track sofa | Straight box arms, one long back cushion, two seats, slim dark legs | Denim, Mustard | 1,100 seeds |
| Rolled-arm classic | Scroll arms, a two-part back that dips in the middle, seats with a front band, bun feet | Cocoa velvet, Lilac | 1,400 seeds, unlocks at Lv 10 |

All sofas seat two and give Rest + while Pip naps on them.

The Gingham armchair keeps one seat but is restyled to match: rolled scroll arms, a button-tufted back, a banded seat cushion, peg legs, its gingham and its coral cushion. The change shows everywhere it appears: Pip's room, the shop, the World kit, Map A and Old Oak Library (in teal). The canvas board "Sofa collection" shows every sofa large, plus the armchair before and after.

## Plant collection (unlocks by Pip's level)
Each plant boosts a care stat while placed, so players can steer Pip toward a final form.

| Plant | Unlocks | Price | Boost |
|---|---|---|---|
| Snake plant | Lv 5 | 180 seeds | Clean + |
| Cactus trio | Lv 6 | 140 seeds | Joy + |
| Fiddle-leaf fig | Lv 8 | 360 seeds | Joy + |
| Golden pothos (on stand) | Lv 10 | 220 seeds | Clean + |
| Pine bonsai | Lv 12 | 480 seeds | Rest + |
| Lavender pail | Lv 14 | 200 seeds | Rest ++ |
| Moth orchid | Lv 16 | 320 seeds | Affection ++ |
| Moss terrarium | Lv 18 | 260 seeds | Rest + |
| Lemon tree | Lv 20 | 650 seeds | Appetite ++ |
| Bird of paradise | Lv 22 | 720 seeds | Joy ++ |
| Moonflower trellis | Lv 25 | 900 seeds | Rest +++ at night |
| Glowcap jar | Lv 30 | 40 dewdrops | Full-moon helper (secret form hint) |

## Skins (coats, bought with seeds)
Each skin recolours Pip at every growth stage and keeps its outfits.

| Skin | Based on | Tier | Price |
|---|---|---|---|
| Wild grey (default) | Djungarian dwarf | Starter | Free |
| Golden | Syrian golden agouti (ticking, cheek flashes) | Common | 600 |
| Black-eyed cream | Syrian cream | Common | 600 |
| Cinnamon | Syrian cinnamon (ruby eyes) | Uncommon | 1,200 |
| Dove | Syrian dove (ruby eyes) | Uncommon | 1,200 |
| Golden banded | Syrian banded (white middle band) | Uncommon | 1,200 |
| Sable | Syrian sable (cream eye rings) | Rare | 2,500 |
| Black | Syrian black (white bib and paws) | Rare | 2,500 |
| Pearl | Winter white dwarf, pearl | Rare | 2,500 |
| Tortoiseshell | Syrian tortoiseshell and white | Epic | 4,000 |

## Scarves (Sproutling outfit, shop Outfits tab > Scarves, prices in seeds)
Soft, chunky knitted scarves with no hard angles, drawn as a loop plus two ends:
- **Loop:** a soft elliptical loop around the neck. Its back half sits behind Pip, so it puffs out past his sides and peeks over his shoulders.
- **Over end:** it rises out of the neck opening, rolls over the loop with a fold line and a soft shadow, then falls in a gentle S-curve.
- **Under end:** it hangs from beneath the loop beside the over end.
- **Shapes:** the ends are generated as smooth ribbons along a curved centre line, with a softly rounded hem and coloured fringe.
- **Stripes:** they follow the form, wrapping around the loop and running across each end as it curves.
- **Knit detail:** dashed rib lines and small U-shaped sag creases add texture.
- **Line-up:** fill, stripes and outline share one shape per piece, so the colours line up.

| Scarf | Colours | Price |
|---|---|---|
| Coral knit (default) | Solid coral | Free |
| Cocoa & sky | Brown and sky-blue stripes | 300 |
| Peppermint | Red and frost-blue stripes | 300 |
| Raspberry | Pink and red stripes | 300 |
| Marmalade | Orange and yellow stripes | 300 |
| Confetti marl | Multicolour marled stripes | 450 |

## Food (shop Food tab, prices in seeds per serving)
| Food | Type | Effect | Price |
|---|---|---|---|
| Sunflower seeds | Staple | Tummy +10, Joy +5 | 8 |
| Pumpkin seeds | Staple | Tummy +12 | 10 |
| Pea flakes | Staple | Tummy +15 | 6 |
| Apple (slices, pips removed) | Fresh | Tummy +8, Joy +5 | 12 |
| Cucumber | Fresh | Tummy +6, Clean +5 | 10 |
| Broccoli | Fresh | Tummy +12 | 14 |
| Mealworm | Treat | Energy +15 | 30 |
| Goji berry | Treat | Joy +12 | 25 |
| Dried apricot | Treat | Joy +10, Energy +5 | 20 |
| Dried banana | Treat | Energy +10 | 18 |

## Play & care (added Dec 12, 2026)
**Running wheel**
- Pip's room has **W1 · Open spokes** (furniture, 380 seeds): an oak wheel with a double rim, 8 open spokes, a back post and a base plank. Tap it and Pip hops on; tap again, or wait a minute, and Pip hops off.
- Shop upgrades (Furniture › Wheels), looks only: Joy and Energy are the same, and the player can swap back any time.
  - **W2 · Leaf plate** (600 seeds): a sage back plate with a leaf pattern, a cream riveted rim and a sage pedestal.
  - **W3 · Wagon wheel** (900 seeds): a wooden wagon wheel with an iron tyre on a log X-stand.
  - **W4 · Sunflower** (1,200 seeds): overlapping petals around a seed-pattern back, on a stem in a small terracotta pot.
- On every wheel the axle hub sits behind Pip, and each keeps 8-way symmetry so the spin loop works.
- Animation: 6 frames at 10 fps, looping. The wheel turns 7.5° a frame (45° a loop, matching its 8 spokes, so the loop never jumps).
- Pip runs in a new side-view pose: diagonal leg pairs, a 3 px body bob, swaying ears and sprout. The run cycle also works on its own for walks in the garden or on the map.
- While running: Joy +2 a minute, Energy −1 a minute.

**Sand bath mini-game**
- The dock's Wash button (sponge and suds) is replaced by a Bath button with a small sand bath icon. It shows a ! badge when Clean is low. The Clean meter now uses the same icon.
- Tapping Bath opens the mini-game: Pip sits in a large ceramic sand bath with a vertical Clean meter on the right.
- Tap Pip to roll: 6 frames at 120 ms (sit, tip over, on the side, belly up, other side, shake off) with sand puffs. Each roll adds 14% clean. Taps during a roll are ignored.
- Starts at 20% clean, so about 6 rolls fills the meter. Dust specks on Pip's fur fade as the meter fills.
- At 100%: "Squeaky clean!" card with Clean 100%, Joy +10 and 15 seeds, plus Roll again and Back to room.
- Tip shown in the game: hamsters clean their fur by rolling in sand and never need a water bath.

Canvas: the "Play & care" row has the asset sheet (all frames, the icon, the tub, the dirt levels, the effects and the meter states), the room with Pip on the wheel (animated), a playable sand bath, and mid-roll and all-clean screens.

## World map redesign options (added Dec 12, 2026)
**Chosen: C · Pip's journal** (Dec 12, 2026). Its Lantern Hill label now sits centred under its sticker like every other place, with no arrow.

The canvas has a new row with three options. The old map stays on the canvas as "World map · previous version". All three show the same 7 places: Pip's Pot House, Bramble Market, Sunflower Meadow, Lily Pond, Toadstool Woods, Lantern Hill, and Old Oak Library (locked until Lv 15). In each, the back button goes to the Garden. On Map C, "Walk there" goes to Bramble Market (see Places).

**A · Storybook parchment**
- An illustrated map on parchment with a winding river into the lily pond, two bridges, dirt paths and forests.
- Places are named on ribbon banners. The selected place gets a dark banner.
- Pip's pin stands over the Pot House. The library is hidden in fog with a lock.
- A wooden "Pipwood Hollow" sign, plus a compass rose.
- Bottom sheet for the selected place: open hours, walk time, "New this week" items, and Walk there / Details.

**B · Floating island**
- Pipwood Hollow as a small island on a calm sea, with a sandy beach, an earth cliff and a stream that runs into the pond and over a waterfall.
- Each place has a pointed tag pin (icon + name) whose tip sits on the landmark. The selected place has a dark tag with a butter ring. The Home tag shows Pip's face.
- A progress chip ("4 of 7 visited") and a weather/time chip.
- A swipeable carousel of place cards, e.g. Bramble Market (Walk there) and Lantern Hill (Remind me for the 7 pm lantern walk).

**C · Pip's journal**
- A notebook page with a dot grid, spiral binding and margin line.
- A hand-drawn map taped in with washi tape. Places are round stickers with white borders; the library sticker is greyed out.
- The land and the Toadstool Woods patch have softly rounded corners, with no sharp point where their outlines close.
- Labels in the style-guide fonts (Fredoka for map labels and headings, Nunito for list text), with a paper halo so they stay readable over the river. They were handwritten in Patrick Hand until Dec 12, 2026.
- A "Places I've been" checklist with a 4/7 stamp, and a sticky note of today's errands.
- A "Next stop" bar with Walk there.

## Places and mini-games (added Dec 12, 2026; first draft)
Tapping a sticker on Map C opens that place's screen. The Pot House sticker goes to the Garden, and the map's "Walk there" goes to Bramble Market. Home and Garden now link to Map C.

Every place screen has the same layout:
- a header with Map back, the place name, the time of day and seeds;
- a daily task chip and a photo button;
- an illustrated scene with Pip, a host character with a speech bubble, and tappable game markers;
- a "Games here" panel of swipeable game cards.

The places, each with its three games (the first two are on the place screen, the third is a spare idea):

| Place | Look | Host | Games |
|---|---|---|---|
| Lantern Hill | Dusk, kites, lantern path, walnut-shell sled | – | Kite Flight (hold to climb), Toboggan Run (winter event, tap to hop), Light the Lanterns (repeat the pattern, after 7 pm) |
| Sunflower Meadow | Midday, tall sunflowers, bees, picnic | Buzzby the bee | Seed Shower (catch seeds in Pip's cheeks), Pollen Path (draw the bee's route), Meadow Hide & Seek |
| Lily Pond | Morning, lily pads, dock, leaf boats | Freddie the frog | Lily Pad Hop (timing), Leaf Boat Regatta (steer and race), Frog Chorus (music memory) |
| Toadstool Woods | Twilight, giant glowing toadstools, fireflies, stump house | Shelly the snail | Mushroom Bounce (climb), Firefly Catch (tap as they glow), Forager's Basket (find items) |
| Bramble Market | Afternoon, berry and bakery stalls, bunting | Rosie the rabbit & Molly the mouse | Bramble Bake-off (the Berry Pip game), Market Rush (fill orders), Fair Scales (balance weights) |
| Old Oak Library | Evening, inside a hollow oak, round window | Professor Hoot the owl | Word Burrow (letter seeds), Shelf Sort (sort books by colour), Story Time (bedtime choices). Opens at Lv 15; the screen is a preview. |

Scene details:
- **Lantern Hill:** a broad hill with gentle slopes, so the sled, lamp post and bench all sit on it. At the top, the dirt path widens into a small clearing that holds the lamp post's base and the bench. Both bench feet stand on the clearing, with a soft shadow. The distant kite's white string sits behind everything except the sky, stars and moon. The fish kite's wavy streamer trails from its tail.
- **Toadstool Woods:** on all three toadstools (red, teal and the small yellow one), the stem outline is drawn over the stem's shade, so it is an even thickness all the way round. On all three ferns, each pair of leaflets starts on the stalk and follows its curve, angled toward the tip and smaller near the top.
- **Leaf Boat Regatta card:** Pip sails a leaf boat and Freddie sails a lily pad with a mast and sail. Freddie sits on the pad.
- **Bramble Market pies and punnets:**
  - The pies are whole and built from matching ovals: a deep cream dish and a wavy golden crimp. All their outlines are one even width.
    - **P3:** a golden top crust with leaf-shaped steam vents.
    - **P4:** a pumpkin pie with a cream swirl.
  - The punnets have a rolled rim on all four sides, with the berries heaped over the front rim.
    - **B1:** blueberries in a mint punnet.
    - **B2:** strawberries in a teal punnet.
    - **B3:** blackberries in a mint punnet with a kraft tag.
    - **B4:** a trio: blueberries in mint, raspberries in pink and blackberries in blue.
  - Where they appear:
    - The bakery stall shows P3 and P4 beside the loaf. The berry stall shows B1, B2 and the blue blackberry punnet.
    - Rosie holds B3 and Molly holds P3, on the market screen and the Friends board.
    - The Bramble Bake-off card shows P3. Market Rush uses the pink raspberry punnet.

Rules for every game:
- One-thumb controls.
- 30–90 second rounds.
- Each round costs 5–10 Energy and gives Joy, seeds and a nudge to one care stat: Affection leads to Blossom Pip, Appetite to Berry Pip, Rest to Forest Pip.
- 1–3 stars a round, with no harsh fails.
- The first round of each game each day pays double seeds.
- Some games only open at certain times of day or in certain seasons.

The full write-ups (how to play, rewards and tie-ins) are on the canvas board "Mini-game ideas by place".

**Mini-game graphics (started Dec 12, 2026).** Each game gets an asset sheet (every sprite, prop, Pip pose and effect it needs, ready to export) on its own new canvas board. The boards sit in the canvas row "Mini-game graphics: Sunflower Meadow", and existing boards are not edited. Work goes one place at a time, starting with Sunflower Meadow. Options are sketched roughly in the chat first; only the picks are drawn on the canvas.

**Seed Shower** (board "Seed Shower · asset sheet")
- Pip's cheek pouches fill in five stages: empty, a little full, half full, full and overflowing.
  - Full is option C: balloon cheeks with seed bumps along the lower edge.
  - From half full, seed shapes show through the stretched fur.
  - Overflowing adds > < eyes, seeds poking out of the mouth and a few seeds spilling.
  - The pouches are their own layer, so they work at every growth stage and with every skin. They are drawn on the Pipling in the wild grey coat, in the 200 × 210 sprite frame.
- Pip's moves: catch (looks up, mouth open, paws up), run left and run right (a 9° lean with speed lines), and a three-frame stash (squeeze, pour, done).
- Sunflowers: idle, ripe (glow ring and striped seeds in the centre), shake left, shake right, and picked (pale centre, then regrows).
- Falling items: seed (+1), golden seed (+5, glows) and petal (no score).
- Stash container: a wicker basket that matches the picnic basket, with a red gingham cloth. It has three states: empty, some seeds, and heaped with a golden seed on top.
- Effects: catch pop, golden pop, petal flutter, stash whoosh, spill, and a cheeks-full badge (#C2412D).
- Game bits: a cheek meter (four segments; coral with a badge when full), a timer chip (0:45), a seed count chip and a basket total pop.

**Pollen Path** (board "Pollen Path · asset sheet")
- Buzzby: two flying frames (wings up, wings down), pollen-dusted and cheering. He matches his Friends board design, with Pip-style lower-right shading added.
- Flowers in pink, butter, plum and sky, each as a bud, opening and bloom. The butter flower has an orange centre so it stands out.
- Board (pick A): a checkerboard grid of soft grass tiles in light and dark. Pebbles block squares. There are bud and bloomed tiles too.
- Path (pick C): the line takes the colour of the last flower Buzzby visited, and is cream before the first flower. A run of same-colour flowers glows and counts as a combo. The pieces are straight, rounded corner, colour change and combo glow, plus an example puzzle with a full route.
- Effects: bloom burst, pollen trail, combo ×2 and ×3, back up (when blocked, the last step fades and undoes), and all in bloom.
- Game bits: a flower count chip, plus Undo and Restart buttons.
- Hive (pick H3): a white cottage hive like a British WBC hive.
  - Three cream tiers, each flaring out over the one below, with a soft shadow under each overhang.
  - A coral pitched roof with a cream gable, a butter vent and a coral eave board. A small butter hexagon sits on the middle tier.
  - The entrance slot and its oak landing board sit inside the bottom tier, which stands on a wider oak base with two legs.
  - It appears on the hive tile, at the start of the example puzzle (where the path runs out from behind it) and large in the Hive card. The small versions drop the hexagon and the ground shadow.
- Grass tufts appear only on empty squares, never under a flower, pebble, the hive or the path.

## Friends of Pipwood Hollow (added Dec 12, 2026)
The friends are drawn like Pip: one joined outline, soft lower-right cel shading and rosy cheeks. Their canvas board is "Friends of Pipwood Hollow".

- **Rosie the rabbit** (new) runs the berry stall at Bramble Market and hosts Market Rush and Fair Scales.
  - Look: cream-white fur, pink inner ears, one floppy ear, a pink rose clip and a lilac apron. She carries a basket of blackberries.
  - Personality: up at dawn to pick berries, she knows every bush and is a little forgetful.
  - Catchphrase: "Fresh blackberries, picked this morning!"
- **Molly the mouse** (new) bakes at the Bramble Market bakery. She runs the Bramble Bake-off and writes the baking list for Forager's Basket.
  - Look: tan fur with a cream muzzle, big round pink-lined ears, a chef's hat, a white apron with red trim and a curly tail. She carries a pie.
  - Catchphrase: "Pies at three. Come and bake with me!"
- **Freddie the frog** hosts the Lily Pond games. He was called Rosie the frog until Dec 12, 2026; the name Rosie now belongs to the rabbit.
- **Buzzby the bee** is at Sunflower Meadow, **Shelly the snail** in Toadstool Woods, and **Professor Hoot the owl** at Old Oak Library.

Mrs Bramble the hedgehog, the first draft's market keeper, has been replaced by Rosie and Molly. The market keeps its name.

## Open questions
- Secret fifth form design
- Seasonal variants (winter Pot House, autumn rugs)
- Animation set for each stage (idle, happy, eat, sleep)
- What still needs deciding before the prototype: see the doc "Pocket Pip pre-prototype review" (Dec 12, 2026). Most of it was settled on Dec 13 (see Game rules); the remaining proposed defaults are listed in "Pocket Pip build prompt".


## Changelog
**Dec 13, 2026 · wheel, pies and punnets; game rules**
- Picks:
  - W1 replaces the old wheel. W2–W4 are cosmetic shop upgrades at 600, 900 and 1,200 seeds.
  - P3 and P4 are both used; P1 and P2 are dropped.
  - B1–B4 are all used.
- Canvas:
  - **Wheel & sand bath assets:** W1 replaces the old wheel in the empty wheel, the live loop and all 6 frames. A new "Shop upgrades" row shows W2–W4, empty and with Pip. The board grew 80 px, and the rows below moved down to make room.
  - **Home** and **Home · Pip on the wheel:** now show W1.
  - **Shop · Wheels:** new board beside the other shop mock-ups. It has a W2 preview, the four wheel cards and a Buy bar.
  - **Place · Bramble Market, Friends of Pipwood Hollow** and the **Bramble Bake-off** and **Market Rush** cards on the Mini-game ideas board: the new pies and punnets.
  - **P4:** its outlines are now one even width all the way round.
- Closed: the two Bramble Market comment threads (pies and cartons).
- Shop and Sofas boards: the Furniture toggle now has a third segment, Wheels, linking to the new page.
- Game rules decided (see Game rules). The build prompt for Claude Code is drafted in the doc "Pocket Pip build prompt".

**Dec 12, 2026 · canvas comment round 2**
- Mini-game ideas board, Leaf Boat Regatta card: Freddie was floating above his leaf boat. He now sits on a lily pad with the mast and sail, and the water ripples sit below the pad.
- Resolved the earlier petal comment on the Meadow Hide & Seek card (fixed in round 3) and the floating-frog comment.
- Still open, waiting for picks: Bramble Market pies, berry cartons, garden campfire and menu button (see Open questions). Also open: whether to give the other sunflowers overlapping petals.

**Dec 12, 2026 · mini-game graphics, round 3**
- Hive: picked H3. Redrawn to fix overlaps in the sketch: the roof's shade line crossed its outline, the tier shading crossed into the outlines below, the entrance bar sat across the base line, and the bottom tier ended exactly at the stand's corners. Added to the Pollen Path board in place of the placeholders.
- Pollen Path board: fixed grass tufts. One tuft per square had been hidden under the tile, and tufts now stay off occupied squares and the path.
- Mini-game ideas board, Meadow Hide & Seek card: widened the sunflower petals so they overlap each other with no gaps (canvas comment). The same sunflower on the Seed Shower card, the Sunflower Meadow place screen and the Seed Shower asset sheet is unchanged for now.

**Dec 12, 2026 · mini-game graphics, round 2**
- Picks: S1 C (all five cheek stages drawn), S2 A (wicker basket), P2 A (grass-tile grid) and P3 C (colour path).
- Added a canvas row, "Mini-game graphics: Sunflower Meadow", with two new boards: "Seed Shower · asset sheet" and "Pollen Path · asset sheet". No existing boards were edited.
- Hive: set aside the first three options. Looked up real hive types (skep, hackle, bee bole, WBC, log hive) and sketched six new options, H1–H6, in the chat. The Pollen Path hive square stays a placeholder until one is picked.

**Dec 12, 2026 · mini-game graphics, round 1 (chat only, canvas unchanged)**
- Started the mini-game asset sheets with Sunflower Meadow. Rough sketches in the chat cover the fixed pieces of Seed Shower and Pollen Path, plus options S1–S2 and P1–P3 (see Open questions).
- References: Pinterest could not be reached (it blocks automated access, and Claude in Chrome was not connected). The sketches follow the Meadow place screen and common cartoon styles.

**Dec 12, 2026 · canvas comment round**
- Map C: rounded the sharp top-left corners of the land and the Toadstool Woods patch, fill and outline.
- Lantern Hill: changed the hill to a broader shape with gentler slopes. The path now widens at the top into a clearing for the bench and the lamp post's base. Both bench feet are on the ground. The far kite's string is layered behind everything except the background. The wavy streamer now hangs from the fish kite's tail, not from its string.
- Toadstool Woods: fixed the broken outline at the base of the small yellow toadstool's stem.
- These fixes were made on those three boards only. They have not been spread to other boards yet.
- Pies, berry cartons, campfire and menu button: rough options sketched in the chat (see Open questions). The canvas is unchanged and those four comments stay open.
- Notes: removed the old four-tab shop list from "Screens on the canvas". The shop has five tabs.

**Dec 12, 2026 · picks and round 3**
- Garden board: campfire replaced with C2b (as approved) and the Menu button with M6a, drawn at full polish. The campfire and menu comments are resolved. Not spread yet: the World kit's Campfire, and the Menu button on Home and Home · Pip on the wheel.
- Toadstool Woods (canvas comments): the fern leaflets now start on the stalk and follow its curve (all three ferns), and the red and teal toadstool stems have even outlines.
- Pies and berry cartons: redrawn as round 3 sketches in the chat (see Open questions); canvas unchanged and both comments still open.
- Running wheel: four alternative designs sketched in the chat (W1–W4). The current wheel draws its axle hub over Pip's head; every option moves it behind him.
- Notes: fixed the map section, which said "Walk there" opens the shop; Map C's goes to Bramble Market. Added the doc "Pocket Pip pre-prototype review".

**Dec 12, 2026 · options round 2 (chat only, canvas unchanged)**
- Pies: removed the light line over the bottom outline on P3 and P4.
- Berry cartons: redrew B1–B4 as proper four-sided punnets in consistent perspective.
- Campfire: C2 preferred; added C2b (C2 with C3's fire colours).
- Menu button: added three versions each of M1, M6 and M7.
- The four point-2 comments stay open until picks are made.