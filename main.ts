// main.ts — VOIDSPIRAL entrypoint for best-arcade-game-20261201-2000.
//
// Hands the game in: copies game/ and screenshots/ from this repository
// into /output and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Node standard library only; no network, no
// environment reads; the same bytes come out of every run.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const OUTPUT_DIR = '/output';

function repoRoot(): string {
  return fileURLToPath(new URL('./', import.meta.url));
}

function main(): void {
  const root = repoRoot();
  rmSync(OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(OUTPUT_DIR, { recursive: true });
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
