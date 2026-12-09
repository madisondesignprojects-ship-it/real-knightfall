# Knightfall — Chapter 1 Asset List

All art is original pixel art drawn in code (Python / PIL) for the Godot 4.3
project. No downloaded or third-party assets. Warm morning palette throughout:
cream walls, wood floors, soft gold sunlight. Character sprites are drawn on a
16×24 pixel grid and saved at 4× (64×96) with crisp pixels — use
nearest-neighbour filtering in Godot. Tiles are 16×16 grids saved at 4× (64×64)
and are seamless (periodic pattern, verified to tile).

## Characters (64×96, 16×24 grid @ 4×)

| File | Size | What it is |
|---|---|---|
| `boy_down_0.png` | 64×96 | Boy walking, facing down — frame 0 (standing / mid-stride) |
| `boy_down_1.png` | 64×96 | Boy walking, facing down — frame 1 (left foot forward) |
| `boy_down_2.png` | 64×96 | Boy walking, facing down — frame 2 (right foot forward) |
| `boy_up_0.png` | 64×96 | Boy walking, facing up (back of head) — frame 0 |
| `boy_up_1.png` | 64×96 | Boy walking, facing up — frame 1 (left foot forward) |
| `boy_up_2.png` | 64×96 | Boy walking, facing up — frame 2 (right foot forward) |
| `boy_side_0.png` | 64×96 | Boy walking, facing right — frame 0 (flip horizontally for left) |
| `boy_side_1.png` | 64×96 | Boy walking, facing right — frame 1 (front leg forward) |
| `boy_side_2.png` | 64×96 | Boy walking, facing right — frame 2 (back leg forward) |
| `boy_idle_down.png` | 64×96 | Boy standing still, facing down |
| `mom_down.png` | 64×96 | Mother standing, facing down — green dress, white apron, hair bun |
| `mom_side.png` | 64×96 | Mother standing, facing right — same outfit, profile |

Boy: brown hair, blue shirt, jeans, brown shoes. Mom: dark-brown hair in a bun,
green dress, white apron.

## Bedroom & kitchen props

| File | Size | What it is |
|---|---|---|
| `bed.png` | 192×96 | Single bed, made — wooden frame/headboard, white pillow, rust-red blanket |
| `alarm_clock.png` | 64×64 | Bedside alarm clock, twin bells, hands at 7:00 |
| `kitchen_table.png` | 192×112 | Wooden kitchen table with two chairs, placemats, small flower vase |
| `breakfast_plate.png` | 96×56 | Plate with toast, fried egg and bacon, fork at the side |
| `fridge.png` | 96×160 | Tall cream fridge/freezer, handles, magnets, kid's drawing |
| `stove.png` | 96×128 | Cream stove, 4-burner cooktop, oven with warm glowing window |
| `sink.png` | 96×96 | Kitchen sink on a wooden cabinet, faucet, soap bottle and sponge |
| `book_knightfall.png` | 96×128 | The book "Knightfall" — deep-blue cover, gold border, sword emblem, gold title |
| `bookshelf.png` | 128×160 | Wooden bookshelf, three shelves of colourful books, the blue Knightfall book leaning on the middle shelf |

## Outdoor

| File | Size | What it is |
|---|---|---|
| `bus_stop_sign.png` | 64×160 | Bus stop sign — grey pole, blue sign with white bus glyph |
| `bus.png` | 384×128 | Yellow school bus, side view — windows, folding door, "SCHOOL BUS" lettering, stop sign, wheels |
| `tree.png` | 128×192 | Leafy green tree with trunk, highlight clusters and a few red apples |
| `house_exterior.png` | 256×192 | Small suburban house front — cream walls, pitched red roof, chimney, lit windows, door, steps, bushes |

## Interior props

| File | Size | What it is |
|---|---|---|
| `door.png` | 80×160 | Wooden interior door, two panels, gold knob |
| `window.png` | 96×128 | Window with morning light — gold-to-blue sky, sun, distant rooftops, white muntin bars |
| `clock_face.png` | 128×128 | Round wall clock face, cream, tick marks, "12" numeral, centre pin — **no hands** (game draws hands in code) |

