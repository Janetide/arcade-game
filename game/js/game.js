// game.js — the state machine and the loop: title, playing, wave-clear,
// game over. One job: own the rules (scoring, lives, waves, collisions).

import { createRng, range, pick } from './rng.js';
import {
  createPlayer, createBullet, spawnEnemy, stepPlayer, stepBullets,
  stepEnemies, burstParticles, stepParticles, createFloatText, stepFloatTexts,
} from './entities.js';
import {
  waveTotal, waveSpawnInterval, waveSpeedScale, pickEnemyType, waveClearBonus,
} from './waves.js';
import * as render from './render.js';
import * as audio from './audio.js';

export const WIDTH = 960;
export const HEIGHT = 640;
export const CORE_X = WIDTH / 2;
export const CORE_Y = HEIGHT / 2;
export const CORE_RADIUS = 26;
export const MAX_LIVES = 3;

export function createStars(rng) {
  const stars = [];
  const colors = ['#ffffff', '#cfe4ff', '#ffe9a8', '#9db4e8'];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng() * WIDTH,
      y: rng() * HEIGHT,
      size: 1 + rng() * 2,
      color: pick(rng, colors),
      twinkle: 0.5 + rng() * 2,
      phase: rng() * Math.PI * 2,
    });
  }
  return stars;
}

export function createGame(canvas, input, seed) {
  const rng = createRng(seed || (Math.random() * 0xffffffff) >>> 0);
  const game = {
    canvas, input, rng,
    ctx: canvas.getContext('2d'),
    state: 'title', // title | playing | waveclear | gameover
    time: 0,
    score: 0,
    best: 0,
    wave: 1,
    lives: MAX_LIVES,
    maxLives: MAX_LIVES,
    kills: 0,
    combo: 0,
    comboTimer: 0,
    player: createPlayer(),
    bullets: [],
    enemies: [],
    particles: [],
    floatTexts: [],
    stars: createStars(rng),
    spawnTimer: 0,
    spawnLeft: 0,
    waveRemaining: 0,
    waveTimer: 0,
    shieldFlash: 0,
    shake: 0,
    breachText: null,
    paused: false,
    demoEnemies: [],
  };
  game.player.aimX = input.mouseX;
  game.player.aimY = input.mouseY;
  return game;
}

export function startGame(game) {
  audio.ensureAudio();
  game.state = 'playing';
  game.score = 0;
  game.wave = 1;
  game.lives = MAX_LIVES;
  game.kills = 0;
  game.combo = 0;
  game.comboTimer = 0;
  game.player = createPlayer();
  game.bullets = [];
  game.enemies = [];
  game.particles = [];
  game.floatTexts = [];
  game.shieldFlash = 0;
  game.shake = 0;
  game.breachText = null;
  game.paused = false;
  beginWave(game, 1);
}

function beginWave(game, wave) {
  game.wave = wave;
  game.spawnLeft = waveTotal(wave);
  game.waveRemaining = waveTotal(wave);
  game.spawnTimer = 0.6;
  game.waveTimer = 0;
}

function killScore(game, enemy) {
  // Risk pays: the closer to the Core, the more the kill is worth.
  const dist = Math.hypot(enemy.x - CORE_X, enemy.y - CORE_Y);
  const closeness = Math.max(0, Math.min(1, 1 - dist / 480));
  const proximity = 1 + closeness * 2;
  const waveMult = 1 + (game.wave - 1) * 0.1;
  const comboMult = render.comboMultiplier(game.combo);
  return Math.round(enemy.score * proximity * waveMult * comboMult);
}

function addKill(game, enemy) {
  game.kills += 1;
  game.combo += 1;
  game.comboTimer = 2.5;
  if (game.combo > 0 && game.combo % 5 === 0) audio.playCombo();
  const points = killScore(game, enemy);
  game.score += points;
  game.floatTexts.push(createFloatText(enemy.x, enemy.y - 10, '+' + points, '#ffd640', 17));
  burstParticles(game.particles, enemy.x, enemy.y, enemy.color, 14, 180);
  audio.playExplosion();
}

