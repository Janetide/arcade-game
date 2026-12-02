// render.js — everything drawn on the canvas: starfield, Core, player,
// enemies, bullets, particles, floating texts, HUD and overlays. One job:
// turn game state into a readable picture at a glance.

import { ENEMY_TYPES } from './entities.js';

const WIDTH = 960;
const HEIGHT = 640;

export function drawBackground(ctx, stars, time) {
  ctx.fillStyle = '#070b1a';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Faint nebula blobs.
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#2b6cff';
  ctx.beginPath();
  ctx.arc(200, 140, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath();
  ctx.arc(790, 520, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Stars, gently twinkling.
  for (const s of stars) {
    const tw = 0.45 + 0.35 * Math.sin(time * s.twinkle + s.phase);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  // Danger ring: the line an enemy must not cross is drawn, so the threat reads.
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 93, 143, 0.18)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 14]);
  ctx.beginPath();
  ctx.arc(WIDTH / 2, HEIGHT / 2, 120, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawCore(ctx, core, time, shieldFlash) {
  const cx = WIDTH / 2;
  const cy = HEIGHT / 2;
  const pulse = 1 + 0.06 * Math.sin(time * 3);
  // Glow.
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 70 * pulse);
  glow.addColorStop(0, 'rgba(255, 214, 64, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 176, 32, 0.18)');
  glow.addColorStop(1, 'rgba(255, 176, 32, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 70 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Body: layered hexagon core.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.25);
  ctx.fillStyle = '#ffd640';
  ctx.strokeStyle = '#ff9d00';
  ctx.lineWidth = 3;
  polygon(ctx, 0, 0, 26 * pulse, 6);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(-time * 0.5);
  ctx.fillStyle = '#fff3c4';
  polygon(ctx, 0, 0, 14 * pulse, 6);
  ctx.fill();
  ctx.restore();
  // Shield flash ring after a breach.
  if (shieldFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, shieldFlash);
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Label under the Core.
  ctx.save();
  ctx.fillStyle = '#ffd640';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('C O R E', cx, cy + 48);
  ctx.restore();
}

function polygon(ctx, x, y, r, sides) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawPlayer(ctx, player) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  // Engine glow.
  ctx.fillStyle = 'rgba(43, 212, 255, 0.5)';
  ctx.beginPath();
  ctx.arc(-10, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  // Ship: sharp neon dart.
  ctx.fillStyle = '#2bd4ff';
  ctx.strokeStyle = '#e8fbff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Aim reticle at the mouse.
  ctx.save();
  ctx.strokeStyle = 'rgba(43, 212, 255, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(player.aimX, player.aimY, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(player.aimX - 14, player.aimY);
  ctx.lineTo(player.aimX - 6, player.aimY);
  ctx.moveTo(player.aimX + 6, player.aimY);
  ctx.lineTo(player.aimX + 14, player.aimY);
  ctx.moveTo(player.aimX, player.aimY - 14);
  ctx.lineTo(player.aimX, player.aimY - 6);
  ctx.moveTo(player.aimX, player.aimY + 6);
  ctx.lineTo(player.aimX, player.aimY + 14);
  ctx.stroke();
  ctx.restore();
}

export function drawEnemies(ctx, enemies, time) {
  for (const e of enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = e.color;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    if (e.type === 'drifter') {
      // Spiked pink orb.
      ctx.rotate(e.spin);
      polygon(ctx, 0, 0, e.radius, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'darter') {
      // Fast orange dart, pointing at the Core.
      ctx.rotate(e.angle);
      ctx.beginPath();
      ctx.moveTo(e.radius + 6, 0);
      ctx.lineTo(-e.radius, -e.radius * 0.8);
      ctx.lineTo(-e.radius * 0.4, 0);
      ctx.lineTo(-e.radius, e.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Bulwark: big purple hexagon with armour ring and HP pips.
      ctx.rotate(e.spin * 0.5);
      polygon(ctx, 0, 0, e.radius, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < e.hp; i++) {
        ctx.beginPath();
        ctx.arc(-8 + i * 8, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export function drawBullets(ctx, bullets) {
  ctx.save();
  ctx.fillStyle = '#aef4ff';
  ctx.strokeStyle = 'rgba(43, 212, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#2bd4ff';
  ctx.shadowBlur = 8;
  for (const b of bullets) {
    // Short motion trail so shots read at a glance.
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.028, b.y - b.vy * 0.028);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawFloatTexts(ctx, texts) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const t of texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.font = 'bold ' + t.size + 'px "Segoe UI", Arial, sans-serif';
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -4, -4, -12, 0, -5);
  ctx.bezierCurveTo(4, -12, 9, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255, 77, 109, 0.22)';
  ctx.fill();
  ctx.strokeStyle = '#ff8fa3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state) {
  // Top bar backing.
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(0, 0, WIDTH, 64);
  ctx.fillStyle = 'rgba(43, 108, 255, 0.35)';
  ctx.fillRect(0, 64, WIDTH, 2);
  // WAVE top-left.
  ctx.fillStyle = '#9db4e8';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WAVE', 20, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(state.wave), 20, 54);
  // SCORE top-centre.
  ctx.fillStyle = '#9db4e8';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCORE', WIDTH / 2, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), WIDTH / 2, 54);
  // Combo meter under the score.
  if (state.combo > 1) {
    const mult = comboMultiplier(state.combo);
    ctx.fillStyle = '#ffd640';
    ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
    ctx.fillText('COMBO x' + mult.toFixed(1) + '  (' + state.combo + ' hits)', WIDTH / 2, 78);
    ctx.fillStyle = 'rgba(255, 214, 64, 0.25)';
    ctx.fillRect(WIDTH / 2 - 60, 84, 120, 5);
    ctx.fillStyle = '#ffd640';
    ctx.fillRect(WIDTH / 2 - 60, 84, 120 * Math.min(1, state.comboTimer / 2.5), 5);
  }
  // LIVES top-right as hearts.
  ctx.fillStyle = '#9db4e8';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('LIVES', WIDTH - 20, 24);
  for (let i = 0; i < state.maxLives; i++) {
    drawHeart(ctx, WIDTH - 34 - i * 30, 46, 15, i < state.lives);
  }
  // Wave progress: enemies left, bottom-left.
  ctx.fillStyle = '#9db4e8';
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  const left = state.waveRemaining + state.enemies.length;
  ctx.fillText('HOSTILES LEFT: ' + left, 20, HEIGHT - 16);
  // Best score, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillText('BEST ' + String(state.best).padStart(6, '0'), WIDTH - 20, HEIGHT - 16);
  ctx.restore();
}

export function comboMultiplier(combo) {
  return Math.min(3, 1 + combo * 0.1);
}

export function drawCenterMessage(ctx, title, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 52px "Segoe UI", Arial, sans-serif';
  ctx.fillText(title, WIDTH / 2, HEIGHT / 2 - 10);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(sub, WIDTH / 2, HEIGHT / 2 + 30);
  }
  ctx.restore();
}

export function drawTitle(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = 'center';
  // Logo.
  ctx.shadowColor = '#2bd4ff';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#2bd4ff';
  ctx.font = 'bold 74px "Segoe UI", Arial, sans-serif';
  ctx.fillText('VOIDSPIRAL', WIDTH / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff5d8f';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('DEFEND THE CORE · SPIRAL THEM DOWN', WIDTH / 2, 248);
  // How to play.
  ctx.fillStyle = '#dbe7ff';
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Enemies spiral in from the dark. Blast them before they reach the Core.', WIDTH / 2, 310);
  ctx.fillText('Kills closer to the Core pay more. Chain kills to raise your combo.', WIDTH / 2, 342);
  ctx.fillStyle = '#9db4e8';
  ctx.font = '18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WASD / ARROWS — move ship      MOUSE — aim      HOLD CLICK / SPACE — fire', WIDTH / 2, 392);
  ctx.fillText('P — pause      M — mute', WIDTH / 2, 420);
  // Start prompt, blinking.
  if (Math.floor(time * 2) % 2 === 0) {
    ctx.fillStyle = '#ffd640';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO START', WIDTH / 2, 490);
  }
  if (state.best > 0) {
    ctx.fillStyle = '#9db4e8';
    ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    ctx.fillText('BEST SCORE  ' + state.best, WIDTH / 2, 530);
  }
  ctx.restore();
}

export function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 2, 8, 0.72)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ff4d6d';
  ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
  ctx.fillText('GAME OVER', WIDTH / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('THE CORE HAS FALLEN', WIDTH / 2, 252);
  ctx.fillStyle = '#9db4e8';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FINAL SCORE', WIDTH / 2, 316);
  ctx.fillStyle = '#ffd640';
  ctx.font = 'bold 56px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), WIDTH / 2, 378);
  ctx.fillStyle = '#dbe7ff';
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WAVE REACHED  ' + state.wave + '      KILLS  ' + state.kills, WIDTH / 2, 424);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#ffd640';
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', WIDTH / 2, 462);
  } else {
    ctx.fillStyle = '#9db4e8';
    ctx.font = '18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('BEST  ' + state.best, WIDTH / 2, 462);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', WIDTH / 2, 530);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 15, 0.6)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PAUSED', WIDTH / 2, HEIGHT / 2);
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Press P to resume', WIDTH / 2, HEIGHT / 2 + 40);
  ctx.restore();
}
