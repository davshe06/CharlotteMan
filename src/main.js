// Bootstrap, game loop and the screen state machine.

import { T, VW, VH, SCALE, SPEC, C } from './level.js';
import { World, createLoop } from './engine.js';
import { Renderer, makeLeds } from './render.js';
import { makePlayer, makeFx, stepPlayer, stepFx, makeEnemies, stepEnemies,
         makePickups, stepPickups, makeBoss, stepBoss, stepShots,
         makePass, stepPasses, ring, burst, DUNK_RADIUS,
         openGate } from './entities.js';
import { drawEnemy, drawBall, drawCrown, drawPops, drawBoss, drawShot,
         drawPass, drawRings } from './sprites.js';
import { FIRE_CHANCE, LIFE_CHANCE, POWER_TICKS, makeDrop, stepDrops,
         auraVisible, drawAura, drawDrop } from './powerup.js';
import { sfx, context as audioContext, setVolume } from './audio.js';
import { loadBests, recordRun, bestsLine, loadMuted, saveMuted,
         loadVolume, saveVolume } from './storage.js';
import * as touch from './touch.js';
import * as music from './music.js';

const START_LIVES = 3;
const MAX_LIVES = 5;              // the HUD shows lives as dots; keep it legible
const START_TIME = 300;
const START_PASSES = 3;   // the bag you set off with
const RESPAWN_INVULN = 3 * 60;    // 3 seconds of grace on a fresh life

const el = id => document.getElementById(id);
const dom = {
  canvas: el('game'),
  buckets: el('hud-buckets'), crowns: el('hud-crowns'), passes: el('hud-passes'),
  lives: el('hud-lives'), time: el('hud-time'),
  progress: el('status-progress'), level: el('status-level'),
  screens: {
    title: el('screen-title'), over: el('screen-over'),
    win: el('screen-win'), pause: el('screen-pause')
  },
  overNote: el('over-note'), winNote: el('win-note'),
  stage: el('stage'), bests: el('bests'),
  stageFit: document.querySelector('.stage-fit'),
  mute: el('btn-mute'), pause: el('btn-pause'),
  vol: el('vol'), rotate: el('rotate-hint')
};

const renderer = new Renderer(dom.canvas);
const keys = Object.create(null);

const game = {
  screen: 'title',
  state: { buckets: 0, crowns: 0, lives: START_LIVES, passes: START_PASSES,
           time: START_TIME, pct: 0 },
  world: null, player: null, fx: null, leds: null,
  enemies: [], balls: [], crowns: [],
  boss: null, bossDown: false, shots: [], drops: [], passes: [],
  timeF: START_TIME * 60, goalX: SPEC.goal * T
};

function loadLevel() {
  game.world = new World(SPEC);
  game.player = makePlayer();
  game.fx = makeFx();
  game.leds = makeLeds(SPEC);
  game.enemies = makeEnemies(SPEC);
  const pickups = makePickups(SPEC);
  game.balls = pickups.balls;
  game.crowns = pickups.crowns;
  game.boss = null;
  game.bossDown = false;
  game.shots = [];
  game.drops = [];
  game.passes = [];
  game.timeF = START_TIME * 60;
  game.world.updateCamera(game.player);
}

function start() {
  audioContext();                       // first user gesture: unlock audio
  music.play('level');
  game.state = { buckets: 0, crowns: 0, lives: START_LIVES, passes: START_PASSES,
                 time: START_TIME, pct: 0 };
  loadLevel();
  setScreen('play');
  sfx.start();
}

// A fresh life resumes where the run ended rather than rewinding the level:
// the world keeps its state (cleared enemies, spent crates, boss damage) and
// only the player is rebuilt, at the nearest standable column to the death.
function respawn() {
  const { world, player, state } = game;
  const spot = world.safeSpotNear(player.deathX, game.enemies);

  const p = makePlayer();
  p.x = spot.x;
  p.y = spot.y;
  p.invuln = RESPAWN_INVULN;
  p.deathX = spot.x;
  game.player = p;

  game.shots = [];                 // don't respawn into a bolt already in flight
  game.drops = [];
  game.passes = [];
  game.fx = makeFx();
  game.timeF = START_TIME * 60;
  state.time = START_TIME;
  world.updateCamera(p);
  sfx.respawn();
}

