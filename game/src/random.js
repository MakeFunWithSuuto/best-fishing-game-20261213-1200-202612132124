// Deterministic Mulberry32 PRNG utilities for reproducible fish spawns, weather, and shots.

export function createRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng, min, max) {
  return min + (max - min) * rng();
}

export function randInt(rng, min, maxInclusive) {
  return Math.floor(randRange(rng, min, maxInclusive + 0.9999));
}

export function pickWeighted(rng, items, weightFn) {
  let total = 0;
  for (let i = 0; i < items.length; i += 1) {
    total += Math.max(0, weightFn(items[i]));
  }
  if (total <= 0) return items[0] ?? null;
  let roll = rng() * total;
  for (let i = 0; i < items.length; i += 1) {
    roll -= Math.max(0, weightFn(items[i]));
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1] ?? null;
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
