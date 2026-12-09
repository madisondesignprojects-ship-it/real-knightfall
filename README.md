# Knightfall

An HD-2D medieval role-playing game set in the year 1200. A low-born nobody
enters a divided kingdom with a sword, a horse, and a name to make.

> "A boy opens a book. The book opens a world."

**Repo:** [madisondesignprojects-ship-it/real-Knightfall](https://github.com/madisondesignprojects-ship-it/real-Knightfall)
**Play (GitHub Pages):** https://madisondesignprojects-ship-it.github.io/real-Knightfall/

## What this is

Knightfall is built in **Godot 4.3** (free, open source). The full design is in
`~/workspace/user/files/KNIGHTFALL_Complete_Design_Script.pdf` — that document
is authoritative. It uses a LOCKED vs TBD status key: **do not invent TBD
details.**

Current milestone — **Build Order Step 1: Chapter 1, complete and playable.**
The modern-day boy: alarm → kitchen/mom → breakfast gate → bus stop →
8:05 a.m. → 3:05 p.m. clock animation → home → open the book *Knightfall*.

## Zero-spend rule

Building Knightfall must not cost any money. Free tools, free assets, and
free services only — no paid software, asset packs, subscriptions, or
services. Hosting is GitHub Pages (and later itch.io), both free.

## How to run

Requires Godot 4.3 stable. A local binary lives at
`~/workspace/new-game/tools/Godot_v4.3-stable_linux.x86_64`.

```sh
# Run the game
godot --path .

# Headless import (first run / after adding assets)
godot --headless --path . --import
```

## Art — drawn in code

All Chapter 1 pixel art is original and drawn in code by
`tools/draw_assets.py` (Python + Pillow). The PNGs in `assets/sprites/` are
generated output: after cloning, run the script once to produce them, and
the GitHub workflow regenerates them automatically before every export
(the push pipeline carries text files only, so the PNGs are not stored in
the repo — the script is the source of truth for the art).

```sh
python3 tools/draw_assets.py
```

## How to export for the web

Export templates must be installed once, at
`~/.local/share/godot/export_templates/4.3.stable/` (download the
`Godot_v4.3-stable_export_templates.tpz` from the Godot 4.3 release page and
unzip it there).

```sh
godot --headless --path . --export-release Web ../dist-web/index.html
```

The Web preset uses **thread support off** (no COOP/COEP headers needed), so
the build runs on plain GitHub Pages. Every push to `main` also builds and
deploys automatically via `.github/workflows/pages.yml`.

## Build order

1. **Chapter 1, complete and playable** — alarm-to-book sequence (current step).
2. Chapter 2 — hole, prompt, character creation, six-house sigil, name,
   falling-book mini-movie.
3. Core stats, side stats, leveling, level-gated weapons.
4. First constellation perk tree.
5. On-ground battle, talking, merchants, currency, six-house standing.
6. Horses, then crime and consequences, then tourneys.

## Project layout

```
knightfall/
├── main.tscn / scripts/main.gd   # entry point, loads Chapter 1
├── project.godot                 # Godot 4.3, 1280x720, Compatibility renderer
├── export_presets.cfg            # Web preset -> ../dist-web/index.html
├── scenes/                       # scenes, scenes/chapter1/ for Chapter 1
├── scripts/
│   └── autoloads/game_state.gd  # GameState autoload: progress flags + autosave
└── assets/
    ├── sprites/  audio/  fonts/  # art + audio assets (worker B owns assets/)
```

## Movement (coordinator decision)

Top-down 2D walk with WASD/arrows + click-to-move. The design doc lists
movement implementation as TBD; this is the picked implementation for now.