## Seamless tiles (64×64, 16×16 grid @ 4×)

| File | Size | What it is |
|---|---|---|
| `tile_wood_floor.png` | 64×64 | Warm wood floorboards, two planks per tile, grain streaks |
| `tile_carpet.png` | 64×64 | Warm rust carpet with diamond weave |
| `tile_wall.png` | 64×64 | Cream wall with faint vertical wallpaper stripe |
| `tile_grass.png` | 64×64 | Green lawn with blade tufts |
| `tile_road.png` | 64×64 | Dark asphalt with light speckle |
| `tile_sidewalk.png` | 64×64 | Light grey pavement with expansion joints |

Total: 34 PNG files (Chapter 1). All verified to open in PIL, none blank or fully
transparent.

## Chapter 2 — the created character (64×96, 16×24 grid @ 4×)

The hero base carries **no hair and no eyes** — those come from tintable
overlays drawn white and coloured at runtime, so any chosen hairstyle,
hair colour, eye shape, and eye colour works without baked variants. Head
geometry matches the Chapter 1 boy exactly, so overlays align on every
walk frame.

| File | Size | What it is |
|---|---|---|
| `hero_boy_down_0/1/2.png` | 64×96 | Created boy, facing down — frames 0/1/2 (blue shirt, jeans) |
| `hero_boy_up_0/1/2.png` | 64×96 | Created boy, facing up — frames 0/1/2 |
| `hero_boy_side_0/1/2.png` | 64×96 | Created boy, facing right — frames 0/1/2 |
| `hero_girl_down_0/1/2.png` | 64×96 | Created girl, facing down — frames 0/1/2 (rust dress) |
| `hero_girl_up_0/1/2.png` | 64×96 | Created girl, facing up — frames 0/1/2 |
| `hero_girl_side_0/1/2.png` | 64×96 | Created girl, facing right — frames 0/1/2 |
| `hair_short_down/up/side.png` | 64×96 | Short hair overlay, white (tinted at runtime) |
| `hair_long_down/up/side.png` | 64×96 | Long hair overlay — locks past the shoulders / down the back |
| `hair_ponytail_down/up/side.png` | 64×96 | Ponytail overlay — tail to the side / behind |
| `hair_bun_down/up/side.png` | 64×96 | Bun overlay — topknot |
| `eyes_round_down/side.png` | 64×96 | Round eye overlay, white (tinted at runtime) — down has two eyes, side one |
| `eyes_wide_down/side.png` | 64×96 | Wide eye overlay — 2 px tall |
| `eyes_narrow_down/side.png` | 64×96 | Narrow eye overlay — horizontal dashes |
| `tile_dirt_dark.png` | 64×64 | Dark dirt floor for the hole, with pebbles — seamless |

Chapter 2 total: 18 hero bases + 12 hair overlays + 6 eye overlays + 1 tile
= 37 PNG files, all drawn by `tools/draw_assets.py`.

## House banners (in `assets/banners/`, NOT drawn by the script)

The six saved heraldic banner posters, reused as-is for house/sigil
selection in character creation. Binary `.webp` files, carried in the repo.

| File | What it is |
|---|---|
| `baylor.webp` | House Baylor — crimson field, bone-coloured rearing bear; "Bravery makes a Baylor" |
| `sisaliss.webp` | House Sisaliss — deep green field, black viper coiled around a dagger; "Stay in the grass" |
| `walton.webp` | House Walton — gold field, black longbow with drawn arrow in a coin ring; "Prosperity comes with a price" |
| `ember.webp` | House Ember — near-black field, orange flame with glowing cracks; "For an ember burns brightest in the dark" |
| `mithius.webp` | House Mithius — violet-black field, pale crescent moon holding a bleeding eye; "The darkness takes, the darkness gives" |
| `chosen.webp` | House of the Chosen — royal blue field, gold sunburst halo around a four-point star; "Blessed be the light" |
