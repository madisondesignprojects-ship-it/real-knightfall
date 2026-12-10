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
