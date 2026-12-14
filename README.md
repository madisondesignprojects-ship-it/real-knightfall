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

## Round 4: first homeland, battle, talking, merchants, standing, theft (build step 5)

Everything here that the scripts leave open is a labelled placeholder and is listed in the codex (and so in `CODEX_TBD`).

- **Flow**: Chapter 2 now leads into the opening field battle (`src/scenes/Battle.ts`, kind `field`), then Chapter 3 "The Road Home" (placeholder title) in the first homeland (`src/scenes/ch3/Homeland.ts`). Checkpoints `ch2_done` (battle) and `ch3_homeland`.
- **First homeland**: Jacob hasn't picked which house's land comes first, so it is one village + road + wilderness themed by the player's own house biome from the script (`src/art/homeland.ts`: desert, long grass, paradise city, frozen north, gothic stone, tropical island). Parallax layers, depth-of-field blur, lanterns and lit windows, snow or dust, colour grade. Codex: Lands → "The First Homeland" (placeholder).
- **Battle** (`src/systems/battle.ts`): turn-based party tactics. Speed order; Attack / house skill / Defend / Item; statuses Bleed, Stun, Guard, Rally, Weak; Luck crits. Foes are placeholder bandits with roles: Brute (Tank, shields a wounded ally) and Cutthroat (Striker, hunts the weakest, causes bleeding). Real XP: 120 for the opening battle, 45 per road fight. The test-XP button only appears with `?debug`.
- **The Girl**: joins after the opening battle as a permanent support companion (Mend, Rally, Throw a stone). She is never targeted, cannot die and is in no romance system. Name TBD.
- **Talking** with memory: elder, gate guard, villager, a trader of another house, the girl. Lines change with what you've done (honest or rude answers, cleared road, theft, helped trader).
- **Merchants & currency** (`src/systems/world.ts`): placeholder "coin", buy/sell/equip, inventory and equipment (weapons keep their level/stat/star gates). Bag & Standing overlay: `I`, or the pause menu.
- **House standing**: all six houses. Deeds: clear the bandit camp and tell the elder (+8 your house), help the trader (+6 their house); word travels (others shift by a quarter). The gate guard's greeting changes with your standing (definition of done for step 5).
- **Stealing & pickpocketing**: every attempt shows its % chance to be caught; Pickpocketing/Sneak lower it and grow with use. Caught: -6 standing, a 10-coin fine at the gate, the merchant refuses to trade until it's paid.
- Test: `node scripts/r4.mjs` (env `HOUSE=baylor` etc.) plays battle → homeland → merchant → camp fight → elder reward → guard reaction → bag.
- **Round 4 polish**: the Embera sigil's core is now a round, cracked molten orb with a glowing pool at its bottom, like the banner (`shots/live/r4_embera_orb_compare.png`). The hero in the book-fall is 1.6x bigger. Esc in a choice menu picks the Leave/Back option, never a theft option.
- **Audio (CC0)**: background music "Medieval Theme" by Umplix (OpenGameArt, CC0) plays in the homeland; sword swings, hits, coins and drawing a weapon use the "RPG Sound Pack" by artisticdude (OpenGameArt, CC0), falling back to the synthesized kit until loaded. Pause menu → "Music: On/Off (M)". Licences: `audio-licenses/LICENSES.md`.
- **Horses (step 6, started)**: a horse tied by the last cottage; buy (40 coin, placeholder), ride (speed 62 → 104), coats Bay/Black/Grey, follows when on foot. Mounted battle, jousting not built. Test: `node scripts/r4h.mjs`.

