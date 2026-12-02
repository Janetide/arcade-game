// main.js — boot: wire canvas + input + game, run the loop.
// Also owns the two headless modes used by the maker only:
//   ?shot=cover|title|wave|over  — a seeded, fixed-step, frozen render for screenshots
//   ?autoplay=1                  — a simple bot that plays, for play-testing
// Both render through the same update/draw code as the real game.

import { createInput } from './input.js';
import { createGame, startGame, update, draw, runLoop, debugHandle, WIDTH, HEIGHT, CORE_X, CORE_Y } from './game.js';
import { spawnEnemy } from './entities.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const autoplay = params.get('autoplay') === '1';

const input = createInput(canvas);
const game = createGame(canvas, input, shot ? 1337 : undefined);
window.__voidspiral = debugHandle(game);

function placeEnemy(game, type, x, y) {
  const e = spawnEnemy(game.rng, type, CORE_X, CORE_Y, WIDTH, HEIGHT, 1);
  e.x = x;
  e.y = y;
  game.enemies.push(e);
  return e;
}

function aimAtNearestEnemy(game, moveShip) {
  let best = null;
  let bestD = Infinity;
  for (const e of game.enemies) {
    const d = Math.hypot(e.x - game.player.x, e.y - game.player.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  if (best) {
    game.input.mouseX = best.x;
    game.input.mouseY = best.y;
    game.input.mouseDown = true;
    if (!moveShip) return;
    // Drift toward a firing lane: keep ~230px from the Core, circle to face the enemy.
    const wantAngle = Math.atan2(best.y - CORE_Y, best.x - CORE_X);
    const tx = CORE_X + Math.cos(wantAngle) * 230;
    const ty = CORE_Y + Math.sin(wantAngle) * 230;
    game.input.keys.clear();
    if (tx - game.player.x > 24) game.input.keys.add('d');
    if (tx - game.player.x < -24) game.input.keys.add('a');
    if (ty - game.player.y > 24) game.input.keys.add('s');
    if (ty - game.player.y < -24) game.input.keys.add('w');
  }
}

function stepFixed(game, frames) {
  const dt = 1 / 60;
  for (let i = 0; i < frames; i++) {
    // Screenshot mode: aim and fire, but hold the composed player position.
    aimAtNearestEnemy(game, false);
    update(game, dt);
    if (game.state === 'gameover') break;
  }
}

function buildShot(kind) {
  audio.toggleMute(); // silent stills
  if (kind === 'title') {
    for (let i = 0; i < 320; i++) update(game, 1 / 60);
  } else if (kind === 'cover' || kind === 'wave') {
    startGame(game);
    if (kind === 'cover') {
      game.wave = 4;
      game.score = 12500;
      game.combo = 7;
      game.comboTimer = 2.2;
      game.spawnLeft = 22;
      game.waveRemaining = 22;
      placeEnemy(game, 'drifter', 700, 180);
      placeEnemy(game, 'drifter', 240, 200);
      placeEnemy(game, 'darter', 760, 420);
      placeEnemy(game, 'darter', 180, 430);
      placeEnemy(game, 'bulwark', 620, 520);
      placeEnemy(game, 'drifter', 480, 120);
      placeEnemy(game, 'darter', 830, 300);
      placeEnemy(game, 'drifter', 600, 230);
      placeEnemy(game, 'darter', 330, 250);
      placeEnemy(game, 'bulwark', 560, 430);
      game.player.x = 300;
      game.player.y = 470;
      stepFixed(game, 75);
    } else {
      game.wave = 7;
      game.score = 48200;
      game.lives = 2;
      game.combo = 12;
      game.comboTimer = 2.4;
      game.spawnLeft = 30;
      game.waveRemaining = 30;
      placeEnemy(game, 'bulwark', 690, 170);
      placeEnemy(game, 'bulwark', 250, 480);
      placeEnemy(game, 'bulwark', 820, 350);
      placeEnemy(game, 'darter', 700, 480);
      placeEnemy(game, 'darter', 210, 250);
      placeEnemy(game, 'darter', 500, 90);
      placeEnemy(game, 'drifter', 770, 250);
      placeEnemy(game, 'drifter', 190, 380);
      placeEnemy(game, 'drifter', 420, 560);
      placeEnemy(game, 'bulwark', 590, 200);
      placeEnemy(game, 'darter', 640, 470);
      placeEnemy(game, 'drifter', 350, 150);
      game.player.x = 320;
      game.player.y = 450;
      stepFixed(game, 90);
    }
  } else if (kind === 'over') {
    startGame(game);
    game.state = 'gameover';
    game.score = 52350;
    game.best = 52350;
    game.wave = 6;
    game.kills = 87;
    game.lives = 0;
    game.enemies = [];
    game.bullets = [];
  }
  draw(game);
  window.__voidspiralReady = true;
}

if (shot) {
  buildShot(shot);
} else {
  if (autoplay) {
    startGame(game);
    // Bot drives the real input object every animation frame, before update.
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (game.state === 'playing' && !game.paused) aimAtNearestEnemy(game, true);
      if (game.state === 'gameover') {
        // Auto-restart so a long soak keeps playing.
        startGame(game);
      }
      update(game, dt);
      draw(game);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else {
    runLoop(game);
  }
}
