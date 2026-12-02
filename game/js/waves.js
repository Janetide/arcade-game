// waves.js — wave composition and spawn pacing. One job: decide what spawns
// in wave N, how fast, and in what mix, so difficulty climbs readably.

export function waveTotal(wave) {
  return 6 + wave * 4;
}

export function waveSpawnInterval(wave) {
  return Math.max(0.32, 1.05 - wave * 0.07);
}

export function waveSpeedScale(wave) {
  return Math.min(1.6, 1 + (wave - 1) * 0.05);
}

export function pickEnemyType(rng, wave) {
  // Wave 1: drifters only. Wave 2+: darters join. Wave 3+: bulwarks join.
  const roll = rng();
  if (wave >= 3 && roll < 0.18) return 'bulwark';
  if (wave >= 2 && roll < 0.48) return 'darter';
  return 'drifter';
}

export function waveClearBonus(wave) {
  return 250 + wave * 250;
}
