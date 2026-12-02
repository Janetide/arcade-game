# VOIDSPIRAL — defend the Core

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Janetide/arcade-game/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Janetide/arcade-game/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the [best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000) bounty on make.fun.

## The game

Enemies spiral in from the dark toward the Core at the centre of the arena.
Blast them before they reach it — every enemy that touches the Core costs
you one of your three lives. Kills closer to the Core pay more, and chained
kills build a combo multiplier up to x3. Waves get faster, denser and meaner.

- **Drifters** (pink) — slow, spiral in steadily.
- **Darters** (orange) — fast, zig-zag, hard to lead.
- **Bulwarks** (purple) — slow, armoured, take three hits.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move your ship |
| Mouse | Aim |
| Hold click / Space | Fire |
| P | Pause |
| M | Mute |
| R (on game over) | Instant restart |

## Play it

Open `game/index.html` in a desktop browser — static files only, no build
step, no network. Or serve the folder with any static server.

## Layout

- `game/` — the playable game (`index.html`, `css/`, `js/`)
  - `js/rng.js` — deterministic random numbers
  - `js/audio.js` — synthesised sound effects (WebAudio, no files)
  - `js/input.js` — keyboard + mouse state
  - `js/entities.js` — player, bullets, enemies, particles
  - `js/waves.js` — wave composition and pacing
  - `js/render.js` — all drawing, HUD and overlays
  - `js/game.js` — state machine, rules, scoring, collisions
  - `js/main.js` — boot, game loop, screenshot/autoplay modes
- `screenshots/` — real renders of the game (cover first)
- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
