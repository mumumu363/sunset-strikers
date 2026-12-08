// A tiny seeded random source (mulberry32), so screenshot scenes and the
// crowd pattern are the same on every load for a given seed.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Read ?seed= from the page address; 1 when it is absent or not a number. */
export function seedFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('seed');
  const value = raw === null ? NaN : Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}
