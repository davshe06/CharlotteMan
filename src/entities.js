// Player simulation and the particle/popup effect pools.
// Enemies, boss and pickups arrive in later passes.

import { T, VH, C, SOLID, SPEC } from './level.js';
import { sfx } from './audio.js';

export const GRAVITY = 0.44;
export const MAX_FALL = 11;
const ACCEL = 0.42;
const FRICTION = 0.82;
const JUMP_IMPULSE = -7.6;
const JUMP_HOLD = -0.18;
const JUMP_HOLD_TICKS = 30;
const COYOTE_TICKS = 6;
const BUFFER_TICKS = 6;
const HAZARD_KICK = -6.6;   // pop clear of a sprinkler run when the helmet eats a hit

// The pass: a lazy spiral, not a bullet. Light gravity so it drops over
// distance and you have to lead a target rather than point at it.
const PASS_SPEED = 4.2;
const PASS_LIFT = -1.1;
const PASS_GRAVITY = 0.11;
const PASS_LIFE = 140;
export const THROW_COOLDOWN = 18;

// The dunk: straight down, hard, and committed — once it starts you cannot
// steer out of it, which is what makes it a decision rather than a free hit.
const DUNK_SPEED = 10;
export const DUNK_RADIUS = 32;

export function makePlayer() {
  return {
    x: 3 * T, y: 8 * T, w: 11, h: 16,
    vx: 0, vy: 0, onGround: false, face: 1, anim: 0,
    shield: 0, power: 0, dead: 0, invuln: 0, deathX: 3 * T,
    coyote: 0, buffer: 0, jumping: 0, jumpHeld: false,
    cool: 0, throwHeld: false, dunk: 0, dunkHeld: false
  };
}

export function makeFx() {
  return { parts: [], pops: [], rings: [] };
}

// The shockwave a dunk leaves on landing.
export function ring(fx, x, y) {
  fx.rings.push({ x, y, r: 3, life: 20 });
}

export function dust(fx, x, y, n) {
  for (let i = 0; i < n; i++) {
    fx.parts.push({ x, y, vx: (Math.random() - .5) * 1.2, vy: -Math.random() * .7,
                    life: 14 + Math.random() * 10, c: C.n700 });
  }
}

export function burst(fx, x, y, c) {
  for (let i = 0; i < 9; i++) {
    fx.parts.push({ x, y, vx: (Math.random() - .5) * 2.4, vy: -Math.random() * 2,
                    life: 16 + Math.random() * 12, c });
  }
}

export function stepFx(fx) {
  fx.parts = fx.parts.filter(o => { o.x += o.vx; o.y += o.vy; o.vy += .07; o.life--; return o.life > 0; });
  fx.pops  = fx.pops.filter(o => { o.y += o.vy; o.vy += .05; o.life--; return o.life > 0; });
  fx.rings = fx.rings.filter(o => { o.r += 2.4; o.life--; return o.life > 0; });
}

// Head-bump onto a tile. Crates pop a ball and convert to a spent crate;
// 30% of the time they also hand out a one-hit helmet.
export function bumpTile(world, fx, h, out) {
  if (h.t === 3) {
    world.grid[h.r][h.c] = 4;
    fx.pops.push({ x: h.c * T + 4, y: h.r * T - 6, vy: -1.5, life: 38, kind: 'ball' });
    burst(fx, h.c * T + 8, h.r * T + 2, C.a400);
    sfx.crate();
    out.buckets += 1;
    out.crate = { c: h.c, r: h.r };   // the caller decides what the crate yields
  } else if (h.t === 2) {
    sfx.bleacher();
    dust(fx, h.c * T + 8, h.r * T + T, 3);
  }
}