function showBests(b) {
  const line = bestsLine(b || loadBests());
  dom.bests.textContent = line;
  dom.bests.hidden = !line;
}

function setScreen(next) {
  game.screen = next;
  for (const [name, node] of Object.entries(dom.screens)) node.hidden = name !== next;
  dom.pause.textContent = next === 'pause' ? 'Resume' : 'Pause';
  touch.setPlaying(next === 'play');
  if (dom.rotate) {
    const portrait = window.innerHeight > window.innerWidth;
    dom.rotate.hidden = !(portrait && touch.isTouchLikely() && next === 'play');
  }
  dom.pause.disabled = next !== 'play' && next !== 'pause';
  if (next === 'pause') music.suspend();
  else if (next === 'play') music.resume();
  else music.stop();
  if (next === 'over' || next === 'win') {
    showBests(recordRun({
      won: next === 'win',
      seconds: START_TIME - game.state.time,
      buckets: game.state.buckets,
      crowns: game.state.crowns
    }));
  }
  if (next === 'over') {
    dom.overNote.textContent =
      'Charlotte Man is out of timeouts. Uptown keeps the Crown this round — but the rematch is already on the board.';
  }
  if (next === 'win') {
    dom.winNote.textContent =
      `Charlotte Man took the Jumbotron down, drained ${game.state.buckets} buckets and ` +
      `banked ${game.state.crowns} crowns on the way uptown. The Queen City keeps its Crown.`;
  }
}

function retireBoss() {
  game.boss = null;
  game.bossDown = true;
  game.shots = [];
  openGate(game.world, SPEC.gate);
  music.play('level');
}

function step() {
  const { world, player, fx, state } = game;
  const out = { buckets: 0, crowns: 0, died: false, crate: null, power: false, life: false,
                wantThrow: false, dunked: null, bossDown: false };

  stepPlayer(world, player, keys, fx, out);

  // The throw: stepPlayer only reports the intent, because the bag lives here.
  if (out.wantThrow && !player.dead) {
    if (state.passes > 0) { state.passes--; game.passes.push(makePass(player)); sfx.pass(); }
    else sfx.empty();
  }

  // The slam landing: a shockwave that clears everything standing on the same
  // ground within reach. That radius is the whole reason to take the risk.
  if (out.dunked) {
    ring(fx, out.dunked.x, out.dunked.y);
    sfx.slam();
    let hits = 0;
    for (const e of game.enemies) {
      if (!e.alive || e.kind === 'hornet') continue;        // hornets are above it
      if (Math.abs(e.x + e.w / 2 - out.dunked.x) > DUNK_RADIUS) continue;
      if (Math.abs(e.y + e.h - out.dunked.y) > 26) continue; // same floor, not a deck below
      e.alive = false;
      hits++;
      burst(fx, e.x + e.w / 2, e.y + 6, C.gold);
      fx.pops.push({ x: e.x, y: e.y, vy: -1, life: 34, kind: 'tackled' });
    }
    if (hits) sfx.stomp();
  }

  // One roll across three outcomes, so the two drop chances stay exactly a
  // quarter each rather than compounding.
  if (out.crate) {
    const roll = Math.random();
    if (roll < FIRE_CHANCE) {
      game.drops.push(makeDrop('fire', out.crate.c, out.crate.r));
      sfx.drop();
    } else if (roll < FIRE_CHANCE + LIFE_CHANCE) {
      game.drops.push(makeDrop('life', out.crate.c, out.crate.r));
      sfx.drop();
    } else if (roll < FIRE_CHANCE + LIFE_CHANCE + .25) {
      state.passes += 2;
      fx.pops.push({ x: out.crate.c * T, y: out.crate.r * T - 4, vy: -.9, life: 60, kind: 'passes' });
      sfx.drop();
    } else if (Math.random() < .3) {
      player.shield = 1;
      sfx.shield();
    }
  }

  if (!player.dead) {
    stepEnemies(world, game.enemies, player, fx);
    stepPickups(player, game.balls, game.crowns, fx, out);
  }
  game.drops = stepDrops(world, game.drops, player, fx, out);
  if (out.power) player.power = POWER_TICKS;
  if (out.life) state.lives = Math.min(MAX_LIVES, state.lives + 1);

  // The Jumbotron wakes as the player closes on SPEC.bossAt, and only ever spawns once.
  if (!game.boss && !game.bossDown && player.x > SPEC.bossAt * T - 60) {
    game.boss = makeBoss();
    music.play('boss');
    sfx.bossIn();
  }
  if (game.boss && stepBoss(game.boss, player, game.shots, fx, out)) retireBoss();
  // Passes can finish the fight too, so the retirement has to be reachable
  // from either route rather than living inside the stomp branch.
  game.passes = stepPasses(world, game.passes, game.enemies, game.boss, fx, out);
  if (out.bossDown && game.boss) retireBoss();
  game.shots = stepShots(world, game.shots, player, fx);
  state.buckets += out.buckets;
  state.crowns += out.crowns;

  if (out.died) {
    const lives = state.lives - 1;
    state.lives = Math.max(0, lives);
    if (lives <= 0) { setScreen('over'); return; }
    respawn();
    return;
  }

  stepFx(fx);

  game.timeF--;
  state.time = Math.max(0, Math.ceil(game.timeF / 60));
  if (game.timeF <= 0 && !player.dead) { player.dead = 1; player.vy = -4; }

  state.pct = Math.min(100, Math.round(player.x / game.goalX * 100));
  world.updateCamera(player);

  if (player.x + player.w > game.goalX + 4) { sfx.win(); setScreen('win'); }
}

