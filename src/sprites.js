// Pixel art for enemies, pickups, projectiles and floating popups.
// Split out of render.js so both files stay small; every function takes the
// Renderer so it can reuse its px() helper and tick counter.

import { C } from './level.js';

export function drawEnemy(r, e, cam) {
  const ctx = r.ctx;
  const x = Math.round(e.x - cam), y = Math.round(e.y);

  if (e.kind === 'hornet') {
    // A hornet in team colours, patrolling the air over the route: striped
    // abdomen, a stinger it is not shy about, and wings beating too fast to
    // resolve. The bob is on top of the hover in stepEnemies, so it never
    // sits perfectly still.
    const bob = Math.sin(e.t * .07) * 1;
    const yy = Math.round(y + bob);
    const beat = Math.floor(r.tick / 2) % 2;      // wings, one frame apart
    const dir = e.vx > 0 ? 1 : -1;
    const fx0 = dir > 0 ? x + 9 : x + 2;          // front of the body

    ctx.fillStyle = 'rgba(0,166,160,.10)';        // the glow it carries
    ctx.fillRect(x - 2, yy - 2, 19, 17);

    // Wings: a long pair above the thorax, swapped between two positions.
    const wy = yy + (beat ? 0 : 1);
    r.px(x + 3, wy - 2, 4, 2, 'rgba(207,205,224,.55)');
    r.px(x + 8, wy - 3, 5, 2, 'rgba(207,205,224,.40)');
    r.px(x + 4, wy - 1, 8, 1, C.n400);

    // Abdomen, tapering away from the head, banded purple over teal.
    const ax = dir > 0 ? x + 1 : x + 6;
    r.px(ax, yy + 4, 8, 6, C.a600);
    r.px(ax, yy + 4, 8, 1, C.a500);
    r.px(ax + 1, yy + 9, 6, 1, C.a800);
    for (let i = 0; i < 3; i++) r.px(ax + 1 + i * 3, yy + 4, 2, 6, C.sec);
    r.px(ax + 1 + (dir > 0 ? 0 : 5), yy + 5, 2, 1, C.glow);

    // Stinger at the tail, pointing back the way it came.
    const sx = dir > 0 ? ax - 2 : ax + 8;
    r.px(sx, yy + 6, 2, 2, C.n300);
    r.px(dir > 0 ? sx - 1 : sx + 2, yy + 6, 1, 1, C.n100);

    // Thorax and head.
    r.px(fx0 - 1, yy + 3, 6, 6, C.a700);
    r.px(fx0 - 1, yy + 3, 6, 1, C.a500);
    r.px(fx0, yy + 2, 5, 5, C.a600);
    r.px(fx0, yy + 2, 5, 1, C.a400);

    // Antennae, and the eye it is watching you with.
    r.px(fx0 + (dir > 0 ? 3 : 1), yy, 1, 2, C.n800);
    r.px(fx0 + (dir > 0 ? 4 : 0), yy - 1, 1, 1, C.gold);
    r.px(fx0 + (dir > 0 ? 2 : 2), yy + 4, 2, 2, C.n100);
    r.px(fx0 + (dir > 0 ? 3 : 2), yy + 4, 1, 1, C.n900);

    // Legs, tucked under.
    r.px(fx0 - 1, yy + 9, 1, 2, C.a800);
    r.px(fx0 + 2, yy + 9, 1, 2, C.a800);
  } else {
    // A ref: striped shirt, cap, and a whistle he is far too keen on. The
    // quicker ones lean into the walk, which is the tell that they are quick.
    const quick = Math.abs(e.vx) > .7;
    const roll = Math.floor(e.t / (quick ? 6 : 10)) % 2;
    r.px(x + 3, y, 7, 3, C.stripeLo);             // cap
    r.px(x + 3, y, 7, 1, C.n700);
    r.px(x + (e.vx > 0 ? 9 : 2), y + 2, 2, 1, C.stripeLo);  // peak
    r.px(x + 3, y + 3, 7, 3, C.skin);             // face
    r.px(x + 3, y + 5, 7, 1, C.skinLo);
    r.px(x + (e.vx > 0 ? 7 : 4), y + 4, 1, 1, C.n900);      // eye
    r.px(x + 1, y + 6, 11, 6, C.stripe);          // striped shirt
    for (let i = 0; i < 4; i++) r.px(x + 2 + i * 3, y + 6, 1, 6, C.stripeLo);
    r.px(x + 1, y + 6, 11, 1, C.n500);
    r.px(x + (e.vx > 0 ? 0 : 12), y + 7, 1, 3, C.n300);     // raised arm
    const blow = Math.floor(e.t / (quick ? 12 : 20)) % 3 === 0;
    r.px(x + (e.vx > 0 ? 11 : 1), y + 7, 1, 2, C.gold);     // whistle
    if (blow) {
      r.px(x + (e.vx > 0 ? 12 : 0), y + 7, 1, 1, C.n100);
      r.px(x + (e.vx > 0 ? 13 : -1), y + 6, 1, 1, 'rgba(244,243,250,.5)');
    }
    r.px(x + 2, y + 12, 3, 2, C.stripeLo);        // legs
    r.px(x + 8, y + 12, 3, 2, C.stripeLo);
    r.px(x + (roll ? 2 : 8), y + 13, 3, 1, C.n100);         // stepping foot
  }
}

