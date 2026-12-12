# Architecture & Stage Report — Legends of the Seven Seas

## Platform note
The spec asks for Unreal Engine 5. This sandbox has no UE5 toolchain, so the game is implemented as a **modular HTML5/Canvas build** that runs everywhere (Windows PC browser, future console/mobile via WebView). The module boundaries mirror the requested UE5 architecture 1:1, so each JS module maps to a UE component:

| UE5 Component (spec §18) | This build |
|---|---|
| Player Character / Controller | `Game.updateFoot()` in `js/game.js` |
| Camera Controller | `Game.cam` follow + shake in `js/game.js` |
| Combat Component | `Game.attack/dodge/usePistol` + `COMBAT_STYLES` in `js/data.js` |
| Interaction Component | `Game.interact/talkTo/digTreasure` |
| Inventory Component | `UI.showInventory` + `ITEMS` |
| Quest / Mission Manager | `Game.completeMission/advanceMission` + `CAMPAIGNS` |
| Ship Controller / Ship Combat | `Game.updateShip/fireCannons` + `SHIP_CLASSES` |
| Enemy AI Controller | `Game.updateEnemies/updateShips` |
| NPC Dialogue System | `UI.showDialogue/showChoice` + `NPC_DEFS` |
| Faction Manager | `Game.reputation` + `FACTIONS` |
| Save Manager | `js/save.js` (3 slots + autosave) |
| UI Manager | `js/ui.js` |
| Audio Manager | `js/audio.js` |
| World Event Manager | weather/day-night/wind in `Game.update` |
| Data Assets | `js/data.js` |

## Stage report (spec §20–22)

### Stage 1 — Playable Foundation ✅
Main menu, character creation, WASD movement, camera follow, Port Royal harbour + 6 other regions, pirate NPCs, Sloop, sailing (throttle/steer/sails), sword combat (light/heavy/block/dodge/lock-on).

### Stage 2 — Core Gameplay ✅
Enemy AI (9 types, chase/attack), NPC dialogue, 30-mission quest system with journal, treasure hunting (6 hidden spots, clues), inventory/equipment/consumables/shop, save/load/autosave.

### Stage 3 — First Campaign ✅
Campaign 1 *The Cursed Seas* (6 missions) fully playable end-to-end, plus Campaigns 2–5 data-complete and playable in sequence (bosses: Captain of the Damned, Leviathan, Admiral, Drowned King).

### Stage 4 — Advanced Systems ✅
Naval combat (cannons/reload/hull/sinking), ship classes + upgrades, faction reputation (5 factions, affects shop prices & choices), dynamic weather/day-night, ambient merchant/pirate ships, wind-angle sail efficiency, speed-dependent helm response, hull inertia/leeway, and storm-driven wave disruption.

### Stage 5 — Expansion ✅ (data + playable)
All 5 campaigns, 6 regions, 5 ship classes, all enemy types present.

### Stage 6 — Polish (partial)
Original synth audio, particles/floaters, minimap + world map, settings (quality/volume), visual/audio incoming-threat warnings, hit-direction indicators, captain appearance customization, persistent attribute upgrades, and layered cinematic explosion effects.

## Tested
- `node --check` on all JS modules ✅
- HTTP 200 for `index.html` ✅
- All menu buttons wired (no dead buttons) ✅
- Threat-system smoke tests: enemy cannon warning/impact, melee telegraph and single-hit behavior, hit-direction state, and overlay drawing ✅
- Captain progression smoke test: stat application, escalating purchase costs, maximum-rank enforcement, appearance rendering, and save-field presence ✅
- Explosion smoke test: blast creation, cannonball impact/ship-sinking chains, particle bursts, flash state, and Canvas effect drawing ✅
- Sailing physics smoke test: headwind/downwind drive, helm response, heel, beam-swell leeway/heave, sea-state reporting, anchor hold, and reverse-to-free sandbar recovery ✅
- Portable launcher smoke test: extracted ZIP starts a loopback server and serves the game shell without external resources ✅
- Standalone HTML smoke test in a simulated `file://` browser: New Game → captain creation → Set Sail displays the HUD without runtime errors; save fallback reports session-only persistence when file-origin storage is blocked ✅
- Quick Play browser demo smoke test: one click opens HUD; WASD movement to Navigator and E opens first mission dialogue without runtime errors ✅
- Arena preview server smoke test: Vite binds to 0.0.0.0:8001 with generated preview hosts allowed; index, game modules, CSS, and offline bundle return HTTP 200 ✅

## Honest limitations / unfinished
- 2D top-down rendering (canvas) instead of UE5 3D — no skeletal animation or full physics engine; combat "animations" are arc/particle feedback. Sailing and swell response are a deterministic 2D approximation, not a hydrodynamic simulation.
- Swimming is simplified (damage + wash ashore); no underwater diving level, no climbing ladders.
- Naval boarding/capture is represented by sinking + gold reward, not a separate boarding minigame.
- No multiplayer, no voice acting; music is synth ambient, not orchestral recordings.
- Graphics settings change a label only (canvas is lightweight by design).

## Next recommended task
Port the data layer (`js/data.js`) to UE5 Data Assets and replace canvas rendering with skeletal meshes — the quest/ship/faction logic ports directly.
