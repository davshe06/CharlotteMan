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
  stripe: '#f4f3fa', stripeLo: '#2a2740',
  cone: '#e2672c', coneLo: '#a8441a'
};

export const SPEC = {
  name: 'Uptown Charlotte — Tryon Street', w: 244,
  gaps: [[26,3],[44,4],[62,3],[80,5],[97,4],[116,5],[134,4],[150,3],[166,5],[184,4],[197,3]],
  plats: [[16,7,4],[22,5,3],[34,7,4],[40,5,3],[52,7,5],[58,5,3],[68,8,3],[72,6,4],[86,7,4],[92,5,4],[104,7,3],[110,5,4],[122,8,3],[126,6,4],[140,7,4],[146,4,4],[158,7,3],[162,5,4],[172,8,3],[176,6,4],[190,7,4],[200,5,4],[212,7,3],[222,5,3],[226,7,3]],
  items: [[18,7],[36,7],[42,5],[54,7],[74,6],[88,7],[94,5],[112,5],[128,6],[142,7],[148,4],[164,5],[178,6],[202,5]],
  gate: 232,
  haz: [[49,9,2],[84,9,3],[101,9,2],[120,9,3],[138,9,2],[155,9,3],[170,9,2],[188,9,3]],
  enemies: [[20,'rival'],[31,'rival'],[38,'rival'],[47,'ref'],[56,'rival'],[65,'ref'],[73,'blimp'],[88,'rival'],[93,'ref'],[105,'blimp'],[112,'rival'],[119,'ref'],[127,'rival'],[136,'blimp'],[143,'ref'],[152,'rival'],[160,'blimp'],[168,'ref'],[177,'rival'],[181,'ref'],[192,'blimp'],[201,'ref']],
  balls: [[17,5,4],[35,5,4],[41,3,4],[53,5,5],[71,4,4],[87,5,4],[93,3,4],[105,5,3],[111,3,4],[127,4,4],[141,5,4],[147,2,4],[159,5,3],[163,3,4],[177,4,4],[191,5,4],[201,3,4]],
  crowns: [[23,3],[59,3],[75,4],[113,3],[147,1],[179,4],[203,3]],
  goal: 238, bossAt: 208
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
  if (s.gate) for (let r = 3; r <= 9; r++) g[r][s.gate] = 5;

  return g;
}