function draw() {
  renderer.tick++;
  renderer.begin();
  if (game.world) {
    const cam = game.world.cam;
    renderer.background(cam, game.leds);
    renderer.tiles(game.world);
    renderer.goal(game.goalX, cam);

    // Cull in screen space: anything outside the 320px viewport costs nothing.
    const onScreen = wx => wx - cam > -30 && wx - cam < VW + 30;
    for (const c of game.balls) if (!c.got && onScreen(c.x)) drawBall(renderer, Math.round(c.x - cam), Math.round(c.y));
    for (const b of game.crowns) if (!b.got && onScreen(b.x)) drawCrown(renderer, b, cam);
    for (const e of game.enemies) if (e.alive && onScreen(e.x)) drawEnemy(renderer, e, cam);
    for (const g of game.drops) if (onScreen(g.x)) drawDrop(renderer, g, cam);
    if (game.boss) drawBoss(renderer, game.boss, cam);
    for (const o of game.shots) drawShot(renderer, o, cam);
    for (const o of game.passes) drawPass(renderer, o, cam);
    drawRings(renderer, game.fx, cam);

    renderer.particles(game.fx, cam);
    drawPops(renderer, game.fx.pops, cam);
    if (auraVisible(game.player.power, renderer.tick)) drawAura(renderer, game.player, cam);
    renderer.hero(game.player, cam);
  }
  renderer.post();
  syncHud();
}

// The district under the player's feet. SPEC.zones is ascending, so the last
// one whose start column has been passed is the one you are standing in.
function zoneName(x) {
  const col = x / T;
  let name = SPEC.name;
  for (const [start, label] of SPEC.zones) if (col >= start) name = label;
  return name;
}

let lastHud = '';
function syncHud() {
  const s = game.state;
  const zone = game.player ? zoneName(game.player.x) : SPEC.zones[0][1];
  const key = `${s.buckets}|${s.crowns}|${s.passes}|${s.lives}|${s.time}|${s.pct}|${zone}`;
  if (key === lastHud) return;
  lastHud = key;
  dom.level.textContent = zone;
  dom.buckets.textContent = s.buckets;
  dom.crowns.textContent = s.crowns;
  dom.passes.textContent = s.passes;
  dom.lives.textContent = '● '.repeat(Math.max(0, s.lives)).trim() || '—';
  dom.time.textContent = String(s.time).padStart(3, '0');
  dom.progress.textContent = `Route to the Crown — ${s.pct}%`;
}

