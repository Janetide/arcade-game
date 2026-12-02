// audio.js — synthesised sound effects with WebAudio. No audio files, no network.
// Every sound is built from oscillators and filtered noise at call time.

let audioContext = null;
let muted = false;

export function ensureAudio() {
  if (audioContext === null) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      audioContext = Ctor ? new Ctor() : null;
    } catch (err) {
      audioContext = null;
    }
  }
  if (audioContext && audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return audioContext;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), ctx.currentTime + dur);
  }
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, vol, lowFreq) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export function playShoot() {
  tone(880, 0.07, 'square', 0.05, 440);
}

export function playExplosion() {
  noiseBurst(0.25, 0.22, 900);
  tone(160, 0.22, 'sawtooth', 0.1, 50);
}

export function playBreach() {
  tone(220, 0.5, 'sawtooth', 0.22, 55);
  noiseBurst(0.4, 0.25, 500);
}

export function playWaveClear() {
  tone(523, 0.12, 'triangle', 0.14);
  setTimeout(() => tone(659, 0.12, 'triangle', 0.14), 90);
  setTimeout(() => tone(784, 0.22, 'triangle', 0.16), 180);
}

export function playGameOver() {
  tone(392, 0.25, 'triangle', 0.16, 370);
  setTimeout(() => tone(311, 0.25, 'triangle', 0.16, 294), 220);
  setTimeout(() => tone(233, 0.55, 'triangle', 0.18, 110), 440);
}

export function playCombo() {
  tone(1175, 0.08, 'sine', 0.08, 1568);
}
