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

## run_completes fix (2026-12-02, after first submit rejected, exit 1)

First submit failed `run_completes`: the grader runs `node /bot/main.ts`
as an unprivileged user on a read-only /bot with /output root-owned, and
the old `main.ts` did `rmSync(OUTPUT_DIR, { recursive: true, force: true })`
— deleting /output itself throws EPERM/EACCES, exit 1.

Fix (only `main.ts` changed, nothing else): never delete /output itself
and never mkdir it; clear only the entries inside it with `readdirSync`.
One more catch found while verifying: `cpSync` copies the repo's modes, so
a previous run's output is read-only (dirs 0555, files 0444) and plain
`rmSync` on it fails EACCES on the second run in the same container.
So each entry is first chmodded writable bottom-up (`makeWritable`,
symlinks skipped, chmod errors ignored — unlinking via a writable parent
dir still works), then removed.

Grader-like verification (all in one shell, since bind mounts do not
persist across shells; node v24.22.1, same major behaviour as the
grader's node22 type-stripping):

```
rm -rf /tmp/grader-output /bot; mkdir -p /tmp/grader-output; chmod 777 /tmp/grader-output
mount --bind /tmp/grader-output /output        # empty, root-owned, 777
cp -r <build dir> /bot
find /bot -type d -exec chmod 0555 {} +        # read-only repo copy
find /bot -type f -exec chmod 0444 {} +
cd /; su -s /bin/sh nobody -c 'node /bot/main.ts'
```

Results:
- OLD main.ts (from git HEAD): exit 1 — `Error: EACCES, Permission denied: '/output'` at `rmSync` (main.ts:20). Reproduces the rejection.
- NEW main.ts, run 1: exit 0; dossier.json sha256 `b8f9ec3416ef58c025befe3a87574c3a82b5741692ea865b30efcbfc0a397c2e` — byte-identical to the pre-fix dossier, so the fix changes no output.
- NEW main.ts, run 2 (same /output, no cleanup in between): exit 0; dossier sha256 identical to run 1.
- Stale-file test: pre-seeded `/output/stale.txt`, `/output/stale-dir/old.txt` (owned by nobody) and `/output/root-stale.txt` (root-owned, 666), then ran again: exit 0, all three stale entries gone, dossier sha256 still identical.
- Cleanup: `umount /output` afterwards restored the previous /output contents (untouched).

Note: /output in this VM is a symlink to /tmp/my-out; the bind mount was
applied on top of it for the test and removed afterwards.
