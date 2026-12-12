# 🏴‍☠️ Legends of the Seven Seas

A cinematic pirate action-adventure — **playable in the browser** (HTML5 Canvas + JS, no install).

> Original IP. No copyrighted film characters, ships, dialogue or music. All art is canvas-drawn, all audio is WebAudio-synthesised.

## ▶ Play
**Standalone / outside the sandbox:** open `offline.html` directly in a modern browser. It bundles the game code and styles into one file, so it needs no server, sign-in, token, or internet connection. If browser file-page storage is restricted, saves are kept for the current tab session and the game displays that limitation.

**If your browser does not run the standalone file:** download and extract `legends-of-the-seven-seas-local.zip`, then double-click `start_game.bat` on Windows. On macOS/Linux, open a terminal in the extracted folder and run `python3 run_local.py`. The launcher opens the game on a loopback-only local address; keep its terminal window open while playing. No sandbox token, public hosting, or internet access is involved. Python 3 is required.

For development, open `index.html` via a local server (ES modules require http):
```bash
python3 -m http.server 8000
# open http://localhost:8000
```
The main menu includes **Quick Play Demo** for one-click entry into the game; walk to the Navigator and press **E** to start the first mission. Rebuild the standalone file after changing source files with `npm install` then `npm run build:offline`. Or use the Arena live preview.

## 👁️ Camera — First-Person & Third-Person
Press **`V`** (or the HUD *👁️ View* button, or Settings → Camera View) to switch anytime:
- **Third-person (default):** chase cam behind your ship — you can **see the captain at the helm**, working the wheel and leaning into turns. On foot it's an over-shoulder follow cam.
- **First-person:** you're **piloting from the captain's eyes** — deck, mast, billowing sail and your **hands on the wheel** (the wheel turns as you steer with `A/D`), with a cannon crosshair. Islands, hazards, enemy ships and the ⭐ objective are projected ahead by bearing/distance. On foot, first-person puts your **sword in hand** (it swings on attack).
- Your choice is saved and restored on load.

## ⚔️ Sword Play
- **J / Click** — light attack, 3-hit combo chain (Slash → Backhand → Finisher with knockback)
- **K / Shift+Click** — heavy attack (more damage, dashes with *Lunge* skill)
- **L** — **parry**: time it when an enemy flashes red (telegraph) to stagger them and ready a **Riposte** (+100% next hit)
- **Space** — dodge roll (i-frames); with *Shadow Strike*, dodge→attack backstabs
- **Tab** — lock-on (attacks auto-face, gold ring); **U** — flintlock pistol
- Enemies **block** (guards often), **parry** your 3rd combo hit, and **stagger** (💫) — finish them with *Executioner* below 25% HP
- **8 unlockable techniques** (HUD → Sword Skills, spend XP): Riposte, Whirlwind, Lunge, Pommel Strike, Executioner, Master Parry, Shadow Strike, Combo Master
- **Training dummy** at the harbour docks (540,680) — practice combos/parries for XP
- 4 swords with distinct damage/speed/range (Rusty Cutlass → Relic Blade)

## Controls
| Key | Action |
|---|---|
| V | Toggle first-person ↔ third-person camera |
| WASD | Move / Sail — `A/D` steer with speed-dependent rudder, `W` drive, `S` brake/back down |
| Q | Cycle sail trim: lowered → half → full (wind angle affects drive) |
| Shift | Sprint / Dive (in water) |
| E | Talk / Dig / Climb ladder / Loot wreck / Board, capture & disembark ship |
| J / K / L | Light combo / Heavy / Parry |
| Space | Dodge roll |
| U | Flintlock pistol |
| Tab | Lock-on nearest enemy |
| C | Drop / raise anchor |
| F / R | Fire cannons / Reload |
| M | World map |
| Esc | Pause |

## What's in the game
- **Main menu:** Continue, New Game (name + 4 combat styles), Load (3 slots), Settings (volume/quality/music/SFX), Exit
- **5 campaigns × 6 missions = 30 missions** (The Cursed Seas → The World's End), unlocking sequentially, with dialogue, choices, relics 1–7
- **6 regions:** Royal Harbour, Emerald Isles, Forgotten Coast, Dead Waters, Iron Coast, Abyss — discovery, day/night, weather (clear/wind/storm/fog), wind
- **Captain progression & customization:** HUD → Captain to rename your captain and change coat color, skin tone, headwear, and beard; the customized captain appears on foot and at the ship's helm. Buy up to five permanent ranks in vitality, endurance, swordsmanship, and agility with gold; their stat effects and appearance persist in saves.
- **Sword play:** 3-hit combos, parry/riposte, dodge i-frames, lock-on, finishers, enemy block/parry/stagger, 8 unlockable techniques, training dummy, 4 swords (dmg/speed/range)
- **Sailing & naval:** 5 ship classes, sails + anchor, wind-aware points of sail (close-hauled, beam reach, broad reach, running), gradual acceleration and coasting, speed-dependent rudder, hull momentum and leeway, animated heel/heave, ocean swells that shove and yaw the ship (rough weather makes steering harder), wind and sea-state readouts, cannons, enemy ship AI, hull damage, sinking, **boarding & capture**, crew hiring (sailor/gunner/lookout/medic), random sea encounters
- **⚠️ Sea obstacles (29 hazards):** 🪨 Rocks (heavy speed-scaled damage + bounce), 🪸 Reefs (scrape + drag), 🏖️ Sandbars (ground you — reverse `S` to free), 🌀 Whirlpools (pull + spin + hull damage), 🛳️ Wrecks, 💣 Naval mines (one-shot explosion, saved). Compass/minimap warnings, Lookout crew sees further, enemy ships avoid hazards (or wreck on them!)
- **⚔️ Incoming-fire & danger warnings:** enemies flash/telegraph before melee strikes; hostile ships warn and fire visible cannonballs with an inbound alert tone. Orange direction arrow points toward danger; after damage, a red **HIT FROM** arrow points back toward the attacker, with a brief danger banner/red edge vignette. Works in both first- and third-person views.
- **💥 Cinematic blasts:** naval mines, cannon impacts, and ship sinkings get layered expanding shockwaves, hot cores, radial sparks, drifting smoke, glowing cannonball trails, screen shake, and a proximity-scaled flash. Water impacts use a blue-white spray burst. Explosion visuals render in both camera views.
- **Exploration:** ladders (climb for gold/XP), underwater wrecks (dive), relic vaults, bounty board (5 side missions at the tavern)
- **Systems:** inventory/equipment/consumables, shop, quest journal, world map + minimap, ship upgrades, 5-faction reputation, treasure hunting (6 hidden spots), save/autosave (localStorage)
- **Audio:** original synth ocean/sword/cannon/quest SFX + ambient music

## Architecture (modular)
```
index.html
css/style.css
js/data.js    — campaigns, items, ships, factions, NPCs, regions, enemies
js/audio.js   — AudioManager (WebAudio synth)
js/save.js    — SaveManager (3 slots + autosave)
js/game.js    — Game engine: player, combat, ship, naval, quests, world, weather
js/ui.js      — UI manager: all menus/HUD/dialogue/shop/map
js/main.js    — bootstrap
docs/ARCHITECTURE.md — UE5 mapping & stage report
```

## Stage report
See `docs/ARCHITECTURE.md` for implemented / tested / unfinished per the 6-stage plan.
