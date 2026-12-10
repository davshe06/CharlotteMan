// All canvas drawing: parallax uptown skyline, tiles, the trophy, the hero,
// particles and the post-process pass. Sprite art for enemies and the boss
// lives in sprites.js so both files stay small.

import { T, VW, VH, SCALE, ROWS, C } from './level.js';

const W = VW * SCALE, H = VH * SCALE;

export function makeLeds(spec) {
  return Array.from({ length: 90 }, () => ({
    x: Math.random() * spec.w * T,
    y: 14 + Math.random() * 60,
    r: Math.random() < .25 ? 2 : 1,
    p: Math.random() * 140
  }));
}

export class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.tick = 0;
  }

  // Single-pixel rect helper; rounds so nothing lands on a half pixel.
  px(x, y, w, h, c) {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  // Paints the 960x576 sky, then switches to the 320x192 logical space.
  begin() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, C.deep);
    sky.addColorStop(.55, C.bg);
    sky.addColorStop(1, '#241a52');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  }

  background(cam, leds) {
    const ctx = this.ctx, tick = this.tick;

    // Far window lights, drifting slowest.
    for (const s of leds) {
      const sx = s.x - cam * .25;
      if (sx < -4 || sx > VW + 4) continue;
      const on = ((tick + s.p * 3) % 150) > 50;
      this.px(sx, s.y, s.r, s.r, on ? C.gold : '#241c4a');
    }

    // Mid skyline: uptown towers. Every third one gets a stepped, lit crown —
    // that silhouette is what makes a skyline read as Charlotte rather than
    // as a generic row of boxes.
    for (let i = 0; i < 30; i++) {
      const rx = (i * 74 - (cam * .32) % (74 * 30) + 74 * 30) % (74 * 30) - 37;
      if (rx < -46 || rx > VW + 46) continue;
      const tall = i % 3 === 0;
      const top = tall ? 62 : 84;
      this.px(rx, top, 44, 162 - top, '#1d1640');
      this.px(rx, top, 44, 1, '#2b2258');
      if (tall) {
        this.px(rx + 6, top - 8, 32, 8, '#1d1640');
        this.px(rx + 12, top - 14, 20, 6, '#221a4a');
        this.px(rx + 20, top - 22, 4, 8, '#2b2258');
        const lit = ((tick / 40 + i) | 0) % 6 !== 0;
        this.px(rx + 12, top - 14, 20, 1, lit ? C.gold : C.goldLo);
        this.px(rx + 21, top - 23, 2, 2, lit ? C.goldHi : C.goldLo);
      }
      for (let j = 0; j < 7; j++) this.px(rx + 3, (tall ? 67 : 89) + j * 10, 38, 7, '#211a48');
    }

    // Near skyline: mid-rise blocks with windows going out one by one.
    for (let i = 0; i < 34; i++) {
      const rx = (i * 58 - (cam * .6) % (58 * 34) + 58 * 34) % (58 * 34) - 29;
      if (rx < -40 || rx > VW + 40) continue;
      this.px(rx, 96, 36, 66, '#272054');
      this.px(rx + 1, 97, 34, 64, '#1c1540');
      for (let j = 0; j < 6; j++) {
        this.px(rx + 3, 100 + j * 10, 30, 7, '#2a2258');
        this.px(rx + 5, 102 + j * 10, 12, 1, '#352a6e');
        const on = ((tick / 26 + i * 2 + j) | 0) % 4;
        this.px(rx + 28, 102 + j * 10, 2, 2, on ? C.a800 : C.gold);
      }
    }

    ctx.fillStyle = 'rgba(25,19,56,.55)';
    ctx.fillRect(0, 80, VW, 92);
  }

  tiles(world) {
    const cam = world.cam, tick = this.tick;
    const c0 = Math.floor(cam / T), c1 = c0 + 21;
    for (let r = 0; r < ROWS; r++) {
      for (let c = c0; c <= c1; c++) {
        if (c < 0 || c >= world.spec.w) continue;
        const t = world.grid[r][c];
        if (!t) continue;
        const x = c * T - cam, y = r * T;

        if (t === 1) {
          // Only the topmost floor tile gets the lit band, the mown stripes and
          // the yard line. A tile with turf directly above it is underground, so
          // painting a surface on it reads as a second, floating pitch.
          const buried = r > 0 && world.grid[r - 1][c] === 1;
          this.px(x, y, T, T, C.turfLo);
          if (buried) {
            this.px(x + 1, y + 3, T - 2, 1, '#0b2a20');
            this.px(x + 1, y + 9, T - 2, 1, '#0b2a20');
            this.px(x + T - 1, y, 1, T, '#09231a');
          } else {
            this.px(x, y, T, 4, C.turf);
            this.px(x, y, T, 1, '#227a55');
            if (c % 2 === 0) this.px(x, y + 1, T, 3, '#1c6647');
            if (c % 4 === 0) this.px(x + 1, y, 1, 4, C.line);
            this.px(x + 1, y + 7, T - 2, 1, '#0b2a20');
            this.px(x + 1, y + 12, T - 2, 1, '#0b2a20');
            this.px(x + T - 1, y + 4, 1, T - 4, '#09231a');
          }
        } else if (t === 2) {
          this.px(x, y, T, T, C.surf);
          this.px(x, y, T, 1, C.n500);
          this.px(x + 1, y + 2, T - 2, 4, C.sec);
          this.px(x + 1, y + 8, T - 2, 4, C.sec);
          this.px(x + 2, y + 3, 5, 1, C.n600);
          this.px(x + 2, y + 9, 5, 1, C.n600);
          this.px(x + 12, y + 3, 2, 2, ((tick / 30 + c) | 0) % 3 ? C.a800 : C.a400);
          this.px(x, y + T - 1, T, 1, C.deep);
        } else if (t === 3) {
          const pulse = (Math.sin(tick * .08) + 1) / 2;
          this.px(x, y, T, T, C.a800);
          this.px(x + 1, y + 1, T - 2, T - 2, pulse > .5 ? C.a700 : '#0b6b68');
          this.px(x, y, T, 1, C.a400);
          this.px(x + 5, y + 5, 6, 6, C.ball);       // ball stencilled on the lid
          this.px(x + 5, y + 5, 6, 1, '#e08a46');
          this.px(x + 7, y + 5, 1, 6, C.ballLo);
          this.px(x + 5, y + 7, 6, 1, C.ballLo);
        } else if (t === 4) {
          this.px(x, y, T, T, C.n800);
          this.px(x + 1, y + 1, T - 2, T - 2, C.n900);
          this.px(x + 4, y + 7, 8, 1, C.n700);
        } else if (t === 5) {
          this.px(x + 4, y, 8, T, C.sec);
          this.px(x + 6, y, 4, T, ((tick / 6 + r) | 0) % 2 ? C.a700 : C.a600);
          this.px(x + 7, y + (tick * .6 % T), 2, 4, C.gold);
          this.ctx.fillStyle = 'rgba(0,166,160,.10)';
          this.ctx.fillRect(x, y, T, T);
        } else if (t === 6) {
          // Field sprinklers, caught mid-cycle.
          this.px(x, y + 11, T, 5, C.n900);
          this.px(x, y + 11, T, 1, C.n800);
          for (let i = 0; i < 4; i++) {
            const on = ((tick / 7 + i) | 0) % 2;
            this.px(x + 1 + i * 4, y + 6 + (i % 2 ? 0 : 2), 2, 6, on ? C.a300 : C.a600);
            if (on) {
              this.ctx.fillStyle = 'rgba(143,240,234,.14)';
              this.ctx.fillRect(x + i * 4 - 1, y + 3, 6, 12);
            }
          }
        }
      }
    }
  }

  goal(goalX, cam) {
    const ctx = this.ctx, gx = goalX - cam, tick = this.tick;
    if (gx < -70 || gx > VW + 70) return;
    const g = ctx.createRadialGradient(gx + 14, 112, 4, gx + 14, 112, 64);
    g.addColorStop(0, 'rgba(242,193,78,.28)');
    g.addColorStop(1, 'rgba(242,193,78,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 46, 48, 124, 124);

    this.px(gx + 2, 140, 26, 20, C.sec);               // plinth
    this.px(gx + 2, 140, 26, 1, C.ghost);
    this.px(gx, 156, 30, 4, C.glow);

    this.px(gx + 8, 128, 14, 12, C.gold);              // bowl
    this.px(gx + 8, 128, 14, 2, C.goldHi);
    this.px(gx + 10, 140, 10, 2, C.goldLo);
    this.px(gx + 13, 142, 4, 10, C.goldLo);            // stem
    this.px(gx + 9, 152, 12, 4, C.gold);               // foot
    this.px(gx + 5, 130, 3, 7, C.goldLo);              // handles
    this.px(gx + 22, 130, 3, 7, C.goldLo);

    for (let i = 0; i < 4; i++) {                      // a crown on the rim
      const h = 4 + (i % 2 ? 0 : 3);
      this.px(gx + 9 + i * 4, 128 - h, 2, h, ((tick / 14 + i) | 0) % 5 ? C.goldHi : C.gold);
    }

    ctx.font = '600 6px Inter, sans-serif';
    ctx.fillStyle = C.gold;
    ctx.fillText('THE CROWN', gx - 2, 116);
  }

  hero(p, cam) {
    if (p.invuln > 0 && Math.floor(this.tick / 4) % 2) return;
    const ctx = this.ctx;
    const x = Math.round(p.x - cam), y = Math.round(p.y), f = p.face;
    const walk = Math.floor(p.anim) % 4, air = !p.onGround;

    // The helmet: a gold cage of light rather than a flat box, so it reads as
    // padding-up rather than as a debug rectangle.
    if (p.shield) {
      ctx.fillStyle = 'rgba(242,193,78,.14)';
      ctx.fillRect(x - 3, y - 3, p.w + 6, p.h + 6);
      this.px(x - 3, y - 3, p.w + 6, 1, C.gold);
      this.px(x - 3, y + p.h + 2, p.w + 6, 1, C.gold);
      this.px(x - 3, y - 2, 1, p.h + 4, C.goldLo);
      this.px(x + p.w + 2, y - 2, 1, p.h + 4, C.goldLo);
    }

    ctx.fillStyle = 'rgba(18,13,40,.35)';
    ctx.fillRect(x - 1, y + p.h - 1, p.w + 2, 2);

    // The mane, drawn first so the head and jersey sit on top of it. It hangs
    // on the side away from the facing direction and lifts when airborne, so
    // the hair sells the jump as much as the pose does.
    const mx = f > 0 ? x - 2 : x + 9;
    const lift = air ? -2 : (walk === 1 ? 0 : walk === 3 ? 1 : 0);
    this.px(mx, y + 1, 4, 11 + lift, C.hairLo);
    this.px(mx + (f > 0 ? 1 : 0), y + 2, 3, 10 + lift, C.hair);
    this.px(mx + (f > 0 ? 0 : 1), y + 11 + lift, 3, 2, C.hairHi);

    this.px(x + 1, y, 9, 2, C.hair);                   // crown of the head
    this.px(x + 2, y, 6, 1, C.hairHi);
    this.px(x + 1, y + 2, 1, 4, C.hair);               // framing the face
    this.px(x + 10, y + 2, 1, 4, C.hair);
    this.px(x + 2, y + 2, 8, 1, C.hairLo);             // fringe over the brow
    this.px(x + 2, y + 3, 8, 3, C.skin);
    this.px(x + 2, y + 6, 8, 1, C.skinLo);
    this.px(x + (f > 0 ? 10 : 1), y + 4, 1, 2, C.skinLo);
    this.px(x + (f > 0 ? 5 : 3), y + 4, 1, 1, C.n900);
    this.px(x + (f > 0 ? 8 : 6), y + 4, 1, 1, C.n900);
    this.px(x + (f > 0 ? 6 : 4), y + 6, 2, 1, C.n100);

    this.px(x + 1, y + 7, 10, 7, C.suit);              // jersey
    this.px(x + 1, y + 7, 10, 1, C.suitLo);
    this.px(x + 4, y + 7, 4, 1, C.shirt);              // collar
    this.px(x + 1, y + 8, 1, 5, C.trim);               // side trim
    this.px(x + 10, y + 8, 1, 5, C.trim);
    this.px(x + 4, y + 9, 4, 3, C.shirt);              // number panel
    this.px(x + 5, y + 10, 2, 1, C.trim);

    const swing = air ? -2 : (walk === 1 ? 1 : walk === 3 ? -1 : 0);
    this.px(f > 0 ? x + 10 : x, y + 8 + swing, 2, 4, C.suit);
    this.px(f > 0 ? x + 10 : x, y + 12 + swing, 2, 1, C.skin);

    this.px(x + 2, y + 13, 7, 1, C.trim);              // shorts
    if (air) { this.px(x + 2, y + 14, 3, 2, C.n100); this.px(x + 7, y + 13, 3, 3, C.n100); }
    else if (walk === 1) { this.px(x + 1, y + 14, 4, 2, C.n100); this.px(x + 7, y + 14, 3, 2, C.n100); }
    else if (walk === 3) { this.px(x + 2, y + 14, 3, 2, C.n100); this.px(x + 6, y + 14, 4, 2, C.n100); }
    else { this.px(x + 2, y + 14, 3, 2, C.n100); this.px(x + 6, y + 14, 3, 2, C.n100); }
    this.px(x + 1, y + p.h - 1, 4, 1, C.n700);
    this.px(x + 6, y + p.h - 1, 4, 1, C.n700);
  }

  particles(fx, cam) {
    for (const o of fx.parts) this.px(o.x - cam, o.y, 1, 1, o.c);
  }

  // Vignette and scanlines, drawn back in device space so the lines stay 1px.
  post() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.10)';
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  }
}
