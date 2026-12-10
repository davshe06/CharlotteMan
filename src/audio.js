// Tiny WebAudio blips. The context is created lazily on the first input so
// browser autoplay policy doesn't leave us with a suspended context.
//
// Everything audible — these blips and the score in music.js — runs through
// one master gain, so the volume slider is a single honest control rather
// than two that drift apart.

let ac = null, master = null, level = 1;

export function context() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (A) ac = new A();
  }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}

// The bus every voice connects to. music.js hangs its own submix off this.
export function bus() {
  const a = context();
  if (!a) return null;
  if (!master) {
    master = a.createGain();
    master.gain.value = level;
    master.connect(a.destination);
  }
  return master;
}

// 0..1. Squared so the slider tracks perceived loudness rather than raw gain,
// which otherwise does almost nothing until the last quarter of travel.
export function setVolume(v) {
  level = Math.max(0, Math.min(1, v)) ** 2;
  if (master) master.gain.value = level;
}

export function beep(f, d, type = 'square', vol = 0.045) {
  const a = context();
  const out = bus();
  if (!a || !out) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d);
  o.connect(g).connect(out);
  o.start();
  o.stop(a.currentTime + d);
}

// Second note of a two-tone sting, scheduled off the main thread clock.
export function beepLater(delayMs, f, d, type, vol) {
  setTimeout(() => beep(f, d, type, vol), delayMs);
}

export const sfx = {
  jump:    () => beep(520, .09, 'square', .04),
  bleacher:() => beep(150, .05, 'square', .03),
  crate:   () => beep(1180, .07),
  shield:  () => beep(700, .18, 'triangle'),
  start:   () => beep(660, .08, 'triangle'),
  stomp:   () => beep(760, .07, 'square', .045),
  ball:    () => beep(1320, .06, 'square', .03),
  crown:   () => { beep(980, .09, 'triangle', .05); beepLater(90, 1460, .12, 'triangle', .045); },
  guard:   () => beep(240, .2, 'sawtooth', .04),
  death:   () => beep(300, .5, 'sawtooth', .05),
  win:     () => { beep(880, .12, 'triangle'); beepLater(130, 1320, .22, 'triangle'); },
  bossIn:  () => { beep(180, .5, 'sawtooth', .05); beepLater(260, 140, .6, 'sawtooth', .05); },
  bossFire:() => beep(300, .12, 'square', .035),
  bossHit: () => beep(620, .12, 'square', .05),
  bossDown:() => { beep(880, .16, 'triangle'); beepLater(160, 1180, .3, 'triangle'); },
  drop:    () => { beep(440, .1, 'triangle', .05); beepLater(100, 660, .14, 'triangle', .045); },
  // The pour: a rising arpeggio with a fizz of high square on the tail.
  brew:    () => { beep(660, .1, 'triangle', .06); beepLater(90, 880, .1, 'triangle', .055);
                   beepLater(180, 1320, .26, 'triangle', .05);
                   beepLater(230, 2100, .1, 'square', .02); },
  discharge:() => { beep(420, .18, 'square', .04); beepLater(120, 260, .24, 'square', .035); },
  life:    () => { beep(784, .1, 'triangle', .055); beepLater(95, 988, .1, 'triangle', .05);
                   beepLater(190, 1175, .3, 'triangle', .05); },
  respawn: () => { beep(300, .1, 'triangle', .045); beepLater(110, 450, .16, 'triangle', .04); },
  // A short upward whip for the throw, and a two-stage thud for the slam:
  // the bang on contact, then the low boom of the shockwave going out.
  pass:    () => { beep(380, .05, 'square', .03); beepLater(45, 620, .07, 'square', .028); },
  dunk:    () => beep(900, .07, 'square', .035),
  slam:    () => { beep(130, .16, 'sawtooth', .055); beepLater(70, 70, .3, 'sawtooth', .05); },
  empty:   () => beep(180, .05, 'square', .02)
};
