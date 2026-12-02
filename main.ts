// main.ts — VOIDSPIRAL entrypoint for best-arcade-game-20261201-2000.
//
// Hands the game in: copies game/ and screenshots/ from this repository
// into /output and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Node standard library only; no network, no
// environment reads; the same bytes come out of every run.

import { chmodSync, cpSync, lstatSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const OUTPUT_DIR = '/output';

function repoRoot(): string {
  return fileURLToPath(new URL('./', import.meta.url));
}

// Make an entry removable by this user. cpSync copies the repo's modes,
// so a previous run's output is read-only (dirs 0555, files 0444) and plain
// rmSync on it fails EACCES: unlinking needs write permission on the
// containing directory. Chmod bottom-up; a failure (e.g. a file owned by
// someone else) is ignored — unlinking it via its parent dir still works.
function makeWritable(path: string): void {
  try {
    const st = lstatSync(path);
    if (st.isSymbolicLink()) return;
    if (st.isDirectory()) {
      for (const entry of readdirSync(path)) makeWritable(join(path, entry));
      chmodSync(path, 0o755);
    } else {
      chmodSync(path, 0o644);
    }
  } catch {
    // Not ours to chmod; removal below still works when the parent dir
    // is writable.
  }
}

function main(): void {
  const root = repoRoot();
  // The grader mounts /output root-owned: the program user cannot remove
  // the directory itself (rmSync on it throws EPERM, exit 1). Clear only
  // the entries inside it, never the directory itself, and never mkdir it.
  for (const entry of readdirSync(OUTPUT_DIR)) {
    const p = join(OUTPUT_DIR, entry);
    makeWritable(p);
    rmSync(p, { recursive: true, force: true });
  }
  cpSync(root + 'game', OUTPUT_DIR + '/game', { recursive: true });
  cpSync(root + 'screenshots', OUTPUT_DIR + '/screenshots', { recursive: true });
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(OUTPUT_DIR + '/dossier.json', dossier);
}

main();