// One 60 Hz tick of player physics. `out` collects side effects the caller
// applies to game state (balls gained, death). Returns nothing.
export function stepPlayer(world, p, keys, fx, out) {
  if (p.dead) {
    p.vy += ACCEL;
    p.y += p.vy;
    if (p.y > 420) out.died = true;
    return;
  }

  const left   = keys['arrowleft'] || keys['a'];
  const right  = keys['arrowright'] || keys['d'];
  const jump   = keys[' '] || keys['arrowup'] || keys['w'];
  const sprint = keys['shift'] || keys['z'];
  const toss   = keys['f'] || keys['k'];
  const down   = keys['arrowdown'] || keys['s'];
  const max = sprint ? 3.4 : 2.3;

  if (p.cool > 0) p.cool--;

  if (left)  { p.vx -= ACCEL; p.face = -1; }
  if (right) { p.vx += ACCEL; p.face = 1; }
  if (!left && !right) p.vx *= FRICTION;
  p.vx = Math.max(-max, Math.min(max, p.vx));

  // Coyote time + input buffering, both edge-triggered. Testing onGround
  // directly drops jumps, because the flag flickers off for a frame while
  // walking over tile seams.
  if (world.grounded(p)) p.coyote = COYOTE_TICKS;
  else if (p.coyote > 0) p.coyote--;

  if (jump && !p.jumpHeld) p.buffer = BUFFER_TICKS;
  else if (p.buffer > 0) p.buffer--;
  p.jumpHeld = !!jump;

  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = JUMP_IMPULSE;
    p.jumping = JUMP_HOLD_TICKS;
    p.coyote = 0; p.buffer = 0;
    dust(fx, p.x + p.w / 2, p.y + p.h, 3);
    sfx.jump();
  }
  if (!jump) p.jumping = 0;                       // release cuts the jump short
  if (p.jumping > 0) { p.jumping--; p.vy += JUMP_HOLD; }

  // Throwing is edge-triggered, like the jump: holding the key down would
  // empty the whole bag in a third of a second. The caller decides whether
  // there is a ball to throw, so this only reports the intent.
  if (toss && !p.throwHeld && p.cool <= 0) out.wantThrow = true;
  p.throwHeld = !!toss;

  // The dunk: airborne only, once per jump, and it cancels the rise. Clearing
  // p.jumping matters — without it the hold would keep fighting the slam.
  if (down && !p.dunkHeld && !p.onGround && !p.dunk) {
    p.dunk = 1;
    p.vy = DUNK_SPEED;
    p.vx *= .3;
    p.jumping = 0;
    sfx.dunk();
  }
  p.dunkHeld = !!down;

  p.vy = Math.min(p.vy + GRAVITY, MAX_FALL);
  if (p.dunk) p.vy = Math.max(p.vy, DUNK_SPEED);   // committed, all the way down
  p.hitWall = false;

  world.moveX(p, p.vx);
  world.moveY(p, p.vy, {
    onLand: (o, dy) => {
      if (dy > 4) dust(fx, o.x + o.w / 2, o.y + o.h, 4);
      // The caller owns the enemy list, so report the impact rather than
      // reaching for it from here.
      if (p.dunk) { out.dunked = { x: o.x + o.w / 2, y: o.y + o.h }; p.dunk = 0; }
    },
    onHead: h => bumpTile(world, fx, h, out)
  });

  if (Math.abs(p.vx) > .2 && p.onGround) p.anim += Math.abs(p.vx) * .16;
  else p.anim = 0;

  if (p.invuln > 0) p.invuln--;
  if (p.power > 0) p.power--;
  for (const h of world.hits(p, false)) if (h.t === 6) hurt(p, fx, 'hazard');
  if (p.y > VH + 60) { p.dead = 1; p.vy = 0; p.deathX = p.x; }
}

// One hit: the helmet absorbs it and grants brief invulnerability, otherwise
// the run ends and the death arc plays out in stepPlayer.
// source: 'enemy' (absorbed while hopped up), 'hazard' (field sprinklers) or 'fall'.
export function hurt(p, fx, source = 'fall') {
  if (p.invuln > 0 || p.dead) return;

  if (source === 'enemy' && p.power > 0) {
    p.power = 0; p.invuln = 40;
    burst(fx, p.x + 5, p.y + 6, C.n300);
    sfx.discharge();
    return;
  }

  if (p.shield) {
    p.shield = 0; p.invuln = 80;
    // A grounded body occupies the same row the sprinklers sit in, so
    // absorbing the hit is not enough — without a hop clear, invulnerability
    // just defers the death by 80 ticks. Launch them out of the run instead.
    if (source === 'hazard') { p.vy = HAZARD_KICK; p.jumping = 0; }
    burst(fx, p.x + 5, p.y + 6, C.a300);
    sfx.guard();
    return;
  }

  p.dead = 1; p.vy = -6; p.deathX = p.x; p.dunk = 0;
  sfx.death();
}

// ---- enemies ----

export function makeEnemies(spec) {
  return spec.enemies.map(([x, kind]) => {
    const air = kind === 'hornet';
    return {
      x: x * T, y: air ? 6 * T : 9 * T,
      w: air ? 15 : 13, h: air ? 13 : 14,
      // Refs come at two paces. Keying it off the spawn column rather than
      // Math.random keeps a given level laid out the same way every run,
      // which is what makes a stretch learnable.
      vx: air ? -.45 : (x % 3 === 0 ? -.85 : -.5), vy: 0,
      kind, alive: true, t: Math.random() * 90, home: 6 * T
    };
  });
}

function overlaps(p, e, inset) {
  return p.x < e.x + e.w - inset && p.x + p.w - inset > e.x
      && p.y < e.y + e.h && p.y + p.h > e.y;
}

