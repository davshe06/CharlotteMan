// Procedural chiptune. No audio files: every note is a scheduled oscillator,
// so the whole soundtrack costs a few hundred bytes.
//
// Notes are scheduled ahead of the audio clock rather than fired from a
// setInterval, because timer jitter would be audible as a stumbling beat.
// The interval only decides *what* to queue; the AudioContext clock decides
// when it sounds.
//
// The style is bluegrass played by a chiptune band. Three things carry that:
// a boom-chuck rhythm section (upright bass on beats 1 and 3, mandolin chop
// on 2 and 4), a banjo roll arpeggiating under the melody on every
// off-sixteenth, and a fiddle lead that drops into double stops on the
// downbeats. The drum kit is the part that is not bluegrass at all — it is
// there to keep it a video game.

import { context, bus } from './audio.js';

const LOOKAHEAD_MS = 25;      // how often we top up the queue
const SCHEDULE_AHEAD = 0.14;  // seconds of music queued at any moment
const VOLUME = 0.34;          // the whole band; sfx peak around 0.06 and
                              // cut through on transients, so the score can
                              // sit level with them without masking them

const _ = null;               // a rest, so the patterns below stay readable

// A fiddle tune in G: G C G D / G C D G, eight bars of mostly straight
// eighths with sixteenth runs on the two turnarounds.
const LEVEL_LEAD = [
  79,_,74,_,71,_,74,_,  79,_,74,_,71,_,67,_,
  76,_,72,_,67,_,72,_,  76,_,72,_,67,_,72,_,
  74,_,71,_,67,_,71,_,  74,_,79,_,83,_,79,_,
  81,_,78,_,74,_,78,_,  81,78,76,74,71,_,69,_,
  79,_,83,_,86,_,83,_,  79,_,74,_,71,_,74,_,
  76,_,79,_,84,_,79,_,  76,_,72,_,67,_,72,_,
  78,_,81,_,86,_,81,_,  78,_,74,_,69,_,74,_,
  79,_,78,_,76,_,74,_,  71,72,74,76,79,_, _,_
];
const LEVEL_ROOTS  = [43, 48, 43, 50, 43, 48, 50, 43];           // G C G D G C D G
const LEVEL_CHORDS = [[55,59,62],[60,64,67],[55,59,62],[62,66,69],
                      [55,59,62],[60,64,67],[62,66,69],[55,59,62]];

// Jumbotron theme: an E-minor breakdown. Same band, faster, and the bass
// gallops on every eighth instead of walking.
const BOSS_LEAD = [
  76,_,79,_,83,_,79,_,  76,_,83,_,79,_,76,_,
  83,_,86,_,83,_,79,_,  76,79,83,86,83,_,79,_,
  79,_,83,_,86,_,83,_,  79,_,76,_,74,_,71,_,
  78,_,81,_,86,_,81,_,  78,76,74,71,69,_, _,_
];
const BOSS_ROOTS  = [40, 40, 43, 38];                            // Em Em G D
const BOSS_CHORDS = [[55,59,64],[55,59,64],[55,59,62],[62,66,69]];

const THEMES = {
  level: { bpm: 168, lead: LEVEL_LEAD, roots: LEVEL_ROOTS, chords: LEVEL_CHORDS,
           bass: [0, 8, 14], fifth: [8, 14], chop: [4, 12], roll: true,
           doubleStop: true, kick: [0, 8], snare: [4, 12] },
  boss:  { bpm: 186, lead: BOSS_LEAD, roots: BOSS_ROOTS, chords: BOSS_CHORDS,
           bass: [0, 2, 4, 6, 8, 10, 12, 14], fifth: [6, 14], chop: [4, 12],
           roll: true, doubleStop: false, kick: [0, 4, 8, 12], snare: [4, 12] }
};

let master = null, noise = null, timer = 0;
let theme = null, step = 0, nextTime = 0, muted = false, running = false;

function ensure() {
  const ac = context();
  if (!ac) return null;
  if (!master) {
    const out = bus();
    if (!out) return null;
    master = ac.createGain();
    master.gain.value = muted ? 0 : VOLUME;
    master.connect(out);          // through the shared bus, not straight out
  }
  return ac;
}

