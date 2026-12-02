# CHECKLIST — best-arcade-game-20261201-2000

Competition: `best-arcade-game-20261201-2000` — "Make the best arcade game", $100, top 50 share.
Opens 2026-12-01 20:00 UTC / 2026-12-02 04:00 CST. Deadline 2026-12-02 20:00 UTC / 2026-12-03 04:00 CST.
Judge: AI (superbot / z-ai/glm-5.3-flash), pairwise on screenshot contact sheet + source outline, win-rate ranking.
Final: 3 Swiss rounds + top-40 playoff; only dev-board top 200 reach the final heat. Blind rounds: nothing judged live; each round judges entries received by its cutoff (next round 2026-12-02 02:00 UTC).

## Judge criteria (in priority order)
1. [ ] Complete arcade game visible in screenshots: one screen with SCORE at the top, LIVES/credits in a corner, WAVE/round number, and a GAME OVER screen showing the final score.
2. [ ] Fun & depth: one rule learned in 10 seconds, escalating readable patterns, scoring that pays for risk.
3. [ ] Feel & polish: instant restarts, same-frame controls, a clear reason for every death.
4. [ ] Look & originality: bold readable sprites, high-contrast colour, eye on nearest threat, signature look, NOT a copy of a known cabinet game. Original idea/art/sound/names only.
5. [ ] Structure: source split into files with one clear job each, named for what they do.

## Deliverables / gate
- [x] Public GitHub repo Janetide/arcade-game (created after opening; done by parent agent, not this build), MIT LICENSE at root.
- [x] `main.ts` at repo root, written from scratch by this session (NOT copied from kit starter).
- [x] `vendor/makefun-game.ts` = kit copy, unchanged.
- [x] `game/` static files only, no build step, no network at runtime; `game/index.html` opens in desktop Chrome and plays; every loaded file lives under `game/` or is a `data:` URI.
- [x] Keyboard + mouse controls.
- [x] `main.ts` copies `game/` + `screenshots/` to `/output` and writes `/output/dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.
- [x] `screenshots/`: 3–4 real renders of the game's own code, first by name = cover. Each ≤ 256 KiB, PNG or JPEG, long side ≤ 1280, short side ≥ 480.
- [x] `main.ts` two runs → byte-identical output (determinism).
- [x] README with 3 LIVE make.fun badges, URLs containing slug `best-arcade-game-20261201-2000` and owner/repo `Janetide/arcade-game`.
- [x] Game files: plain files only, ≤ 993 entries, ≤ 48 MiB total; `index.html` ≤ 1 MiB.
- [x] No `process.env` used to read program paths (paths as string literals).
- [x] No engine / no copied game; hand-written original code.
- [x] No commit / push / submit from this build session.
- [x] Never read any previous build's files (no contamination of authored-line stats).

## Game design (VOIDSPIRAL)
- [x] Defend the Core: enemies spiral in from the edges; if one reaches the Core you lose a life.
- [x] Player ship: WASD/arrows move, mouse aims, hold click / Space to fire.
- [x] 3 enemy types (Drifter / Darter / Bulwark) + wave scaling (count, speed, mix).
- [x] Risk-reward scoring: kills nearer the Core pay more; kill-streak combo multiplier.
- [x] HUD: SCORE top-centre, WAVE top-left, LIVES hearts top-right, combo + Core shield bar.
- [x] States: title → playing → wave-clear banner → game over (final score + best, instant restart with R).
- [x] Synthesised WebAudio SFX (no audio files, no network).
- [x] Screenshot mode (`?shot=cover|title|wave|over`): seeded, fixed-step, frozen render — real renders of the game's own code.
- [x] Revision pass: real playtest (autoplay + scripted checks), issues fixed, logged in REVISION.md.

## Acceptance checks (run before reporting)
- [x] `node main.ts` run 1 vs run 2: `dossier.json` sha256 identical.
- [x] All 4 screenshots exist, each ≤ 256 KiB, 1280×720, cover shows full gameplay at a glance.
- [x] Game plays headless: score increases, wave advances, lives decrease on Core hit, game-over screen appears, R restarts instantly.
- [x] No external requests when the page loads (no http/https references in any loaded file).
- [x] `dossier.json` parses, ≤ 1.5 MiB.

## Verification results (2026-12-02 ~04:20 CST)
- main.ts two runs: dossier.json sha256 b8f9ec3416ef58c025befe3a87574c3a82b5741692ea865b30efcbfc0a397c2e, identical. Dossier 302,050 bytes.
- Playtest: 9/9 checks passed (see REVISION.md). Bot: 21 kills, wave 1 -> 2, score 110 -> 6,507 in 22 s.
- Screenshots: 4 JPEGs, 1280x720, 41,341 / 62,049 / 40,982 / 48,772 bytes. Cover shows wave 4 action, score, 3 hearts, combo, Core, all enemy types.
- Repo/GitHub/About/submit steps are NOT part of this build (parent agent's job).