// ---- input ----

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  keys[k] = true;
  touch.noteKeyboard();
  if (k === 'p') togglePause();
  if (k === 'm') toggleMute();
  if (e.key === 'Enter' && game.screen !== 'play') start();
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

// Losing focus pauses rather than letting the run bleed out unattended. Held
// keys are dropped too, or the player comes back still walking.
function pauseOnBlur() {
  for (const k in keys) keys[k] = false;
  if (game.screen === 'play') { setScreen('pause'); loop.resync(); }
}
window.addEventListener('blur', pauseOnBlur);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseOnBlur(); });

// Snap the stage to a whole multiple of the 320x192 logical frame so pixels
// stay square; below one full frame wide, fall back to fluid width.
function fitStage() {
  const compact = document.documentElement.clientWidth < 520 || window.innerHeight < 480;

  let w;
  if (compact) {
    // Ask the browser what space is actually left rather than adding up the
    // chrome ourselves: the header wraps differently at every width, and an
    // arithmetic guess that is 40px out puts the canvas off the screen. The
    // wrapper's height does not depend on the stage width, so one pass settles.
    const fit = dom.stageFit.getBoundingClientRect();
    w = Math.max(200, Math.floor(Math.min(fit.width, fit.height * (VW / VH))));
  } else {
    const availW = document.documentElement.clientWidth - 2 * 16.8;
    const availH = window.innerHeight - 210;
    const k = Math.min(Math.floor(availW / VW), Math.floor(availH / VH), SCALE);
    const fluid = Math.floor(Math.min(availW, availH * (VW / VH)));
    w = k >= 1 ? VW * k : Math.max(200, fluid);
  }
  document.documentElement.style.setProperty('--stage-w', `${w}px`);

  // The end screens carry a lot of copy for a stage this small. CSS cannot
  // query the stage's own height (size containment would collapse it), so the
  // threshold is applied here instead: below ~300px tall the overlay tightens,
  // which is what keeps the closing line on screen without a scroll.
  dom.stage.classList.toggle('stage-short', w * (VH / VW) < 300);

  const portrait = window.innerHeight > window.innerWidth;
  dom.rotate.hidden = !(portrait && touch.isTouchLikely() && game.screen === 'play');
}
window.addEventListener('resize', fitStage);
fitStage();

function togglePause() {
  if (game.screen !== 'play' && game.screen !== 'pause') return;
  setScreen(game.screen === 'play' ? 'pause' : 'play');
  loop.resync();
}

function applyVolume(pct) {
  const v = Math.max(0, Math.min(100, pct)) / 100;
  setVolume(v);
  saveVolume(v);
}

function toggleMute() {
  const next = !music.isMuted();
  music.setMuted(next);
  saveMuted(next);
  dom.mute.textContent = next ? 'Music off' : 'Music on';
  dom.mute.setAttribute('aria-pressed', String(next));
}

for (const id of ['btn-start', 'btn-restart', 'btn-again']) el(id).addEventListener('click', start);
// Buttons keep focus after a click, which would make Space re-trigger them
// instead of jumping. Hand focus back to the page.
for (const [node, fn] of [[dom.mute, toggleMute], [dom.pause, togglePause]]) {
  node.addEventListener('click', () => { fn(); node.blur(); });
}
dom.vol.addEventListener('input', () => applyVolume(+dom.vol.value));
// Dragging the slider leaves it focused, where Space and the arrows would move
// the thumb instead of the player.
dom.vol.addEventListener('change', () => dom.vol.blur());

// ---- go ----

const loop = createLoop(() => { if (game.screen === 'play') step(); }, draw);
dom.pause.disabled = true;
const vol0 = loadVolume();
dom.vol.value = String(Math.round(vol0 * 100));
setVolume(vol0);
music.setMuted(loadMuted());
dom.mute.textContent = music.isMuted() ? 'Music off' : 'Music on';
dom.mute.setAttribute('aria-pressed', String(music.isMuted()));
showBests();
touch.init(keys);
touch.setPlaying(false);
loadLevel();
loop.start();

// Debug handle: inspect live game state from the console. `keys` is on it too,
// so the player can be driven from the console or a test harness —
// `charlotteMan.keys.d = true` walks him right.
game.keys = keys;
window.charlotteMan = game;
