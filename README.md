# 🏴‍☠️ Legends of the Seven Seas

A cinematic pirate action-adventure — **playable in the browser** (HTML5 Canvas + JS, no install).

> Original IP. No copyrighted film characters, ships, dialogue or music. All art is canvas-drawn, all audio is WebAudio-synthesised.

## ▶ Play
Open `index.html` via a local server (ES modules require http):
```bash
python3 -m http.server 8000
# open http://localhost:8000
```
Or use the Arena live preview.

## Controls
| Key | Action |
|---|---|
| WASD | Move / Sail (steer + throttle) |
| Shift | Sprint |
| E | Talk / Dig treasure / Board & disembark ship |
| J / K / L | Light / Heavy attack / Block |
| Space | Dodge roll |
| U | Flintlock pistol |
| Tab | Lock-on nearest enemy |
| Q | Raise/lower sails (0/50/100%) |
| F / R | Fire cannons / Reload |
| M | World map |
| Esc | Pause |

## What's in the game
- **Main menu:** Continue, New Game (name + 4 combat styles), Load (3 slots), Settings (volume/quality/music/SFX), Exit
- **5 campaigns × 6 missions = 30 missions** (The Cursed Seas → The World's End), unlocking sequentially, with dialogue, choices, relics 1–7
- **6 regions:** Royal Harbour, Emerald Isles, Forgotten Coast, Dead Waters, Iron Coast, Abyss — discovery, day/night, weather (clear/wind/storm/fog), wind
- **On-foot combat:** light/heavy/block/dodge/lock-on/combos, 9 enemy types incl. 4 bosses, XP/levels
- **Sailing & naval:** 5 ship classes, sails/anchor logic, wind, cannons, enemy ship AI, hull damage, sinking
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
