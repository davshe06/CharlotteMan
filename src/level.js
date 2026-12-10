// Level data and shared constants. SPEC is copied verbatim from the prototype.

export const T = 16;        // tile size, px
export const VW = 320;      // logical viewport width
export const VH = 192;      // logical viewport height
export const SCALE = 3;     // integer upscale to the 960x576 backing canvas
export const ROWS = 12;

// Queen City palette. The ramp keys are unchanged from the original build so
// no drawing code had to be rewired: `a*` is simply Charlotte teal now instead
// of purple, and the purple moved to sec/glow/ghost for the uptown furniture.
export const C = {
  bg: '#191338', deep: '#120d28', surf: '#262050',
  n900: '#2a2740', n800: '#3d3a57', n700: '#575372', n600: '#736f90', n500: '#918dad',
  n400: '#b0adc6', n300: '#cfcde0', n200: '#e5e4ef', n100: '#f4f3fa',

  a: '#00a6a0', a300: '#8ff0ea', a400: '#4ad8d0', a500: '#1fbdb5',
  a600: '#0f9d97', a700: '#0c7b78', a800: '#0a5a5a', a900: '#0b3a40',

  sec: '#2e1f6b', glow: '#4a3399', ghost: '#7a66c8',

  // Charlotte Man: long blonde hair, teal jersey, purple trim.
  skin: '#e2a579', skinLo: '#bd8257',
  hair: '#e8c45e', hairLo: '#bb9533', hairHi: '#f8e39a',
  shirt: '#f4f3fa', suit: '#0f9d97', suitLo: '#0a6f6c',
  trim: '#2e1f6b',

  gold: '#f2c14e', goldLo: '#b88c25', goldHi: '#ffe39b',
  turf: '#1a5f44', turfLo: '#103a2b', line: '#cfd8d4',
  ball: '#d2742e', ballLo: '#9c5420',
  brew: '#e8a33a', brewHi: '#ffc860', brewLo: '#a9671a',
  foam: '#f8f3e6', foamLo: '#d6cbb2',
  stripe: '#f4f3fa', stripeLo: '#2a2740',
  cone: '#e2672c', coneLo: '#a8441a'
};

export const SPEC = {
  name: 'Charlotte — the long way uptown', w: 300,
  gaps: [[20,3],[34,3],[48,4],[64,4],[78,4],[92,5],[106,4],[120,4],[134,5],[146,5],[158,5],[170,6],
         [184,5],[204,4],[216,5],[228,4],[240,5],[250,4]],
  plats: [[10,7,4],[16,5,3],[26,7,4],[31,5,3],[40,7,5],[45,5,3],[54,7,3],[60,7,3],[66,5,4],[72,8,3],
          [75,6,4],[84,7,4],[88,5,3],[96,8,3],[100,6,4],[110,7,4],[115,4,4],[124,7,3],[130,7,3],
          [140,6,4],[152,7,4],[164,6,4],[176,7,4],[190,6,4],[196,8,3],[200,7,3],[208,5,4],[213,7,3],
          [221,6,4],[226,8,3],[233,6,4],[238,8,3],[245,6,4],[255,7,4],[266,7,3],[272,5,3],[278,7,3]],
  items: [[12,7],[28,7],[42,7],[56,7],[67,5],[82,7],[101,6],[113,4],[125,7],[141,6],[153,7],[177,7],
          [191,6],[209,5],[222,6],[234,6],[246,6],[256,7],[267,7],[279,7]],
  haz: [[44,9,2],[70,9,2],[88,9,3],[103,9,2],[117,9,3],[129,9,3],[156,9,2],[181,9,3],[195,9,2],
        [202,9,2],[212,9,3],[224,9,2],[236,9,3],[262,9,2]],
  enemies: [[8,'ref'],[15,'ref'],[25,'ref'],[38,'ref'],[52,'ref'],[62,'ref'],[69,'ref'],
            [76,'hornet'],[86,'ref'],[98,'ref'],[104,'hornet'],[112,'ref'],[118,'ref'],[127,'ref'],
            [132,'hornet'],[143,'ref'],[154,'ref'],[165,'hornet'],[178,'ref'],[191,'ref'],
            [197,'ref'],[201,'ref'],[210,'ref'],[214,'hornet'],[222,'ref'],[226,'ref'],
            [234,'hornet'],[238,'ref'],[246,'ref'],[255,'ref']],
  pints: [[11,5,4],[27,5,4],[41,5,5],[55,5,3],[61,5,3],[67,3,4],[85,5,4],[101,4,4],[116,2,4],
          [125,5,3],[131,5,3],[141,4,4],[153,5,4],[165,4,4],[177,5,4],[191,4,4],[200,5,3],[209,3,4],
          [221,4,4],[233,4,4],[245,4,4],[256,5,3]],
  crowns: [[17,3],[46,3],[73,4],[97,4],[126,4],[141,3],[165,3],[190,3],[213,3],[226,4],[249,4]],
  gate: 288, goal: 294, bossAt: 264,
  // The district under the player's feet, shown in the status bar. Ascending
  // by start column; the last one whose start is passed wins.
  zones: [[0,'Game day — the turf'],[60,'Uptown — Tryon Street'],[130,'The Speedway'],
          [200,'The Hive'],[258,'Showdown — the Crown']],
};

// Tiles: 0 empty, 1 turf floor, 2 bleacher platform, 3 equipment crate,
//        4 spent crate, 5 turnstile gate, 6 field sprinklers (hazard).
export const SOLID = t => t === 1 || t === 2 || t === 3 || t === 4 || t === 5;

// Paints ground everywhere except the gaps, then overlays the feature lists.
export function buildLevel(s) {
  const g = [];
  for (let r = 0; r < ROWS; r++) g.push(new Array(s.w).fill(0));

  for (let x = 0; x < s.w; x++) {
    if (!(s.gaps || []).some(([st, l]) => x >= st && x < st + l)) { g[10][x] = 1; g[11][x] = 1; }
  }
  (s.plats || []).forEach(([x, y, l]) => { for (let i = 0; i < l; i++) if (g[y]) g[y][x + i] = 2; });
  (s.items || []).forEach(([x, y]) => { if (g[y]) g[y][x] = 3; });
  (s.haz   || []).forEach(([x, y, l]) => { for (let i = 0; i < l; i++) if (g[y] && !g[y][x + i]) g[y][x + i] = 6; });
  // Full height, not just rows 3-9: tileAt() reports empty air above row 0, so
  // a shorter column can simply be jumped over from a nearby platform, which
  // skips the boss and the whole point of the gate.
  if (s.gate) for (let r = 0; r <= 9; r++) g[r][s.gate] = 5;

  return g;
}
