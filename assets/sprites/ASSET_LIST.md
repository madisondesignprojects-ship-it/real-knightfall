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

Total: 34 PNG files. All verified to open in PIL, none blank or fully
transparent.
