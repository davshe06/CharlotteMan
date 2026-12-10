// Crate drops: the craft beer that gets Charlotte Man HOPPED UP, and the
// spare timeout.
//
// A quarter of equipment crates release each. Both pop out of the crate, land,
// then roll — turning at walls and at sprinklers, but NOT at ledges, so a slow
// player can watch one drop down a gap and lose it.

import { T, VH, C } from './level.js';
import { GRAVITY, burst } from './entities.js';
import { sfx } from './audio.js';

export const BREW_CHANCE = 0.25;      // and the same again for a spare timeout
export const LIFE_CHANCE = 0.25;
export const POWER_TICKS = 30 * 60;   // 30 seconds on the fixed 60 Hz clock
export const POWER_WARN = 3 * 60;     // the head goes flat over the last 3 seconds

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

    // Sprinklers turn a drop back the way it came, as a wall does. Hazard
    // tiles are not solid, so without this a power-up rolls straight through
    // a run and the only way to catch it is to stand in the water, which is
    // not a choice but a toll. Turning it back toward the player is also the
    // kinder outcome: they are usually behind it, chasing.
    //
    // The "not already over one" half matters. Reversing on contact alone
    // makes a drop that has landed inside a run flip every tick and jitter on
    // the spot for ever, which is worse than rolling through; this lets one
    // that is already in the water carry on out of it.
    const probeY = g.y + g.h - 3;
    const ahead = world.tileAt(dir > 0 ? g.x + g.w + 1 : g.x - 1, probeY) === 6;
    const inside = world.tileAt(g.x + g.w / 2, probeY) === 6;

    g.vx = (g.hitWall || (ahead && !inside) ? -dir : dir) * WALK;

    if (g.y > VH + 40) return false;                 // lost down a gap

    if (!p.dead && p.x < g.x + g.w && p.x + p.w > g.x && p.y < g.y + g.h && p.y + p.h > g.y) {
      const life = g.kind === 'life';
      out[life ? 'life' : 'power'] = true;
      burst(fx, g.x + 7, g.y + 6, life ? C.a300 : C.gold);
      burst(fx, g.x + 7, g.y + 6, life ? C.n100 : C.ball);
      fx.pops.push({ x: g.x - 10, y: g.y, vy: -1.1, life: 60,
                     kind: life ? 'timeout' : 'brew' });
      if (life) sfx.life(); else sfx.brew();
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
  g.addColorStop(0, 'rgba(255,200,96,.42)');
  g.addColorStop(.55, 'rgba(232,163,58,.22)');
  g.addColorStop(1, 'rgba(169,103,26,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 20, y - 20, p.w + 40, p.h + 40);

  ctx.fillStyle = pulse > .5 ? 'rgba(255,227,155,.22)' : 'rgba(242,193,78,.15)';
  ctx.fillRect(x - 2, y - 2, p.w + 4, p.h + 4);

  // A head of foam riding above the shoulders, each blob on its own phase so
  // it churns rather than pulsing as one block.
  for (let i = 0; i < 5; i++) {
    const h = 1 + Math.abs(Math.sin(r.tick * .2 + i * 1.7)) * 2;
    // Sit it ON the head rather than above it — floating clear of him, a band
    // this wide stops reading as froth and starts reading as a hat.
    r.px(x - 1 + i * 3, y - h, 3, h + 1, i % 2 ? C.foam : C.foamLo);
    r.px(x - 1 + i * 3, y - h, 3, 1, '#ffffff');
  }

  // Bubbles rising around him, so the charge reads even against a bright tile.
  for (let i = 0; i < 5; i++) {
    const t = (r.tick * .6 + i * 13) % 34;
    const bx = x + 1 + ((i * 7) % 11) + Math.sin(r.tick * .08 + i) * 1.5;
    r.px(bx, y + p.h - t * .6, 1, 1, t > 24 ? C.foamLo : C.foam);
  }
}

export function drawDrop(r, g, cam) {
  if (g.kind === 'life') drawTimeout(r, g, cam);
  else drawBrew(r, g, cam);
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

// A craft beer: amber in the glass, a head that spills over the rim, and
// bubbles going up. Drawn tall and narrow on purpose — the old pickup was a
// flaming basketball, which at this size is just another basketball, and the
// whole point of a power-up is that you can tell it apart at a glance.
function drawBrew(r, g, cam) {
  const ctx = r.ctx;
  const x = Math.round(g.x - cam);
  const y = Math.round(g.y + Math.sin(g.t * .12) * .8);

  // A pulse, which the collectible cans never have: at a glance the moving
  // halo is what says "this one is the power-up".
  const pulse = (Math.sin(r.tick * .15) + 1) / 2;
  const glow = ctx.createRadialGradient(x + 7, y + 5, 2, x + 7, y + 5, 18 + pulse * 7);
  glow.addColorStop(0, `rgba(255,200,96,${.40 + pulse * .18})`);
  glow.addColorStop(.6, 'rgba(232,163,58,.18)');
  glow.addColorStop(1, 'rgba(169,103,26,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 14, y - 16, g.w + 28, g.h + 30);

  ctx.fillStyle = 'rgba(18,13,40,.35)';
  ctx.fillRect(x + 1, y + g.h - 1, g.w - 2, 2);

  // The head, piled high and spilling over the rim. It is deliberately
  // oversized: the foam is the single feature no can has, so the taller it
  // stands the less the two can be confused at speed.
  r.px(x + 5, y - 5, 5, 1, C.foam);
  r.px(x + 3, y - 4, 8, 1, C.foam);
  r.px(x + 2, y - 3, 10, 2, C.foam);
  r.px(x + 1, y - 1, 11, 3, C.foam);
  r.px(x + 2, y - 3, 7, 1, '#ffffff');
  r.px(x + 3, y - 1, 5, 1, '#ffffff');
  r.px(x, y, 1, 2, C.foamLo);                  // a dribble down the side
  r.px(x + 1, y + 2, 11, 1, C.foamLo);

  // The beer, tapering in at the base like a shaker pint.
  r.px(x + 1, y + 3, 11, 7, C.brew);
  r.px(x + 2, y + 10, 9, 1, C.brewLo);
  r.px(x + 1, y + 3, 1, 7, C.brewHi);          // lit edge
  r.px(x + 11, y + 3, 1, 7, C.brewLo);         // shaded edge
  r.px(x + 2, y + 4, 1, 4, 'rgba(255,255,255,.5)');   // glint down the glass

  // Bubbles climbing, each on its own phase.
  for (let i = 0; i < 3; i++) {
    const by = y + 9 - ((r.tick / 5 + i * 4) % 7 | 0);
    r.px(x + 4 + i * 3, by, 1, 1, C.foam);
  }

  // A plain label band — a craft beer, nobody's in particular.
  r.px(x + 3, y + 6, 7, 3, C.a700);
  r.px(x + 3, y + 6, 7, 1, C.a500);
  r.px(x + 5, y + 7, 3, 1, C.goldHi);

  r.px(x + 2, y + 11, 9, 1, C.n400);           // the foot of the glass
}
