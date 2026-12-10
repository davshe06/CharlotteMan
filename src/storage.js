// Personal bests, kept in localStorage. Every read is defensive: private
// windows and blocked site data throw on access rather than returning null.

const KEY = 'charlotteman.bests.v1';
const EMPTY = { bestSeconds: null, mostBuckets: 0, mostCrowns: 0 };

export function loadBests() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const b = JSON.parse(raw);
    return {
      bestSeconds: typeof b.bestSeconds === 'number' ? b.bestSeconds : null,
      mostBuckets: b.mostBuckets | 0,
      mostCrowns: b.mostCrowns | 0
    };
  } catch {
    return { ...EMPTY };
  }
}

function save(b) {
  try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* storage unavailable */ }
}

// Bucket and crown records stand whether or not the run was won; the clock only
// counts when the Crown is actually reached.
export function recordRun({ won, seconds, buckets, crowns }) {
  const b = loadBests();
  if (won && (b.bestSeconds === null || seconds < b.bestSeconds)) b.bestSeconds = seconds;
  if (buckets > b.mostBuckets) b.mostBuckets = buckets;
  if (crowns > b.mostCrowns) b.mostCrowns = crowns;
  save(b);
  return b;
}

const MUTE_KEY = 'charlotteman.muted.v1';

export function loadMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

export function saveMuted(v) {
  try { localStorage.setItem(MUTE_KEY, v ? '1' : '0'); } catch { /* unavailable */ }
}

const VOL_KEY = 'charlotteman.volume.v1';

export function loadVolume() {
  try {
    const v = parseFloat(localStorage.getItem(VOL_KEY));
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.7;
  } catch { return 0.7; }
}

export function saveVolume(v) {
  try { localStorage.setItem(VOL_KEY, String(v)); } catch { /* unavailable */ }
}

export function formatTime(s) {
  if (s === null) return '—';
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function bestsLine(b) {
  if (b.bestSeconds === null && !b.mostBuckets && !b.mostCrowns) return '';
  return `Best run ${formatTime(b.bestSeconds)} · Most buckets ${b.mostBuckets} · Most crowns ${b.mostCrowns}`;
}