function breachCore(game, enemy) {
  // The one way to lose a life: an enemy reaches the Core.
  game.lives -= 1;
  game.shieldFlash = 1;
  game.shake = 14;
  game.breachText = { text: 'BREACH! CORE HIT', life: 1.2 };
  burstParticles(game.particles, CORE_X, CORE_Y, '#ff4d6d', 26, 260);
  burstParticles(game.particles, enemy.x, enemy.y, enemy.color, 12, 180);
  audio.playBreach();
  game.combo = 0;
  game.comboTimer = 0;
  if (game.lives <= 0) {
    game.state = 'gameover';
    if (game.score > game.best) game.best = game.score;
    audio.playGameOver();
  }
}

function updatePlaying(game, dt) {
  const { input, player } = game;
  player.aimX = input.mouseX;
  player.aimY = input.mouseY;

  // Spawning.
  if (game.spawnLeft > 0) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      const type = pickEnemyType(game.rng, game.wave);
      game.enemies.push(spawnEnemy(
        game.rng, type, CORE_X, CORE_Y, WIDTH, HEIGHT, waveSpeedScale(game.wave),
      ));
      game.spawnLeft -= 1;
      game.spawnTimer = waveSpawnInterval(game.wave) * range(game.rng, 0.7, 1.3);
    }
  }

  // Firing (hold mouse or Space).
  if (input.firing() && player.fireCooldown <= 0 && player.stun <= 0) {
    game.bullets.push(createBullet(player.x, player.y, player.angle));
    player.fireCooldown = 1 / 8;
    audio.playShoot();
  }

  stepPlayer(player, input, dt, WIDTH, HEIGHT);
  stepBullets(game.bullets, dt, WIDTH, HEIGHT);
  stepEnemies(game.enemies, dt, CORE_X, CORE_Y);

  // Bullets vs enemies.
  for (let bi = game.bullets.length - 1; bi >= 0; bi--) {
    const b = game.bullets[bi];
    let hit = false;
    for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
      const e = game.enemies[ei];
      const d = Math.hypot(b.x - e.x, b.y - e.y);
      if (d < b.radius + e.radius) {
        e.hp -= b.damage;
        hit = true;
        burstParticles(game.particles, b.x, b.y, '#aef4ff', 4, 90);
        if (e.hp <= 0) {
          addKill(game, e);
          game.enemies.splice(ei, 1);
        }
        break;
      }
    }
    if (hit) game.bullets.splice(bi, 1);
  }

  // Enemies vs player ship: a bump knocks the ship and stuns it briefly.
  for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
    const e = game.enemies[ei];
    const d = Math.hypot(player.x - e.x, player.y - e.y);
    if (d < player.radius + e.radius) {
      const a = Math.atan2(player.y - e.y, player.x - e.x);
      player.x = Math.max(24, Math.min(WIDTH - 24, player.x + Math.cos(a) * 46));
      player.y = Math.max(24, Math.min(HEIGHT - 24, player.y + Math.sin(a) * 46));
      player.stun = 0.5;
      game.shake = 6;
      burstParticles(game.particles, e.x, e.y, e.color, 10, 160);
      game.enemies.splice(ei, 1);
    }
  }

  // Enemies vs the Core.
  for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
    const e = game.enemies[ei];
    const d = Math.hypot(e.x - CORE_X, e.y - CORE_Y);
    if (d < e.radius + CORE_RADIUS) {
      game.enemies.splice(ei, 1);
      breachCore(game, e);
      if (game.state === 'gameover') return;
    }
  }

  // Wave cleared?
  game.waveRemaining = game.spawnLeft + game.enemies.length;
  if (game.spawnLeft === 0 && game.enemies.length === 0) {
    const bonus = waveClearBonus(game.wave);
    game.score += bonus;
    game.floatTexts.push(createFloatText(CORE_X, CORE_Y - 70, 'WAVE ' + game.wave + ' CLEAR  +' + bonus, '#7dff9e', 22));
    game.state = 'waveclear';
    game.waveTimer = 1.8;
    audio.playWaveClear();
    return;
  }

  // Combo decay.
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }
  if (game.shieldFlash > 0) game.shieldFlash -= dt * 1.4;
  if (game.breachText) {
    game.breachText.life -= dt;
    if (game.breachText.life <= 0) game.breachText = null;
  }
}

