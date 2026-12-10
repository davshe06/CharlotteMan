// Pixel art for enemies, pickups, projectiles and floating popups.
// Split out of render.js so both files stay small; every function takes the
// Renderer so it can reuse its px() helper and tick counter.

import { C } from './level.js';

export function drawEnemy(r, e, cam) {
  const ctx = r.ctx;
  const x = Math.round(e.x - cam), y = Math.round(e.y);

  if (e.kind === 'rival') {
    // A rival blocker in a dark away kit, shoulders rolling as he walks.
    const roll = Math.floor(e.t / 9) % 2;
    r.px(x + 2, y, 9, 5, C.n800);                 // helmet
    r.px(x + 2, y, 9, 1, C.n700);
    r.px(x + (e.vx > 0 ? 10 : 1), y + 2, 2, 3, C.goldLo);   // facemask
    r.px(x + (e.vx > 0 ? 10 : 2), y + 3, 1, 1, C.gold);
    r.px(x + 1, y + 5, 11, 6, C.n900);            // jersey
    r.px(x + 1, y + 5, 11, 1, C.n700);
    r.px(x + 0, y + 6, 1, 3, C.n800);             // shoulder pads
    r.px(x + 12, y + 6, 1, 3, C.n800);
    r.px(x + 5, y + 7, 3, 3, C.n500);             // number
    r.px(x + 2, y + 11, 3, 3, C.stripeLo);        // legs
    r.px(x + 8, y + 11, 3, 3, C.stripeLo);
    r.px(x + (roll ? 2 : 8), y + 13, 3, 1, C.n100);
  } else if (e.kind === 'ref') {
    // Striped shirt, cap, and a whistle he is far too keen on.
    r.px(x + 3, y, 7, 3, C.stripeLo);             // cap
    r.px(x + (e.vx > 0 ? 9 : 2), y + 2, 2, 1, C.stripeLo);  // peak
    r.px(x + 3, y + 3, 7, 3, C.skin);
    r.px(x + (e.vx > 0 ? 7 : 4), y + 4, 1, 1, C.n900);
    r.px(x + 1, y + 6, 11, 6, C.stripe);          // striped shirt
    for (let i = 0; i < 4; i++) r.px(x + 2 + i * 3, y + 6, 1, 6, C.stripeLo);
    r.px(x + 1, y + 6, 11, 1, C.n500);
    const blow = Math.floor(e.t / 20) % 3 === 0;  // whistle, intermittently
    r.px(x + (e.vx > 0 ? 11 : 1), y + 7, 1, 2, C.gold);
    if (blow) r.px(x + (e.vx > 0 ? 12 : 0), y + 7, 1, 1, C.n100);
    r.px(x + 2, y + 12, 3, 2, C.stripeLo);
    r.px(x + 8, y + 12, 3, 2, C.stripeLo);
  } else {
    // Blimp cam: envelope, tail fins and a gimballed lens that catches light.
    const glow = ((r.tick / 14 + e.x) | 0) % 3 ? C.a400 : C.a300;
    const bob = Math.sin(e.t * .07) * 1;
    const yy = Math.round(y + bob);

    ctx.fillStyle = 'rgba(0,166,160,.10)';
    ctx.fillRect(x - 3, yy - 3, 21, 17);

    r.px(x + 2, yy, 11, 1, C.n300);               // envelope
    r.px(x + 1, yy + 1, 13, 1, C.n200);
    r.px(x, yy + 2, 15, 4, C.n100);
    r.px(x + 1, yy + 6, 13, 1, C.n300);
    r.px(x + 2, yy + 7, 11, 1, C.n400);
    r.px(x + 3, yy + 2, 9, 1, C.a300);            // livery band
    r.px(x + 3, yy + 4, 9, 1, C.a600);
    r.px(x + (e.vx > 0 ? 0 : 13), yy + 1, 2, 2, C.a500);    // tail fins
    r.px(x + (e.vx > 0 ? 0 : 13), yy + 5, 2, 2, C.a500);

    r.px(x + 5, yy + 8, 5, 4, C.n800);            // camera pod
    r.px(x + 5, yy + 8, 5, 1, C.n600);
    r.px(x + 6, yy + 9, 3, 3, glow);              // lens
    r.px(x + 7, yy + 10, 1, 1, C.n100);
  }
}

export function drawBall(r, x, y) {
  y = y + Math.sin((r.tick + x) * .08) * 1.2;
  r.px(x + 2, y, 5, 1, C.ball);
  r.px(x + 1, y + 1, 7, 1, C.ball);
  r.px(x, y + 2, 9, 5, C.ball);
  r.px(x + 1, y + 7, 7, 1, C.ballLo);
  r.px(x + 2, y + 8, 5, 1, C.ballLo);
  r.px(x + 2, y + 1, 3, 1, '#e8995c');            // highlight
  r.px(x + 4, y, 1, 9, C.ballLo);                 // seams
  r.px(x, y + 4, 9, 1, C.ballLo);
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
  onfire: 'ON FIRE!', timeout: '+1 TIMEOUT'
};
const POP_COLOR = { crown: C.gold, plus: C.n200, onfire: C.ball, timeout: C.a300 };

export function drawPops(r, pops, cam) {
  for (const o of pops) {
    const x = o.x - cam;
    if (o.kind === 'ball') { drawBall(r, Math.round(x), Math.round(o.y)); continue; }
    r.ctx.font = '600 7px Inter, sans-serif';
    r.ctx.fillStyle = POP_COLOR[o.kind] || C.a400;
    r.ctx.fillText(POP_TEXT[o.kind] || '', x, o.y);
  }
}
