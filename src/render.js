// All canvas drawing: the parallax city of Charlotte, tiles, the trophy, the hero,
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

// --- The city -------------------------------------------------------------
// Charlotte drawn as a composition, not a texture. The previous background
// repeated one tower every 74px with a full grid of lit windows, and at a
// glance that reads as a rack of blinking servers rather than a place. A
// skyline only reads as a city when the silhouettes differ and come in a
// fixed order, so the towers are a table laid out along a strip wider than
// the whole level, most windows are dark, and the venues are pinned to the
// district they belong to.

const PARA_FAR = .22, PARA_MID = .40, PARA_RAIL = .62, PARA_NEAR = .78;
const STRIP_FAR = 1180;          // wider than the level's own parallax travel,
const STRIP_NEAR = 520;          // so the uptown core is passed exactly once
const GROUND = 158;              // the turf line: the city stands on it, not
                                 // above it, or a band of fog opens underneath
const DECK = 118;                // the light rail viaduct

// x along the strip, width, roofline, and which crown it wears. The heights
// rise to a peak around x 482 and fall away either side — that profile is
// what makes it a skyline instead of a fence.
const TOWERS = [
  [  10, 40, 104, 'slab' ], [  58, 38,  96, 'step' ], [ 104, 36,  88, 'slab' ],
  [ 150, 42,  78, 'halo' ], [ 196, 34,  92, 'slab' ], [ 244, 40,  70, 'notch'],
  [ 292, 36,  84, 'slab' ], [ 340, 34,  58, 'spire'], [ 386, 40,  74, 'step' ],
  [ 434, 38,  46, 'halo' ], [ 482, 44,  34, 'crown'], [ 532, 36,  62, 'notch'],
  [ 580, 32,  50, 'spire'], [ 630, 40,  68, 'step' ], [ 682, 38,  56, 'halo' ],
  [ 734, 36,  76, 'slab' ], [ 786, 40,  64, 'notch'], [ 836, 34,  86, 'slab' ],
  [ 886, 38,  72, 'step' ], [ 936, 40,  94, 'slab' ], [ 986, 36,  82, 'halo' ],
  [1040, 38, 100, 'slab' ]
];

// Venues, pinned to the mid layer at the parallax position of the district
// they sit in: stadium by the turf, ballpark uptown, grandstand at the
// Speedway, arena over the Hive.
const VENUES = [
  [ 150, 'stadium'   ], [ 560, 'ballpark' ],
  [ 980, 'grandstand'], [1400, 'arena'    ]
];