export function stepEnemies(world, enemies, p, fx) {
  for (const e of enemies) {
    // Enemies far off-screen are frozen, so the level doesn't simulate itself
    // to pieces before the player ever sees it.
    if (!e.alive || Math.abs(e.x - p.x) > 340) continue;
    e.t++;

    if (e.kind === 'hornet') {
      e.y = e.home + Math.sin(e.t * .045) * 22;   // ignores gravity, hovers
      const dir = p.x > e.x ? 1 : -1;
      e.vx += dir * .012;
      e.vx = Math.max(-.9, Math.min(.9, e.vx));
      e.x += e.vx;
    } else {
      e.vy = Math.min(e.vy + GRAVITY, 9);
      e.hitWall = false;
      world.moveX(e, e.vx);
      world.moveY(e, e.vy);
      // Turn at walls, and at ledges: probe the floor just past the leading edge.
      const ahead = e.x + (e.vx > 0 ? e.w + 2 : -2);
      if (e.hitWall || (world.grounded(e) && !SOLID(world.tileAt(ahead, e.y + e.h + 4)))) e.vx *= -1;
      if (e.y > VH + 40) { e.alive = false; continue; }
    }

    if (p.dead || !overlaps(p, e, 2)) continue;
    const stomped = (p.vy > 1.2 && p.y + p.h - p.vy <= e.y + 7) || p.dunk;
    if (stomped || p.power > 0) {
      e.alive = false;
      // Ploughing through hopped up does not bounce, and neither does a dunk —
      // a slam that pops you back up is not a slam.
      if (stomped && !p.dunk) p.vy = -5.6;
      fx.pops.push({ x: e.x, y: e.y, vy: -1, life: 30, kind: 'tackled' });
      burst(fx, e.x + 6, e.y + 6, p.power > 0 ? C.n100 : C.a400);
      sfx.stomp();
    } else {
      hurt(p, fx, 'enemy');
    }
  }
}

// ---- pickups ----

export function makePickups(spec) {
  const balls = [];
  spec.balls.forEach(([x, y, n]) => {
    for (let k = 0; k < n; k++) balls.push({ x: (x + k) * T + 4, y: y * T + 4, got: false });
  });
  const crowns = spec.crowns.map(([x, y]) => ({ x: x * T + 3, y: y * T + 3, got: false }));
  return { balls, crowns };
}

export function stepPickups(p, balls, crowns, fx, out) {
  for (const c of balls) {
    if (c.got || !(p.x < c.x + 10 && p.x + p.w > c.x && p.y < c.y + 12 && p.y + p.h > c.y)) continue;
    c.got = true;
    out.buckets += 1;
    fx.pops.push({ x: c.x, y: c.y, vy: -1.4, life: 26, kind: 'plus' });
    sfx.ball();
  }
  for (const b of crowns) {
    if (b.got || !(p.x < b.x + 12 && p.x + p.w > b.x && p.y < b.y + 12 && p.y + p.h > b.y)) continue;
    b.got = true;
    out.crowns += 1;
    burst(fx, b.x + 5, b.y + 5, C.a300);
    fx.pops.push({ x: b.x - 4, y: b.y, vy: -1.2, life: 34, kind: 'crown' });
    sfx.crown();
  }
}

// ---- boss: Jumbotron Max ----

// The arena is the flat ground between where the Jumbotron wakes and the
// turnstile it guards. Deriving it from the level data means redrawing the
// level cannot leave the boss patrolling a stretch of ground that moved.
export const BOSS_MIN_X = (SPEC.bossAt + 2) * T;
export const BOSS_MAX_X = (SPEC.gate - 4) * T;

export function makeBoss() {
  return { x: BOSS_MAX_X, y: 4 * T, home: 4 * T, w: 34, h: 26,
           hp: 4, maxHp: 4, t: 0, hit: 0, fire: 90 };
}

// Returns true once the boss dies, so the caller can clear the gate.
// One point of damage, from a stomp or from a thrown pass. Returns true when
// that was the last one, so either caller can retire the fight.
export function damageBoss(B, fx, out) {
  B.hp--;
  B.hit = 46;                                     // i-frames + flicker between hits
  burst(fx, B.x + 17, B.y + 6, C.a300);
  sfx.bossHit();
  if (B.hp > 0) return false;
  for (let i = 0; i < 3; i++) burst(fx, B.x + 8 + i * 10, B.y + 10, C.a400);
  fx.pops.push({ x: B.x + 2, y: B.y, vy: -.8, life: 90, kind: 'boss' });
  sfx.bossDown();
  out.crowns += 5;
  return true;
}

