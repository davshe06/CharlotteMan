// Crate drops: the flaming basketball that sets Charlotte Man ON FIRE, and
// the spare timeout.
//
// A quarter of equipment crates release each. Both pop out of the crate, land,
// then roll — turning at walls but NOT at ledges, so a slow player can watch
// one drop down a gap and lose it.

import { T, VH, C } from './level.js';
import { GRAVITY, burst } from './entities.js';
import { sfx } from './audio.js';

export const FIRE_CHANCE = 0.25;      // and the same again for a spare timeout
export const LIFE_CHANCE = 0.25;
export const POWER_TICKS = 30 * 60;   // 30 seconds on the fixed 60 Hz clock
export const POWER_WARN = 3 * 60;     // the fire gutters over the last 3 seconds

const WALK = 0.8;
const POP = -2.6;

export function makeDrop(kind, col, row) {
  const w = kind === 'life' ? 13 : 14;
  return {
    kind, x: col * T + 1, y: row * T - 14, w, h: 12,
    vx: WALK, vy: POP, onGround: false, hitWall: false, t: 0
  };
}

// Returns the surviving drops; sets out.power or out.life when one is caught.
export function stepDrops(world, drops, p, fx, out) {
  return drops.filter(g => {
    g.t++;
    g.vy = Math.min(g.vy + GRAVITY, 9);

    // moveX zeroes vx when it stops the box, so remember the heading first and
    // restore the roll afterwards — reversed if a wall got in the way.
    const dir = Math.sign(g.vx) || 1;
    g.hitWall = false;
    world.moveX(g, g.vx);
    world.moveY(g, g.vy);
    g.vx = (g.hitWall ? -dir : dir) * WALK;

    if (g.y > VH + 40) return false;                 // lost down a gap

    if (!p.dead && p.x < g.x + g.w && p.x + p.w > g.x && p.y < g.y + g.h && p.y + p.h > g.y) {
      const life = g.kind === 'life';
      out[life ? 'life' : 'power'] = true;
      burst(fx, g.x + 7, g.y + 6, life ? C.a300 : C.gold);
      burst(fx, g.x + 7, g.y + 6, life ? C.n100 : C.ball);
      fx.pops.push({ x: g.x - 10, y: g.y, vy: -1.1, life: 60,
                     kind: life ? 'timeout' : 'onfire' });
      if (life) sfx.life(); else sfx.onFire();
      return false;
    }
    return true;
  });
}

// True while the fire should be painted: solid at first, guttering as the
// charge runs out so the player gets a warning before it drops.
export function auraVisible(power, tick) {
  if (power <= 0) return false;
  if (power > POWER_WARN) return true;
  return Math.floor(tick / 4) % 2 === 0;
}

export function drawAura(r, p, cam) {
  const ctx = r.ctx;
  const x = Math.round(p.x - cam), y = Math.round(p.y);
  const pulse = (Math.sin(r.tick * .18) + 1) / 2;

  const g = ctx.createRadialGradient(x + 5, y + 8, 2, x + 5, y + 8, 22 + pulse * 6);
  g.addColorStop(0, 'rgba(242,193,78,.40)');
  g.addColorStop(.55, 'rgba(210,116,46,.22)');
  g.addColorStop(1, 'rgba(210,116,46,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 20, y - 20, p.w + 40, p.h + 40);

  ctx.fillStyle = pulse > .5 ? 'rgba(255,227,155,.22)' : 'rgba(242,193,78,.15)';
  ctx.fillRect(x - 2, y - 2, p.w + 4, p.h + 4);

  // Flame tongues off the shoulders, each on its own phase so the fire
  // flickers rather than pulsing as one block.
  for (let i = 0; i < 5; i++) {
    const h = 3 + Math.abs(Math.sin(r.tick * .22 + i * 1.7)) * 4;
    r.px(x - 1 + i * 3, y - h, 2, h, i % 2 ? C.gold : C.ball);
    r.px(x - 1 + i * 3, y - h, 2, 1, C.goldHi);
  }

  // Embers orbiting, so the charge reads even against a bright tile.
  for (let i = 0; i < 4; i++) {
    const a = r.tick * .09 + i * (Math.PI / 2);
    r.px(x + 5 + Math.cos(a) * 11, y + 8 + Math.sin(a) * 12, 1, 1, C.goldHi);
  }
}

export function drawDrop(r, g, cam) {
  if (g.kind === 'life') drawTimeout(r, g, cam);
  else drawFire(r, g, cam);
}

// A spare timeout, as a ticket stub.
function drawTimeout(r, g, cam) {
  const ctx = r.ctx;
  const x = Math.round(g.x - cam);
  const y = Math.round(g.y + Math.sin(g.t * .12) * .8);
  const pulse = (Math.sin(r.tick * .16) + 1) / 2;

  const glow = ctx.createRadialGradient(x + 6, y + 6, 2, x + 6, y + 6, 17 + pulse * 4);
  glow.addColorStop(0, 'rgba(143,240,234,.34)');
  glow.addColorStop(1, 'rgba(143,240,234,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 12, y - 12, g.w + 24, g.h + 24);

  ctx.fillStyle = 'rgba(18,13,40,.35)';
  ctx.fillRect(x, y + g.h - 1, g.w, 2);

  r.px(x, y + 1, 13, 10, C.n100);              // stub
  r.px(x, y + 1, 13, 1, C.a300);
  r.px(x, y + 10, 13, 1, C.n400);
  for (let i = 0; i < 5; i++) r.px(x + 9, y + 2 + i * 2, 1, 1, C.n400);   // perforation
  r.px(x + 1, y + 3, 6, 1, C.a600);            // printed lines
  r.px(x + 1, y + 5, 4, 1, C.n500);
  r.px(x + 1, y + 7, 6, 1, C.n500);
  const dot = pulse > .45 ? C.a300 : C.a600;
  r.px(x + 10, y + 4, 2, 3, dot);              // the admit-one pip
  r.px(x + 10, y + 8, 2, 1, C.a700);
}

// The flaming basketball.
function drawFire(r, g, cam) {
  const ctx = r.ctx;
  const x = Math.round(g.x - cam);
  const y = Math.round(g.y + Math.sin(g.t * .12) * .8);

  const glow = ctx.createRadialGradient(x + 7, y + 6, 2, x + 7, y + 6, 20);
  glow.addColorStop(0, 'rgba(242,193,78,.40)');
  glow.addColorStop(1, 'rgba(210,116,46,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 12, y - 12, g.w + 24, g.h + 24);

  ctx.fillStyle = 'rgba(18,13,40,.35)';
  ctx.fillRect(x, y + g.h - 1, g.w, 2);

  for (let i = 0; i < 5; i++) {                // flames first, ball sits in them
    const h = 3 + Math.abs(Math.sin(r.tick * .25 + i * 1.5)) * 5;
    r.px(x + 1 + i * 3, y - h + 1, 2, h, i % 2 ? C.ball : C.gold);
    r.px(x + 1 + i * 3, y - h + 1, 2, 1, C.goldHi);
  }

  r.px(x + 3, y + 1, 7, 1, C.ball);
  r.px(x + 2, y + 2, 9, 1, C.ball);
  r.px(x + 1, y + 3, 11, 6, C.ball);
  r.px(x + 2, y + 9, 9, 1, C.ballLo);
  r.px(x + 3, y + 10, 7, 1, C.ballLo);
  r.px(x + 3, y + 2, 3, 1, '#e8995c');
  r.px(x + 6, y + 1, 1, 10, C.ballLo);         // seams
  r.px(x + 1, y + 5, 11, 1, C.ballLo);
}