// The collectible: a tallboy can. Narrow, flat-topped and banded, so it can
// never be mistaken for the power-up pint — that one is wide, glass, and wears
// a head of foam. Shape carries the difference, not just colour.
export function drawCan(r, x, y) {
  y = y + Math.sin((r.tick + x) * .08) * 1.2;
  r.px(x + 1, y, 6, 1, C.n500);                   // lid rim
  r.px(x + 1, y + 1, 6, 1, C.n200);
  r.px(x + 2, y + 1, 3, 1, C.n100);               // light catching the lid
  r.px(x + 1, y + 2, 6, 1, C.n500);               // neck
  r.px(x + 1, y + 3, 6, 7, C.brew);               // body
  r.px(x + 1, y + 3, 1, 7, C.brewHi);             // lit edge
  r.px(x + 6, y + 3, 1, 7, C.brewLo);             // shaded edge
  r.px(x + 1, y + 5, 6, 3, C.a700);               // label band
  r.px(x + 1, y + 5, 6, 1, C.a500);
  r.px(x + 3, y + 6, 2, 1, C.goldHi);             // the pip on the label
  r.px(x + 1, y + 10, 6, 1, C.brewLo);            // base
}

export function drawCrown(r, b, cam) {
  const ctx = r.ctx;
  const x = Math.round(b.x - cam);
  const y = Math.round(b.y + Math.sin((r.tick + b.x) * .07) * 1.6);

  const g = ctx.createRadialGradient(x + 5, y + 5, 1, x + 5, y + 5, 12);
  g.addColorStop(0, 'rgba(242,193,78,.40)');
  g.addColorStop(1, 'rgba(242,193,78,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 6, y - 6, 22, 22);

  // Width oscillates to fake the crown turning on the spot.
  const w = Math.abs(Math.cos(r.tick * .05)) * 10 + 2;
  const ox = x + (12 - w) / 2;
  r.px(ox, y + 5, w, 5, C.gold);                  // band
  r.px(ox, y + 5, w, 1, C.goldHi);
  r.px(ox, y + 9, w, 1, C.goldLo);
  if (w > 6) {
    const step = w / 3;
    for (let i = 0; i < 3; i++) {
      const h = i === 1 ? 5 : 3;                  // taller centre point
      r.px(ox + i * step + step / 2 - 1, y + 5 - h, 2, h, C.gold);
      r.px(ox + i * step + step / 2 - 1, y + 5 - h, 2, 1, C.goldHi);
    }
    r.px(ox + 2, y + 7, 1, 1, C.a400);            // jewels
    r.px(ox + w - 3, y + 7, 1, 1, C.a400);
  }
}

export function drawBoss(r, B, cam) {
  const ctx = r.ctx;
  const x = Math.round(B.x - cam), y = Math.round(B.y);
  if (B.hit > 0 && Math.floor(r.tick / 3) % 2) return;   // flicker while invulnerable

  const g = ctx.createRadialGradient(x + 17, y + 13, 4, x + 17, y + 13, 46);
  g.addColorStop(0, 'rgba(0,166,160,.24)');
  g.addColorStop(1, 'rgba(0,166,160,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 28, y - 28, 90, 84);

  r.px(x + 6, y - 6, 3, 7, C.n800);               // rigging it hangs from
  r.px(x + 25, y - 6, 3, 7, C.n800);
  r.px(x + 4, y - 7, 26, 2, C.n700);

  r.px(x, y, 34, 24, C.n800);                     // cabinet
  r.px(x, y, 34, 1, C.n600);
  r.px(x + 2, y + 2, 30, 20, '#07211f');          // screen
  r.px(x + 2, y + 2, 30, 1, C.a900);

  const angry = B.hit > 0 ? C.n100 : (((r.tick / 12) | 0) % 4 ? C.a400 : C.a300);
  r.px(x + 6, y + 6, 7, 5, angry);
  r.px(x + 21, y + 6, 7, 5, angry);
  r.px(x + 6, y + 6, 7, 1, C.n100);
  r.px(x + 21, y + 6, 7, 1, C.n100);

  for (let i = 0; i < 9; i++) {                   // equaliser mouth
    const h = 1 + Math.abs(Math.sin(r.tick * .12 + i)) * 5;
    r.px(x + 5 + i * 3, y + 20 - h, 2, h, i % 2 ? C.gold : C.a500);
  }

  // A scanline sweeping the panel, so the screen reads as powered.
  ctx.fillStyle = 'rgba(143,240,234,.10)';
  ctx.fillRect(x + 2, y + 2 + ((r.tick * .7) % 20), 30, 2);

  const w = 34 * (B.hp / B.maxHp);
  r.px(x, y - 14, 34, 3, C.n900);
  r.px(x, y - 14, Math.max(0, w), 3, C.gold);
  ctx.font = '600 5px Inter, sans-serif';
  ctx.fillStyle = C.n400;
  ctx.fillText('JUMBOTRON MAX', x - 2, y - 17);
}

// What a hostile jumbotron fires: rolled-up t-shirts, at speed.
export function drawShot(r, o, cam) {
  const x = Math.round(o.x - cam), y = Math.round(o.y);
  r.ctx.fillStyle = 'rgba(242,193,78,.18)';
  r.ctx.fillRect(x - 2, y - 2, 9, 9);
  r.px(x, y, 5, 5, C.n100);
  r.px(x, y + 1, 5, 1, C.a500);
  r.px(x, y + 3, 5, 1, C.a500);
  r.px(x + 1, y + 1, 1, 3, C.n300);
}

const POP_TEXT = {
  crown: '+1 CROWN', plus: '+1', boss: 'JUMBOTRON DOWN — +5 CROWNS', tackled: 'TACKLED',
  brew: 'HOPPED UP!', timeout: '+1 TIMEOUT', passes: '+2 PASSES'
};
const POP_COLOR = { crown: C.gold, plus: C.n200, brew: C.brewHi, timeout: C.a300,
                    passes: C.ball };

export function drawPops(r, pops, cam) {
  for (const o of pops) {
    const x = o.x - cam;
    if (o.kind === 'can') { drawCan(r, Math.round(x), Math.round(o.y)); continue; }
    r.ctx.font = '600 7px Inter, sans-serif';
    r.ctx.fillStyle = POP_COLOR[o.kind] || C.a400;
    r.ctx.fillText(POP_TEXT[o.kind] || '', x, o.y);
  }
}

// A thrown football, spinning end over end. Four frames off o.spin is enough
// to read as rotation at this size — any more and it just looks like noise.
export function drawPass(r, o, cam) {
  const x = Math.round(o.x - cam), y = Math.round(o.y);
  const f = Math.floor(o.spin) % 4;
  r.px(x, y, 6, 4, C.ballLo);
  if (f === 0 || f === 2) {                       // broadside: laces showing
    r.px(x, y + 1, 6, 2, C.ball);
    r.px(x + 1, y, 4, 1, C.ball);
    r.px(x + 1, y + 3, 4, 1, C.ball);
    r.px(x + 2, y + 1, 2, 1, C.n100);             // laces
    r.px(x + 1, y + 1, 1, 1, C.n300);             // white band
    r.px(x + 4, y + 1, 1, 1, C.n300);
  } else {                                        // end on: a narrow spiral
    r.px(x + 1, y, 4, 4, C.ball);
    r.px(x + 2, y + 1, 2, 2, f === 1 ? C.ballLo : C.n300);
  }
}

// The shockwave a slam puts out: an expanding ring that thins as it goes.
export function drawRings(r, fx, cam) {
  const ctx = r.ctx;
  for (const o of fx.rings) {
    const a = Math.max(0, o.life / 20);
    const x = o.x - cam;
    ctx.strokeStyle = `rgba(242,193,78,${a * .85})`;
    ctx.lineWidth = 1 + a;
    ctx.beginPath();
    ctx.ellipse(x, o.y, o.r, Math.max(1, o.r * .36), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,227,155,${a * .5})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, o.y, o.r * .6, Math.max(1, o.r * .22), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
}