export function stepBoss(B, p, shots, fx, out) {
  B.t++;

  // Every hit taken raises "rage", which speeds the hover, the chase and the
  // fire rate together — the fight tightens as its HP drops.
  const rage = (B.maxHp - B.hp) * .25;
  B.y = B.home + Math.sin(B.t * (.03 + rage * .012)) * 26;
  const dir = (p.x - 10) > B.x ? 1 : -1;
  B.x += dir * (.34 + rage * .34);
  B.x = Math.max(BOSS_MIN_X, Math.min(BOSS_MAX_X, B.x));

  if (B.hit > 0) B.hit--;

  B.fire--;
  if (B.fire <= 0) {
    B.fire = Math.max(38, 96 - (B.maxHp - B.hp) * 16);
    const n = 1 + (B.maxHp - B.hp > 1 ? 1 : 0);   // second bolt past half health
    for (let i = 0; i < n; i++) {
      const dx = p.x + 5 - (B.x + 17), dy = p.y + 6 - (B.y + 20);
      const d = Math.max(1, Math.hypot(dx, dy));
      shots.push({ x: B.x + 16, y: B.y + 20,
                   vx: dx / d * 1.5, vy: dy / d * 1.5 + (i - .5) * .35, life: 190 });
    }
    sfx.bossFire();
  }

  if (p.dead) return false;
  const touching = p.x < B.x + B.w - 3 && p.x + p.w - 3 > B.x
                && p.y < B.y + B.h && p.y + p.h > B.y;
  if (!touching) return false;

  if (p.vy > 1 && p.y + p.h - p.vy <= B.y + 10 && B.hit === 0) {
    p.vy = -6.4;
    if (damageBoss(B, fx, out)) return true;
  } else if (B.hit === 0) {
    hurt(p, fx, 'enemy');
  }
  return false;
}

// Shirts die on contact with the player, on hitting anything solid, or on age.
// A pass leaves the hand Charlotte Man is facing with, spins, and arcs.
export function makePass(p) {
  p.cool = THROW_COOLDOWN;
  return {
    x: p.x + (p.face > 0 ? p.w : -4), y: p.y + 5,
    vx: p.face * PASS_SPEED + p.vx * .4,
    vy: PASS_LIFT + p.vy * .25,
    spin: 0, life: PASS_LIFE
  };
}

// Passes travel, arc, bounce once off the ground and die on a wall. They kill
// walkers and hornets outright and take a point off the Jumbotron, which is
// what makes the bag worth hoarding for the boss.
export function stepPasses(world, passes, enemies, boss, fx, out) {
  return passes.filter(o => {
    o.x += o.vx;
    o.y += o.vy;
    o.vy = Math.min(o.vy + PASS_GRAVITY, 5);
    o.spin += Math.abs(o.vx) * .09;
    o.life--;

    for (const e of enemies) {
      if (!e.alive) continue;
      if (o.x + 5 > e.x && o.x < e.x + e.w && o.y + 4 > e.y && o.y < e.y + e.h) {
        e.alive = false;
        burst(fx, e.x + e.w / 2, e.y + 4, C.a300);
        fx.pops.push({ x: e.x, y: e.y - 2, vy: -.9, life: 54, kind: 'tackled' });
        sfx.stomp();
        return false;
      }
    }

    if (boss && o.x + 5 > boss.x && o.x < boss.x + boss.w
             && o.y + 4 > boss.y && o.y < boss.y + boss.h && boss.hit === 0) {
      if (damageBoss(boss, fx, out)) out.bossDown = true;
      return false;
    }

    // One bounce: a pass that skitters along the turf for ever would clear the
    // whole level from a standing start.
    if (SOLID(world.tileAt(o.x + 2, o.y + 5)) && o.vy > 0) {
      if (o.bounced) return false;
      o.bounced = true;
      o.y -= 2; o.vy = -2.2; o.vx *= .72;
      dust(fx, o.x + 2, o.y + 5, 2);
    }
    if (SOLID(world.tileAt(o.x + (o.vx > 0 ? 5 : 0), o.y + 2))) {
      dust(fx, o.x + 2, o.y + 2, 2);
      return false;
    }
    return o.life > 0 && o.y < VH + 20;
  });
}

export function stepShots(world, shots, p, fx) {
  return shots.filter(o => {
    o.x += o.vx; o.y += o.vy; o.life--;
    if (!p.dead && p.x < o.x + 5 && p.x + p.w > o.x && p.y < o.y + 5 && p.y + p.h > o.y) {
      hurt(p, fx, 'enemy');
      return false;
    }
    return o.life > 0 && !SOLID(world.tileAt(o.x + 2, o.y + 2));
  });
}

// The turnstile is a solid column until the boss falls, then the way opens.
export function openGate(world, gate) {
  for (let r = 0; r <= 9; r++) world.grid[r][gate] = 0;
}
