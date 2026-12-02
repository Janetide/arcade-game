// entities.js — the moving things: player ship, bullets, enemies, particles
// and floating score text. One job: hold their data and step them one frame.

// Enemy type table: radius, speed, hit points, base score, colour, behaviour.
export const ENEMY_TYPES = {
  drifter: { radius: 14, speed: 55, hp: 1, score: 100, color: '#ff5d8f', kind: 'drifter' },
  darter: { radius: 10, speed: 112, hp: 1, score: 150, color: '#ffb020', kind: 'darter' },
  bulwark: { radius: 22, speed: 34, hp: 3, score: 300, color: '#b06bff', kind: 'bulwark' },
};

export function createPlayer() {
  return {
    x: 480, y: 520, radius: 12, speed: 340,
    angle: -Math.PI / 2, fireCooldown: 0, stun: 0,
  };
}

export function createBullet(x, y, angle) {
  return {
    x, y, vx: Math.cos(angle) * 640, vy: Math.sin(angle) * 640,
    radius: 5, damage: 1, life: 1.1,
  };
}

export function spawnEnemy(rng, typeName, coreX, coreY, width, height, speedScale) {
  const type = ENEMY_TYPES[typeName];
  // Spawn on a random arena edge, outside the visible playfield rim.
  const side = Math.floor(rng() * 4);
  let x, y;
  if (side === 0) { x = rng() * width; y = -24; }
  else if (side === 1) { x = width + 24; y = rng() * height; }
  else if (side === 2) { x = rng() * width; y = height + 24; }
  else { x = -24; y = rng() * height; }
  return {
    type: typeName, x, y,
    radius: type.radius, hp: type.hp, score: type.score, color: type.color,
    speed: type.speed * speedScale,
    angle: Math.atan2(coreY - y, coreX - x),
    wobble: rng() * Math.PI * 2,
    wobbleSpeed: 2 + rng() * 2,
    spin: rng() * Math.PI * 2,
  };
}

export function stepPlayer(player, input, dt, width, height) {
  if (player.stun > 0) {
    player.stun -= dt;
    return;
  }
  let mx = input.moveX();
  let my = input.moveY();
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    player.x += (mx / len) * player.speed * dt;
    player.y += (my / len) * player.speed * dt;
  }
  player.x = Math.max(24, Math.min(width - 24, player.x));
  player.y = Math.max(24, Math.min(height - 24, player.y));
  player.angle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);
  player.fireCooldown -= dt;
}

export function stepBullets(bullets, dt, width, height) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > width + 20 || b.y < -20 || b.y > height + 20) {
      bullets.splice(i, 1);
    }
  }
}

export function stepEnemies(enemies, dt, coreX, coreY) {
  for (const e of enemies) {
    e.wobble += e.wobbleSpeed * dt;
    e.spin += dt * 2;
    // Steer toward the Core, with a sideways spiral drift.
    const toCore = Math.atan2(coreY - e.y, coreX - e.x);
    let turn = toCore - e.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    e.angle += Math.max(-1.6 * dt, Math.min(1.6 * dt, turn));
    // Tangential spiral: every enemy curls clockwise around the Core.
    const spiral = e.angle + Math.PI / 2;
    const radial = 0.82;
    const tangential = 0.55;
    let vx = Math.cos(e.angle) * e.speed * radial + Math.cos(spiral) * e.speed * tangential;
    let vy = Math.sin(e.angle) * e.speed * radial + Math.sin(spiral) * e.speed * tangential;
    if (e.type === 'darter') {
      // Darters zig-zag: sideways sine wobble on top of the spiral.
      const wob = Math.sin(e.wobble * 3) * 70;
      vx += Math.cos(spiral) * wob;
      vy += Math.sin(spiral) * wob;
    }
    e.x += vx * dt;
    e.y += vy * dt;
  }
}

export function createParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  const s = speed * (0.4 + Math.random() * 0.8);
  return {
    x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
    color, life, maxLife: life, size,
  };
}

export function burstParticles(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    particles.push(createParticle(x, y, color, speed, 0.35 + Math.random() * 0.45, 2 + Math.random() * 3));
  }
}

export function stepParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function createFloatText(x, y, text, color, size) {
  return { x, y, text, color, size: size || 16, life: 0.9, maxLife: 0.9 };
}

export function stepFloatTexts(texts, dt) {
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.y -= 34 * dt;
    t.life -= dt;
    if (t.life <= 0) texts.splice(i, 1);
  }
}