// Lit windows are scattered, never a grid. A full grid of evenly lit cells is
// precisely what made the old background read as a rack of servers, so a
// tower gets a handful of warm windows at hashed positions and nothing else.
function windowAt(k, i, j, tick) {
  const h = (k * 911 + i * 73 + j * 151) % 101;
  return h < 13 && ((tick / 80 + h) | 0) % 11 !== 0;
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
    this.stars(cam, leds);
    this.skyline(cam);
    this.venues(cam);
    this.nearRow(cam);
    this.rail(cam);
  }

  // Aircraft lights and far-off windows, high up and barely moving.
  stars(cam, leds) {
    for (const s of leds) {
      const sx = s.x - cam * .12;
      if (sx < -4 || sx > VW + 4) continue;
      const on = ((this.tick + s.p * 3) % 150) > 50;
      this.px(sx, s.y * .45, s.r, s.r, on ? 'rgba(242,193,78,.45)' : 'rgba(122,102,200,.25)');
    }
  }

  // Uptown: a fixed run of towers, each with its own crown. The bodies are
  // near-silhouettes — the crowns do the identifying, not the windows.
  skyline(cam) {
    const off = (cam * PARA_FAR) % STRIP_FAR;
    for (let k = 0; k < TOWERS.length; k++) {
      const [tx, w, top, style] = TOWERS[k];
      // Draw each tower twice, one strip apart, so the run is seamless.
      for (const shift of [0, STRIP_FAR]) {
        const x = Math.round(tx - off + shift - 120);
        if (x < -w - 24 || x > VW + 24) continue;
        this.tower(x, w, top, style, k);
      }
    }
  }

  tower(x, w, top, style) {
    const tick = this.tick, k = x + w;
    this.px(x, top, w, GROUND - top, '#1c1540');
    this.px(x, top, w, 1, '#2a2158');
    this.px(x + w - 1, top, 1, GROUND - top, '#16102f');

    const cols = Math.max(2, (w - 8) / 8 | 0);
    for (let j = 0; top + 8 + j * 11 < GROUND - 8; j++) {
      for (let i = 0; i < cols; i++) {
        if (!windowAt(k, i, j, tick)) continue;
        this.px(x + 4 + i * 8, top + 8 + j * 11, 3, 4, '#3a2f74');
        this.px(x + 4 + i * 8, top + 8 + j * 11, 3, 2, C.gold);
      }
    }

    if (style === 'crown') {
      // The one everybody names: tiers of lit vertical fins, stepping in.
      const tiers = [[5, 11], [10, 9], [15, 8]];
      let ty = top;
      for (const [inset, th] of tiers) {
        ty -= th;
        this.px(x + inset, ty, w - inset * 2, th, '#241c52');
        this.px(x + inset, ty, w - inset * 2, 1, '#3a2f74');
        for (let i = x + inset + 1; i < x + w - inset - 1; i += 3) {
          const on = ((tick / 36 + i) | 0) % 13 !== 0;
          this.px(i, ty + 1, 2, th - 1, on ? C.gold : C.goldLo);
        }
      }
      this.px(x + (w >> 1) - 1, ty - 7, 2, 7, '#2a2158');
      this.px(x + (w >> 1) - 1, ty - 9, 2, 2, (tick / 30 | 0) % 2 ? C.goldHi : C.goldLo);
    } else if (style === 'halo') {
      // A flat roof wearing a band of lit façade strips.
      this.px(x - 1, top - 4, w + 2, 4, '#241c52');
      this.px(x - 1, top - 4, w + 2, 1, '#3a2f74');
      for (let i = x + 2; i < x + w - 2; i += 5) {
        const on = ((tick / 24 + i / 5) | 0) % 8 !== 0;
        this.px(i, top - 3, 2, 11, on ? C.a500 : C.a800);
      }
    } else if (style === 'step') {
      this.px(x + 5, top - 8, w - 10, 8, '#1c1540');
      this.px(x + 5, top - 8, w - 10, 1, '#2a2158');
      this.px(x + 11, top - 15, w - 22, 7, '#241c52');
      this.px(x + 11, top - 15, w - 22, 1, C.goldLo);
      const on = ((tick / 44 + x) | 0) % 5 !== 0;
      this.px(x + 13, top - 13, w - 26, 2, on ? C.gold : C.goldLo);
    } else if (style === 'spire') {
      this.px(x + 3, top - 5, w - 6, 5, '#1c1540');
      this.px(x + (w >> 1) - 1, top - 19, 2, 14, '#2a2158');
      this.px(x + (w >> 1) - 1, top - 21, 2, 2, (tick / 34 | 0) % 2 ? C.goldHi : '#3a2f74');
    } else if (style === 'notch') {
      // A chamfered corner and one lit sign band near the top.
      this.px(x, top, 6, 6, C.bg);
      this.px(x + 1, top + 1, 4, 4, '#1c1540');
      this.px(x + 2, top - 3, w - 4, 3, '#241c52');
      const on = ((tick / 50 + x) | 0) % 6 !== 0;
      this.px(x + 5, top + 10, w - 10, 3, on ? C.a500 : C.a800);
    } else {
      this.px(x - 1, top - 3, w + 2, 3, '#241c52');
      this.px(x + 5, top - 6, 7, 3, '#1a1338');
      this.px(x + w - 14, top - 5, 6, 2, '#1a1338');
    }
  }

  // The venues, each one pinned to its district.
  venues(cam) {
    const off = cam * PARA_MID;
    for (const [vx, kind] of VENUES) {
      const x = Math.round(vx - off);
      if (x < -150 || x > VW + 150) continue;
      if (kind === 'stadium') this.stadium(x);
      else if (kind === 'arena') this.arena(x);
      else if (kind === 'ballpark') this.ballpark(x);
      else this.grandstand(x);
    }
  }

  // Floodlights on a mast, and the haze they throw. The haze is what tells
  // you at a glance that the shape below it is a sports ground.
  mast(x, y, h) {
    const ctx = this.ctx;
    this.px(x, y, 1, h, '#2a2158');
    this.px(x - 4, y - 4, 9, 4, '#3a2f74');
    for (let i = 0; i < 4; i++) this.px(x - 3 + i * 2, y - 3, 1, 2, C.goldHi);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 26);
    g.addColorStop(0, 'rgba(255,227,155,.22)');
    g.addColorStop(1, 'rgba(255,227,155,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
  }

  // The football stadium: an open bowl lit from the inside, four masts.
  stadium(x) {
    const ctx = this.ctx, top = 100;
    const g = ctx.createLinearGradient(0, top - 22, 0, top + 12);
    g.addColorStop(0, 'rgba(255,227,155,0)');
    g.addColorStop(1, 'rgba(255,227,155,.22)');
    ctx.fillStyle = g;
    ctx.fillRect(x + 8, top - 22, 92, 34);

    for (const mx of [x + 4, x + 34, x + 74, x + 104]) this.mast(mx, top - 8, 20);

    ctx.fillStyle = '#241c52';
    ctx.beginPath();
    ctx.moveTo(x, GROUND); ctx.lineTo(x + 2, top + 6);
    ctx.quadraticCurveTo(x + 54, top - 8, x + 106, top + 6);
    ctx.lineTo(x + 108, GROUND); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a3f85'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 2, top + 6);
    ctx.quadraticCurveTo(x + 54, top - 8, x + 106, top + 6);
    ctx.stroke();
    this.px(x + 4, top + 8, 100, 1, 'rgba(242,193,78,.4)');

    for (let i = 0; i < 13; i++) this.px(x + 6 + i * 8, top + 10, 1, GROUND - top - 10, '#1d1744');
    this.px(x, GROUND - 12, 108, 12, '#201949');
    this.px(x, GROUND - 12, 108, 1, '#352b6b');
    for (let i = 0; i < 9; i++) {
      const on = ((this.tick / 40 + i) | 0) % 7 !== 0;
      this.px(x + 9 + i * 12, GROUND - 9, 6, 5, on ? C.a700 : '#1a1338');
    }
  }

  // The arena: a rounded roof and a marquee running highlights.
  arena(x) {
    const ctx = this.ctx, top = 104;
    ctx.fillStyle = '#241c52';
    ctx.beginPath();
    ctx.moveTo(x, GROUND); ctx.lineTo(x, top + 16);
    ctx.quadraticCurveTo(x + 43, top - 12, x + 86, top + 16);
    ctx.lineTo(x + 86, GROUND); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a3f85'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, top + 16);
    ctx.quadraticCurveTo(x + 43, top - 12, x + 86, top + 16);
    ctx.stroke();

    // The marquee: pixels that scroll, so it reads as a screen and not a wall.
    this.px(x + 19, top + 3, 50, 13, '#140f30');
    this.px(x + 19, top + 3, 50, 1, '#3a2f74');
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 3; j++) {
        const v = (i * 5 + j * 3 + (this.tick / 6 | 0)) % 16;
        if (v > 9) continue;
        this.px(x + 20 + i * 3, top + 5 + j * 3, 2, 2, v > 5 ? C.a400 : C.gold);
      }
    }
    for (const mx of [x + 7, x + 79]) this.mast(mx, top + 8, 12);

    // Glazed frontage, two storeys of teal light.
    this.px(x + 4, top + 20, 78, 10, '#1b1442');
    for (let i = 0; i < 12; i++) {
      const on = ((this.tick / 30 + i * 3) | 0) % 5 !== 0;
      this.px(x + 6 + i * 6, top + 21, 4, 8, on ? C.a700 : '#1a1338');
    }
    this.px(x, GROUND - 10, 86, 10, '#201949');
    this.px(x, GROUND - 10, 86, 1, '#352b6b');
    this.px(x + 36, GROUND - 8, 14, 8, 'rgba(255,227,155,.3)');   // lit doors
  }

  // The ballpark: a smaller, asymmetric stand with a scoreboard uptown.
  ballpark(x) {
    const top = 116;
    for (const mx of [x + 4, x + 30, x + 64]) this.mast(mx, top - 6, 16);
    this.px(x, top + 6, 72, GROUND - top - 6, '#241c52');
    this.px(x, top + 6, 72, 1, '#4a3f85');
    this.px(x + 2, top + 1, 42, 5, '#241c52');
    this.px(x + 2, top + 1, 42, 1, 'rgba(242,193,78,.35)');
    for (let i = 0; i < 9; i++) this.px(x + 5 + i * 8, top + 8, 1, GROUND - top - 8, '#1d1744');
    this.px(x + 49, top - 9, 23, 14, '#140f30');
    this.px(x + 49, top - 9, 23, 1, '#3a2f74');
    for (let i = 0; i < 6; i++) {
      const on = ((this.tick / 22 + i) | 0) % 4 !== 0;
      this.px(x + 51 + i * 3, top - 7, 2, 5, on ? C.gold : C.goldLo);
    }
    this.px(x + 51, top - 1, 19, 3, 'rgba(0,166,160,.5)');
  }

  // The Speedway: a long tiered grandstand under a tri-oval pylon.
  grandstand(x) {
    const top = 120;
    this.px(x + 60, top - 26, 4, 26, '#2a2158');
    this.px(x + 51, top - 35, 22, 10, '#241c52');
    this.px(x + 51, top - 35, 22, 1, '#4a3f85');
    for (let i = 0; i < 6; i++) {
      const on = ((this.tick / 18 + i) | 0) % 5 !== 0;
      this.px(x + 53 + i * 3, top - 33, 2, 6, on ? C.gold : C.goldLo);
    }
    for (let t = 0; t < 3; t++) {
      this.px(x + t * 3, top + 4 + t * 5, 112 - t * 6, 5, t ? '#241c52' : '#2b2260');
      this.px(x + t * 3, top + 4 + t * 5, 112 - t * 6, 1, '#4a3f85');
    }
    for (const mx of [x + 10, x + 102]) this.mast(mx, top, 14);
    this.px(x, GROUND - 10, 114, 10, '#201949');
    this.px(x, GROUND - 10, 114, 1, '#352b6b');
    // Crowd: a sparse stipple that shifts, so the stand looks occupied.
    for (let i = 0; i < 28; i++) {
      if (((i * 17 + (this.tick / 50 | 0)) % 5) > 2) continue;
      this.px(x + 5 + i * 4, top + 5 + (i % 3) * 5, 1, 1, i % 2 ? C.n400 : C.a400);
    }
  }

  // The near row: low blocks and street trees, almost silhouettes, so they
  // frame the turf instead of competing with the skyline behind them.
  nearRow(cam) {
    const off = (cam * PARA_NEAR) % STRIP_NEAR;
    for (let k = 0; k < 12; k++) {
      for (const shift of [0, STRIP_NEAR]) {
        const x = Math.round(k * 44 - off + shift - 60);
        if (x < -46 || x > VW + 8) continue;
        const top = GROUND - (16 + (k % 4) * 6);
        this.px(x, top, 38, GROUND - top, '#15102e');
        this.px(x, top, 38, 1, '#201949');
        for (let i = 0; i < 4; i++) {
          const on = ((this.tick / 60 + k * 3 + i) | 0) % 6 === 0;
          if (on) this.px(x + 5 + i * 9, top + 5, 4, 4, 'rgba(242,193,78,.4)');
        }
        this.px(x + 40, GROUND - 11, 2, 11, '#120d26');       // street tree
        this.px(x + 37, GROUND - 17, 8, 7, '#10211b');
        this.px(x + 38, GROUND - 18, 6, 2, '#15291f');
      }
    }
  }

  // The light rail: an elevated viaduct with trains that run on their own
  // clock rather than the camera's, so the line stays alive while you stand
  // still. Two of them, going opposite ways.
  rail(cam) {
    const off = cam * PARA_RAIL;

    this.px(0, DECK - 13, VW, 1, 'rgba(58,47,116,.6)');       // catenary wire
    const pitch = 48, pierOff = ((off % pitch) + pitch) % pitch;
    for (let x = -pierOff; x < VW + pitch; x += pitch) {
      this.px(x, DECK + 4, 5, GROUND - DECK - 4, '#191338');  // pier
      this.px(x, DECK + 4, 1, GROUND - DECK - 4, '#2a2158');
      this.px(x + 2, DECK - 13, 1, 13, '#241c52');            // catenary pole
    }
    this.px(0, DECK, VW, 4, '#1b1442');                       // deck
    this.px(0, DECK, VW, 1, '#3a2f74');
    this.px(0, DECK + 4, VW, 1, '#120d26');

    // The loop lengths are deliberately short and coprime-ish: on an 1800px
    // loop a train is on screen about a sixth of the time, which means the
    // line reads as abandoned. At these spans one is usually in sight and
    // the two never fall into step.
    for (const [speed, dir, phase, span] of [[.55, 1, 0, 820], [.45, -1, 410, 980]]) {
      let tx = (this.tick * speed + phase) % span;
      if (dir < 0) tx = span - tx;
      tx = ((tx - off % span) % span + span) % span - 90;
      this.train(Math.round(tx), dir);
    }
  }

  train(x, dir) {
    if (x < -70 || x > VW + 6) return;
    const y = DECK - 10;
    for (let c = 0; c < 3; c++) {
      const cx = x + c * 22;
      if (cx < -22 || cx > VW + 2) continue;
      this.px(cx, y, 20, 10, C.n300);                 // silver body
      this.px(cx, y, 20, 2, C.n100);
      this.px(cx, y + 6, 20, 2, C.a600);              // livery stripe
      this.px(cx, y + 9, 20, 1, C.n700);
      for (let i = 0; i < 4; i++) this.px(cx + 2 + i * 5, y + 2, 3, 4, 'rgba(255,227,155,.8)');
      this.px(cx + 20, y, 2, 10, '#140f30');          // gap between cars
      this.px(cx + 2, y + 10, 3, 1, '#120d26');       // bogies
      this.px(cx + 15, y + 10, 3, 1, '#120d26');
    }
    this.px(dir > 0 ? x + 66 : x - 2, y + 3, 2, 2, C.goldHi);     // headlight
    this.px(dir > 0 ? x - 2 : x + 66, y + 3, 2, 2, '#9c2b2b');    // tail light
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
    const slam = !!p.dunk;

    // Mid-slam: streaks above him, because a committed drop needs to look
    // committed. They trail upward, which is where he has just been.
    if (slam) {
      for (let i = 0; i < 4; i++) {
        this.px(x + 1 + i * 3, y - 6 - (i % 2) * 4, 1, 7 + (i % 2) * 3,
                i % 2 ? 'rgba(242,193,78,.45)' : 'rgba(143,240,234,.4)');
      }
      ctx.fillStyle = 'rgba(242,193,78,.10)';
      ctx.fillRect(x - 2, y - 2, p.w + 4, p.h + 4);
    }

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
    const lift = slam ? -5 : air ? -2 : (walk === 1 ? 0 : walk === 3 ? 1 : 0);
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

    if (slam) {
      // The slamming arm, reaching up past the head with the ball in it.
      const ax = f > 0 ? x + 9 : x;
      this.px(ax, y - 5, 2, 9, C.suit);
      this.px(ax, y - 7, 2, 2, C.skin);
      this.px(ax - 1, y - 11, 4, 4, C.ballLo);
      this.px(ax, y - 10, 2, 2, C.ball);
    } else {
      const swing = air ? -2 : (walk === 1 ? 1 : walk === 3 ? -1 : 0);
      this.px(f > 0 ? x + 10 : x, y + 8 + swing, 2, 4, C.suit);
      this.px(f > 0 ? x + 10 : x, y + 12 + swing, 2, 1, C.skin);
    }

    this.px(x + 2, y + 13, 7, 1, C.trim);              // shorts
    if (slam) { this.px(x + 2, y + 14, 4, 2, C.n100); this.px(x + 6, y + 14, 4, 2, C.n100); }
    else if (air) { this.px(x + 2, y + 14, 3, 2, C.n100); this.px(x + 7, y + 13, 3, 3, C.n100); }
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
