// Procedural WebAudio: no audio files, everything is an oscillator or a
// short burst of filtered noise. The context only starts on the first
// gesture, so browsers never block it.
export function makeAudio() {
  return { ctx: null, crackle: null, enabled: true };
}

function ctxOf(S) {
  if (!S.audio.ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      S.audio.ctx = new AC();
    } catch (e) {
      S.audio.enabled = false;
      return null;
    }
  }
  if (S.audio.ctx.state === 'suspended') S.audio.ctx.resume();
  return S.audio.ctx;
}

function tone(S, freq, dur, type, vol, slideTo) {
  if (!S.audio.enabled) return;
  const ctx = ctxOf(S);
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g);
  g.connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + dur + 0.02);
}

function noiseBurst(S, dur, vol, freq) {
  if (!S.audio.enabled) return;
  const ctx = ctxOf(S);
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq || 900;
  const g = ctx.createGain();
  g.gain.value = vol || 0.15;
  src.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  src.start();
}

// One small soundboard object; main.js calls these by name.
export function soundboard(S) {
  return {
    pickup() { tone(S, 660, 0.09, 'sine', 0.1, 990); },
    chop() { noiseBurst(S, 0.08, 0.2, 500); },
    eat() { tone(S, 300, 0.12, 'triangle', 0.12, 180); },
    craft() { tone(S, 440, 0.1, 'square', 0.07, 660); tone(S, 660, 0.12, 'square', 0.06, 880); },
    build() { noiseBurst(S, 0.12, 0.18, 300); tone(S, 180, 0.12, 'triangle', 0.1, 120); },
    feed() { noiseBurst(S, 0.2, 0.12, 1400); },
    ignite() { noiseBurst(S, 0.35, 0.2, 2000); tone(S, 120, 0.3, 'sawtooth', 0.06, 60); },
    fireOut() { tone(S, 220, 0.5, 'sawtooth', 0.08, 55); },
    bite() { tone(S, 140, 0.18, 'sawtooth', 0.16, 70); noiseBurst(S, 0.1, 0.14, 400); },
    trap() { tone(S, 900, 0.08, 'square', 0.12, 300); noiseBurst(S, 0.15, 0.2, 700); },
    thorn() { noiseBurst(S, 0.1, 0.16, 2500); },
    howl() { tone(S, 520, 1.1, 'sine', 0.07, 780); tone(S, 780, 0.9, 'sine', 0.05, 1040); },
    dawn() { tone(S, 392, 0.4, 'sine', 0.1); tone(S, 523, 0.5, 'sine', 0.1); tone(S, 659, 0.7, 'sine', 0.1); },
    rescued() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(S, f, 0.35, 'sine', 0.1), i * 130)); },
  };
}
