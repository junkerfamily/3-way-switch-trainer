// All sound is synthesised with Web Audio.
let audioCtx;
let muted = false;
const setMuted = (m) => { muted = m; };

function tone(freq, dur, type = 'square', vol = 0.08, end = freq, delay = 0) {
  if (muted) return;
  audioCtx ||= new AudioContext();
  const t = audioCtx.currentTime + delay;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(audioCtx.destination);
  o.start(t);
  o.stop(t + dur);
}

const sfx = {
  click: (big) => tone(big ? 140 : 320, big ? 0.14 : 0.05, 'square', 0.12, 60),
  screw: () => { tone(700, 0.04, 'square', 0.06); tone(900, 0.04, 'square', 0.06, 900, 0.07); },
  pull: () => tone(180, 0.35, 'sawtooth', 0.07, 50),
  zap: () => { for (let i = 0; i < 14; i++) tone(60 + Math.random() * 1600, 0.05, 'sawtooth', 0.2, 40, i * 0.03); },
  trip: () => { tone(90, 0.3, 'sawtooth', 0.3, 30); tone(2000, 0.08, 'square', 0.15, 100); },
  meterblown: () => { tone(3000, 0.12, 'square', 0.2, 80); tone(120, 0.4, 'sawtooth', 0.15, 30, 0.1); },
  beep: () => { for (let i = 0; i < 3; i++) tone(1900, 0.07, 'square', 0.07, 1900, i * 0.11); },
  cont: () => tone(1200, 0.3, 'square', 0.06),
  win: () => [262, 330, 392, 523].forEach((f, i) => tone(f, 0.6, 'triangle', 0.14, f, i * 0.16)),
};
