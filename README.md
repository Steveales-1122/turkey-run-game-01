# Turkey Dash — Thanksgiving Escape
[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/steveales-1122/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/steveales-1122/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Dash — Thanksgiving Escape** is a complete turkey escape game in the browser: Thanksgiving is 3 days away and the farmer is coming for you. Run 1400 m from the farmyard, through the cornfield, to the forest edge — dodging ovens, swinging carving knives, fences, hay bales and scarecrows — while the farmer chases you from behind. Every stumble lets him gain; lose 3 lives or let him catch you and it's dinner time. Every name, character, place and sound is original — nothing from any commercial game.

## How to play
Open `game/index.html` from any static server (`node serve.ts`, then http://localhost:8080). Keyboard + mouse, no network needed — every file is local.

- **SPACE / ↑ / CLICK** — jump (press again mid-air for a second flap)
- **↓ / S** — slide (duck under the swinging carving knife)
- **SHIFT** — dash (burst of speed, 3 s cooldown)
- **P / Esc** — pause · **M** — mute · **R** — restart after an ending

## What makes it a game, not a demo
- **The farmer chase.** A live gap meter: every hit lets the farmer gain 72 px; clean running slowly opens the gap again. If he reaches you, you're caught — even with lives left.
- **Combos.** Corn picked up within 4 s of the last chains a combo (up to x12) that multiplies every pickup. Puddles break your combo and slow you down.
- **Power-ups.** Golden corn gives a shield that eats one hit; feathers refill your dash and magnetize corn for 5 s; rare pumpkin pie restores a life.
- **Three zones, rising difficulty.** Farmyard → Cornfield → Forest Edge: speed climbs from 380 to 740 px/s, gaps shrink, and new hazards (scarecrow, puddle) join the mix. Reach 1400 m and you escape.
- **Full game shell.** Title screen with story and controls, HUD (score, distance, lives, combo, zone, dash meter, shield), pause, caught/escaped end screens with stats and restart, best score saved locally, and synthesized WebAudio sounds (gobble, jump, pickup, crash, win/lose) — no audio files.

## Files
- `game/index.html` + `game/style.css` — page and layout
- `game/src/config.js` — all tuning numbers and zones
- `game/src/random.js` — seeded RNG for reproducible worlds
- `game/src/audio.js` — WebAudio synthesized sound effects
- `game/src/input.js` — keyboard, mouse and touch input
- `game/src/world.js` — spawning, farmer chase, particles, collisions
- `game/src/render.js` — all canvas art (turkey, farmer, farm, HUD, screens)
- `game/src/main.js` — game loop, states, physics, scoring, combos
- `game/src/shots.js` — deterministic screenshot poses (`?shot=title|play|caught|escaped`)
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