## Round 5 (build placeholders marked in the codex / CODEX_TBD)
- **Day, night & seasons** (`src/systems/time.ts`): an in-world clock (HUD line under the coin). Dawn/dusk/night colour wash, lanterns, windows and campfires brighten at night, spring rain, autumn leaves, winter snow and frost (frozen north always snows). Battles take the time and season tint. Day = 8 real minutes, season = 2 days (placeholders).
- **Angled street view**: the Chapter 1 street is now an oblique 3/4 view: slanted paving and front walk, lit curb top, parallelogram lane dashes, the house shows its side wall and roof plane, town buildings show side faces, and the player scales slightly with depth (`RoomScene.depthScale`).
- **Prison & escape** (`src/scenes/ch3/Prison.ts`, mode `cell`): refusing a fine, or getting caught while distrusted / a third time, means the cells. Serve the sentence, pay double, bribe the jailer, or pick the lock with a nail from the wall (easier at night). Escaping doubles the fine and the guard remembers.
- **Captivity** (mode `captive`): losing on the road can mean being taken to a bandit work camp in chains. Work, saw the chain with a flint (easier at night), buy freedom, or wait. The Girl is never captured or harmed. Winning on the road lets you bind a captive bandit: hand over for justice or sell to a labour camp. "Enslave civilians" is not built (needs Jacob's rules).
- **Fighting on horseback**: ride into a road battle and fight mounted (+2 atk, +2 spd, Charge).
- **Jousting & tourneys** (`src/scenes/Joust.ts`): in summer a herald on the road runs a three-pass joust with a timing strike.
- Fix: the horse sprite sheet now has real frames; the villager's interaction point no longer drags the guard's.
- Tests: `scripts/r5.mjs`, `scripts/r5j.mjs`.

## Round 6 (Jacob, t399u / t401u): make it pretty
- Crisp rendering: drawn at 2x where the screen allows (`src/core/display.ts`), text at matching resolution; fullscreen (F, ⛶ button, Settings).
- Settings on the title screen and in the pause menu (master / music / sound-effect volume, fullscreen), saved in localStorage. The codex left the title screen (still in the pause menu).
- Names for everything (`src/core/names.ts`, codex fixes in `src/core/settled.ts`). Held for Jacob: the Chain Trade (enslaving civilians) and the Ordeal of Steel (trial by combat).
- Standing 0-100, everyone starts at 50 (old saves migrated); Baylor and Sisaliss are sworn rivals; daily favours and trade-off choices; stacked house-coloured notices (`src/systems/notify.ts`).
- Combat animation: wind-up lunges, slash arcs, flashes, knockback, crit flash, sparks, skill bursts, bleed and stun particles, toppling deaths with dust, mounted charge afterimages.
- Music: per-area CC0 playlists with silence between tracks (see audio-licenses/LICENSES.md); the bass after character creation is untouched (music fades out for it).
- Foot shadows fixed (the texture was being overwritten by the shadow-figure character); trees joined trunk-to-canopy; brighter prison; fireflies, wildflowers, richer dialogue panels.

## Round 7: a bigger Chapter 2 with better direction
- New walkable cavern `src/scenes/ch2/Hollow.ts` (1360x240, about four screens wide) between the hole and the title prompt. In the hole, looking up shows the light is too high; a crack opens in the east wall and leads into the Hollow Beneath the Page.
- Areas: the Hollow Beneath the Page, the Lost Room (paper echoes of Chapter 1: fridge with leftover pizza, backwards alarm clock, school bag, flickering TV, Mom's note), the Hall of Six Banners (one alcove per house sigil and motto), the ink river with a bridge of pages and Quill the Margin-Keeper (choices; remembers your answer), the Far Bank, and the Well of Light (look up to reach "How will they write your story?").
- Five torn pages to find (three are secrets), each a scrap of what's coming. Find all five and Quill gives you a ribbon.
- Direction: HUD objective line stays readable, a gold chevron over the next goal, an arrow beside the player when the goal is far or off screen, lantern-lit path, signposts, area title cards, and the Well's light visible from far off.
- Checkpoint `ch2_hollow`. Art in `src/art/hollow.ts`, guide in `src/systems/guide.ts`, title prompt in `src/scenes/ch2/prompt.ts`.
- **The Chain Trade** (`src/systems/crime.ts`): locked behind the Shackle Star in the journal's constellation. Knock out a villager (Sneak sets the odds), sell them at the hidden Chain Camp in the far wilds for 45 marks. Costs: −18 standing with that house (−6 more on sale), the Ordeal or the cells if caught (serious crime), and Elowen's trust (0-100, starts at 60; reactions and dialogue change; below 20 she won't fight beside you). Anyone can raid the camp once a day to free captives for standing and trust.
- **The Ordeal of Steel**: when accused, demand trial by combat instead of the cells. Petty crimes face the accuser's guard (Lv 2), serious crimes the house champion (Lv 6). Fight yourself, hire a champion (price = level × 12), or inspire one with a speech (chance shown: 30% + Speech + standing). Win: cleared. Lose: death, game over.

## Round 8: the Night Sky
- One sky of six constellations (`src/systems/sky.ts`, drawn in the journal's Night Sky tab): the Sword (light/one-handed), the Bear (heavy/two-handed), the Cauldron (alchemy), the Tongue (speech), the Shadow (sneak and theft) and the Hawk (archery). 41 perks, 6 bridge stars between neighbours, and 3 stars of deeds (dark and virtue) kindled by your choices.
- Your house's constellation glows, its first star is lit free and its stars cost one point less. Skills grow by use; every 5 skill levels and every character level give a perk point. Old saves migrate (the Heavy Star becomes Two-Handed Grip, the Shackle Star moves to the Shadow, plain stat stars refund their point).
- Bows fire arrows (Bundle of Arrows at the merchant), Volley command, herb patches in the village, on the road and in the wilds, brewing at the herbalist's still or a campfire (Healing Draught, Ox Draught, Poison Vial, Fire Flask).
- Round 7 fixes: a villager taken in the Chain Trade is gone from the lane for the day; Hollow lantern posts are visible.

## Round 9: Chapter 4 and the world map

- **Chapter 4 (`src/scenes/ch4/Capital.ts`)**: once your road is safe, the road post at the west end of your village opens the map. Ride to your house's capital (Durrah, Sesh'varin, Aurelion, Emberhold, Nocthaven or Lumen): city gate and captain, market stall, street singer, a beggar child, a town crier, a wishing fountain, a pickpocket to catch or let go, and the keep with its throne. The audience reacts to standing, kind/dark deeds, chains vs justice, and Elowen's trust, and ends in a choice: swear fealty and carry a sealed letter to a rival capital, ask leave to take Elowen home first, or refuse.
- **World map (`src/scenes/ch4/WorldMap.ts`, `src/systems/travel.ts`)**: an illustrated parchment map of all six lands and capitals with roads. Travel costs game hours (a horse halves them) and may bring a road event (pilgrim, Baylor/Sisaliss caravan quarrel, Red Hand ambush battle, campfire herbs). The Greyfall stays fog.
- **Other lands**: the homeland scene now runs in "visitor mode" for any house: its biome, its music (`land_*`), its village, merchant, and a guard who greets you by standing (and the Baylor/Sisaliss rivalry). Other rulers receive you only at standing 70+; envoy letters are delivered to the gate captain.
- Codex: The Six Capitals, The World Map.

## Round 10: fixes, fullscreen, stamina, a new font

- Fixes from Jacob's list: book title and prompt fit (I); Mom's note disappears once pocketed (II); typing a name works in fullscreen (III); battle menus fit the panel in one or two columns (IV, XV); battle messages stay longer and Enter/click moves on (V); the target arrow sits over the chosen foe (VI); three-line dialogue fits (IX); no "Sergeant" titles, and Oswin's toll line no longer names an absent guard (XI); readable digits with the new font (XII); the redcap patch is out from under the tree (XIII); Elowen talks to you with real choices and is smaller and blonde (XVI); flat-fronted female figures (XVII); the coin and clock sit below the top-right buttons (XVIII); Elowen walks smoothly with a walk cycle (XIX); the world map always shows its selection ring (XX); Durrah's banners hang from towers, gate and keep (XXI).
- Fullscreen: F no longer toggles it; in Edge/Chrome, Esc goes to the game's pause menu while fullscreen (keyboard lock). Safari can't block Esc.
- Map posts with "E: Map" at both ends of every land and capital, and they win over Elowen when you stand at them. A choice menu can no longer stay on screen or stack.
- Stamina (VIII): house skills cost 4, the Charge 3; +1 each turn, +3 on Defend. Gold bar under your HP.
- Foreign lands: Oswin and the Baylor/Sisaliss well quarrel stay in your homeland. Every other land has its own local event, well, elder and villager lines, and standing goes to the house that owns the land.
- Rescue scene (VII): closer camera, gentle music, choices that build Elowen's trust. Combat (XIV): punch-in zoom on hits, slow-motion crits, coloured bursts, healing sparkles.
- The bandit camp (X) sits past a barricade that opens once the village has told you about the bandits.
- Buildings have types and hanging picture signs (blacksmith, alchemist, inn, store, temple, guard house, stable, home).
- Font: **Marcellus** by Astigmatic (SIL Open Font License 1.1), self-hosted in `public/fonts`.

## Round 11: effects, faces and lands of their own

- Fixes: typing a name works in true fullscreen (the game div is the fullscreen element); Esc opens pause while fullscreen; the target arrow is checked on both foes. Menus audited at 1920x1080, 2560x1440 and 1180x820: journal tabs clear the close button, stat values clear the sigil, long shop lists stay below the coin/clock, long objectives wrap.
- Battle effects (`src/fx/battlefx.ts`), drawn in the house colours with small synthesized sounds and no camera zoom: Baylor shockwave rings and dust, Sisaliss crossing green cuts, Walton gold aim line and arrow, Embera fire trail and ember burst, Mithius violet runes and smoke, Chosen light pillar and stars. Fire flasks and poison vials arc through the air before bursting; drinks swirl around the drinker; bow shots leave a glowing trail and splinters.
- Dialogue portraits (`src/art/portraits.ts`), drawn in code: Elowen, Diane, Oswin, Old Grieve, the herald, every house's elder, merchant, guard, villager and ruler, the new local people, and your own hero from the creation choices. They blink, move their mouths while the text types, and look happy or worried depending on the line.
- Foreign lands (`src/scenes/ch3/lands.ts`): each of the five lands that isn't your homeland has its own village layout, landmarks (Baylor's oasis, bear totem and dice awning; Sisaliss's serpent stone, dye vats and silk lines; Walton's quay, cog and lighthouse; Embera's frozen pond, ember shrine and axe-log; Mithius's standing stones, crypt door and crow perch; the Chosen's star-pillar, nets and outrigger), two named locals with their own lines, two or three once-only events whose follow-up depends on what you chose, and its own shop greeting, stock and prices. Each foreign capital has its own performer and one event. Standing goes to the house that owns the land. Your homeland is unchanged.