function noiseBuffer(ac) {
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function tone(ac, t, midi, dur, type, vol) {
  if (midi == null) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(440 * Math.pow(2, (midi - 69) / 12), t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function hit(ac, t, dur, vol, hz) {
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuffer(ac);
  f.type = 'highpass';
  f.frequency.value = hz;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

function kick(ac, t) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.09);
  g.gain.setValueAtTime(0.28, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.17);
}

function scheduleStep(ac, s, t) {
  const th = theme;
  const beat = 60 / th.bpm / 4;
  const barIx = Math.floor(s / 16) % th.roots.length;
  const i = s % 16;
  const root = th.roots[barIx], chord = th.chords[barIx];

  const note = th.lead[s];
  tone(ac, t, note, beat * 1.6, 'square', 0.24);

  // Fiddle double stop: on the downbeats, sound the nearest chord tone above
  // the melody as well. Two strings ringing together is most of what makes a
  // fiddle sound like a fiddle rather than a flute.
  if (th.doubleStop && note != null && (i === 0 || i === 8)) {
    let best = null;
    for (const c of chord) {
      let v = c;
      while (v <= note) v += 12;
      if (best === null || v < best) best = v;
    }
    if (best !== null && best - note <= 7) tone(ac, t, best, beat * 1.4, 'square', 0.08);
  }

  // Boom: the upright bass takes the root on beat one and the fifth on beat
  // three. That alternation is the "boom" half of boom-chuck, and it is what
  // keeps the rhythm walking rather than just thudding.
  if (th.bass.includes(i))
    tone(ac, t, root + (th.fifth.includes(i) ? 7 : 0), beat * 1.5, 'triangle', 0.24);

  // Chuck: the mandolin chop, a short full chord on the backbeat.
  if (th.chop.includes(i))
    for (const n of chord) tone(ac, t, n, beat * 0.45, 'square', 0.055);

  // Banjo roll: a rolling arpeggio an octave up on every off-sixteenth, so
  // there is always something moving between the melody notes.
  if (th.roll && i % 2 === 1)
    tone(ac, t, chord[((i - 1) / 2) % chord.length] + 12, beat * 0.5, 'square', 0.05);

  // The kit is the part that is not bluegrass. It is what keeps this a game.
  if (th.kick.includes(i)) kick(ac, t);
  if (th.snare.includes(i)) hit(ac, t, 0.12, 0.13, 1400);
  if (i % 2 === 0) hit(ac, t, 0.03, i % 4 === 0 ? 0.05 : 0.03, 7000);
}

function tick() {
  const ac = ensure();
  if (!ac || !theme) return;
  const beat = 60 / theme.bpm / 4;
  while (nextTime < ac.currentTime + SCHEDULE_AHEAD) {
    scheduleStep(ac, step, nextTime);
    step = (step + 1) % theme.lead.length;
    nextTime += beat;
  }
}

export function play(name) {
  const ac = ensure();
  if (!ac) return;
  const next = THEMES[name];
  if (!next) return;
  if (running && theme === next) return;    // already playing this one
  if (theme !== next) step = 0;
  theme = next;
  nextTime = ac.currentTime + 0.06;
  if (!running) { running = true; timer = setInterval(tick, LOOKAHEAD_MS); }
  tick();
}

// Keeps the current position, so a pause resumes mid-phrase.
export function suspend() {
  if (!running) return;
  running = false;
  clearInterval(timer);
  timer = 0;
}

export function resume() {
  if (running || !theme) return;
  const ac = ensure();
  if (!ac) return;
  nextTime = ac.currentTime + 0.06;
  running = true;
  timer = setInterval(tick, LOOKAHEAD_MS);
  tick();
}

export function stop() {
  suspend();
  theme = null;
  step = 0;
}

export function setMuted(v) {
  muted = !!v;
  if (master) master.gain.value = muted ? 0 : VOLUME;
}

export function isMuted() { return muted; }
