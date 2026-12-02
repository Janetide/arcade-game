# REVISION.md — VOIDSPIRAL revision pass

## Playtest (headless Chromium, real game code, `?autoplay=1` bot + scripted checks)

9 checks, all PASS (script: `/tmp/playtest.mjs`, run 2026-12-02 ~04:20 CST):

| Check | Result |
| --- | --- |
| Autoplay: game is playing | playing, wave 2 after ~25 s |
| Autoplay: score increases | 110 → 6,507 in 22 s |
| Autoplay: kills happen | 21 kills, 0 deaths (bot held all 3 lives) |
| No page exceptions during soak | none |
| No external requests (all local) | only local css/js files |
| Breach x3 → lives 0, game over | gameover, lives 0 |
| R restarts instantly, fresh run | playing, score 0, lives 3, wave 1 |
| Title → Enter starts the game | title → playing |
| No page exceptions overall | none |

Wave 1 → wave 2 transition during the soak also exercised the wave-clear
path (wave-clear banner + bonus, then `beginWave(2)`).

## Issues found and fixed

1. **Cover / wave screenshots too sparse.** First renders: the scripted bot
   killed most placed enemies over 150–210 fixed steps and drifted onto the
   Core glow; the two nebula blobs dominated the frame.
   Fix: fewer fixed steps (cover 75, wave 90), more placed enemies
   (cover 10, wave 12), player position held fixed while aiming/firing,
   nebulae shrunk (r 150/170 → 110/120) and faded (alpha 0.10 → 0.06).
   Re-rendered cover/wave verified visually: dense field, all three enemy
   types, bullet trails, combo meter, Core and HUD all readable.
2. **Bullets hard to see at a glance.** Fix: bullet radius 4 → 5 plus a short
   motion trail drawn along the velocity vector.
3. **Favicon 404 in console.** The page requested `/favicon.ico`. Fix: inline
   `<link rel="icon" href="data:,">` in `index.html` (no network, no file).
4. **Dead code in `main.js`.** Removed an unused `realUpdate` variable and an
   unused distance variable from the aim helper while fixing (1).

## Determinism

- `node main.ts` run twice after the final edit: `dossier.json` sha256
  `b8f9ec3416ef58c025befe3a87574c3a82b5741692ea865b30efcbfc0a397c2e` both times.
- Dossier 302,050 bytes (cap 1.5 MiB). Screenshots 41,341 / 62,049 / 40,982 /
  48,772 bytes (cap 256 KiB each), all 1280×720 JPEG.
- Screenshot re-render after the favicon edit is visually identical to the
  shipped cover (same score 013211, same layout; only particle scatter differs).

## Not changed

- No balance change was needed: the bot survived wave 1 with all lives and
  reached wave 2, while a player who never fires loses a life per breach —
  the difficulty curve reads as intended for a first session.