function updateTitle(game, dt) {
  // Demo drifters wander behind the title so the screen is alive.
  if (game.demoEnemies.length < 7 && Math.random() < dt * 0.8) {
    game.demoEnemies.push(spawnEnemy(
      game.rng, pick(game.rng, ['drifter', 'darter']), CORE_X, CORE_Y, WIDTH, HEIGHT, 0.7,
    ));
  }
  stepEnemies(game.demoEnemies, dt, CORE_X, CORE_Y);
  for (let i = game.demoEnemies.length - 1; i >= 0; i--) {
    const e = game.demoEnemies[i];
    if (Math.hypot(e.x - CORE_X, e.y - CORE_Y) < e.radius + CORE_RADIUS + 30) {
      burstParticles(game.particles, e.x, e.y, e.color, 10, 140);
      game.demoEnemies.splice(i, 1);
    }
  }
}

export function update(game, dt) {
  game.time += dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);
  stepParticles(game.particles, dt);
  stepFloatTexts(game.floatTexts, dt);

  if (game.state === 'title') {
    updateTitle(game, dt);
    if (game.input.consumePressed('enter') || game.input.consumePressed('click')) {
      startGame(game);
    }
  } else if (game.state === 'playing') {
    if (game.input.consumePressed('p')) game.paused = !game.paused;
    if (!game.paused) updatePlaying(game, dt);
  } else if (game.state === 'waveclear') {
    game.waveTimer -= dt;
    if (game.waveTimer <= 0) {
      beginWave(game, game.wave + 1);
      game.state = 'playing';
    }
  } else if (game.state === 'gameover') {
    if (game.input.consumePressed('r') || game.input.consumePressed('click')) {
      startGame(game);
    }
  }
  if (game.input.consumePressed('m')) audio.toggleMute();
  game.input.endFrame();
}

export function draw(game) {
  const { ctx } = game;
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  render.drawBackground(ctx, game.stars, game.time);
  if (game.state === 'title') {
    render.drawEnemies(ctx, game.demoEnemies, game.time);
    render.drawParticles(ctx, game.particles);
    render.drawCore(ctx, null, game.time, 0);
    render.drawTitle(ctx, game, game.time);
  } else {
    render.drawCore(ctx, null, game.time, game.shieldFlash);
    render.drawEnemies(ctx, game.enemies, game.time);
    render.drawBullets(ctx, game.bullets);
    render.drawParticles(ctx, game.particles);
    render.drawFloatTexts(ctx, game.floatTexts);
    if (game.state === 'playing' || game.state === 'waveclear') {
      render.drawPlayer(ctx, game.player);
    }
    render.drawHud(ctx, game);
    if (game.state === 'waveclear') {
      render.drawCenterMessage(ctx, 'WAVE ' + game.wave + ' CLEAR', 'next wave incoming…', '#7dff9e');
    }
    if (game.breachText) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, game.breachText.life);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff4d6d';
      ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
      ctx.fillText(game.breachText.text, CORE_X, CORE_Y - 90);
      ctx.restore();
    }
    if (game.paused) render.drawPaused(ctx);
    if (game.state === 'gameover') render.drawGameOver(ctx, game);
  }
  ctx.restore();
}

export function runLoop(game) {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(game, dt);
    draw(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// --- Debug / test handle: lets a headless driver start the game, read state
// and force a Core breach without touching the real controls. ---
export function debugHandle(game) {
  return {
    state: () => ({
      state: game.state,
      score: game.score,
      wave: game.wave,
      lives: game.lives,
      kills: game.kills,
      enemies: game.enemies.length,
      bullets: game.bullets.length,
      best: game.best,
    }),
    start: () => startGame(game),
    breach: () => {
      const e = spawnEnemy(game.rng, 'drifter', CORE_X, CORE_Y, WIDTH, HEIGHT, 1);
      e.x = CORE_X + 30;
      e.y = CORE_Y;
      game.enemies.push(e);
    },
  };
}
