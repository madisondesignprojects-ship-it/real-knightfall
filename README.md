# KNIGHTFALL

*A boy opens a book. The book opens a world.*

An HD-2D-style medieval RPG, built in the browser with **Phaser 3 + Vite + TypeScript**.
The design script (Jacob's consolidated design document) is the source of truth: anything
marked TBD there stays TBD here.

## Play
- Arrow keys / WASD to move, **E / Space / Enter** to interact and advance text.
- Touch screens get a drag stick (left half) and an action button (right half).
- Saving is automatic (localStorage key `knightfall.save.v1`).
- Add `?fx=low` to the URL to force the light graphics mode (the game also switches by itself on slow devices).

## Build order status
1. Chapter 1 — Humble Beginnings: playable, alarm to book.
2. Chapter 2 — How Will They Write Your Story?: hole, prompt, character creation, six house sigils, name, falling-book mini-movie.
3. Core stats, side stats, leveling, level-gated weapons (journal: press **C** after Chapter 2). A locked weapon refuses and says why.
4. First constellation perk tree: spend a level's perk point to light a star and unlock it.

Steps 3–4 numbers (starting stats, XP curve, weapon requirements, star layout and effects) are placeholders: the script lists them as TBD.
Until real activities exist, the end screen has a clearly labelled "Train (test: +60 XP)" button.

## Layout
```
src/core      constants, save, controls, audio (synthesized), houses, checkpoint routes
src/art       code-drawn pixel art: textures, characters (walk cycles generated from a "look")
src/fx        HD-2D stack: colour grade, bloom, tilt-shift DOF, vignette, lights, dust, parallax
src/systems   UI overlay scene (dialogue, choices, cards, touch stick), RoomScene base
src/scenes    Boot, Title, ch1/*, ch2/*, End
public/banners  Jacob's six house banners (saved art asset, reused as-is, resized)
scripts       playtest.mjs (headless play-through), beauty.mjs (full-quality stills)
shots         screenshots from the play-through
```

## Develop
```
npm install
npm run dev
npm run build
```

The previous Godot attempt is preserved on the `muse-original` branch.

## Round 2: sigils, world codex, pause menu

- **Sigils** (`src/art/sigils.ts`): all six house sigils are drawn in code as polished 48x58 pixel-art heater shields (Baylor's rearing bear, the Chosen's eight-pointed star, Embera's flame over a cracked orb, Mithius's weeping-eye crescent, Sisaliss's serpent and sword, Walton's bow-and-arrow wheel), modelled on the saved banner art. Jacob's banner images in `public/banners/` are still used as-is (the script says not to redraw them). Where they show: a six-sigil rail plus a large sigil in character creation, the Chapter 2 emergence screen, the end screen, the journal's Character page, and the codex.
- **World Codex** (`src/scenes/Codex.ts`, content in `src/core/lore.ts`, unlock logic in `src/core/codex.ts`): Houses, Lands, Bestiary, Weapons, Stats, Constellations, Seasons, People. Reachable from the title screen, the pause menu, the journal (World Codex tab) and the end screen (B). Content comes **only** from the two design scripts; anything they leave open is shown as an explicit "TBD" block, and creatures with no definition are "Undiscovered Creature" placeholders. `CODEX_TBD` in `lore.ts` lists every open item.
- **Unlocks** are derived from the save (story started, character created, own house). **Show all** (key V / the toggle, or `?codex=all`) makes every entry readable for review; it is persisted in localStorage.
- **Pause menu** (`src/scenes/Pause.ts`): Esc / P / the ☰ button while walking. Resume, Journal, World Codex, Title screen. Disabled during cutscenes and dialogue.
- Debug aids: `node scripts/sigils.mjs [prefix] [out.png]` dumps generated textures (sigils, `ic_` icons, `land_` vignettes) to a contact sheet.

## Round 3: Baylor and Embera sigil redraws, House Embera rename

- **Sigil redraws** (`src/art/sigils_hd.ts`): the Baylor bear and the Embera flame were redrawn in pixel art to follow Jacob's banner art (`public/banners/`). Both are drawn at 2x resolution (96x116 textures over the same 48x58 design grid), so fine engraved detail reads clearly; every display call sizes them by `SIGIL_W`/`SIGIL_H`, so on-screen sizes are unchanged. The other four sigils are unchanged at 48x58.
- **House Ember renamed House Embera** (Jacob): every player-visible name now says "House Embera". Renamed ids: `HouseId` `'ember'` -> `'embera'`, the house-text and land keys in `src/core/lore.ts`, the weapons entry `w_ember` -> `w_embera`, the land vignette key in `src/art/icons.ts`, the sigil texture `sigil_ember` -> `sigil_embera`, and the banner file `public/banners/ember.webp` -> `embera.webp` (its printed title was edited to "HOUSE EMBERA"). Unrelated uses such as the motto "For an ember burns brightest in the dark." and the ember particle effect in `src/fx/hd2d.ts` were left alone.
- **Save migration**: `migrateHouseId()` in `src/core/houses.ts` maps the old save value `'ember'` to `'embera'` when a save is loaded (`src/core/save.ts`), so old saves keep their house. Test: `node scripts/r3.mjs`.
