// Ember Chain — seeded random numbers.
// One file, one job: deterministic randomness for waves and screenshots.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  return (Math.random() * 0xffffffff) >>> 0;
}

// Pick an element of `items` with the seeded generator.
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}

// A float in [min, max).
export function range(rand, min, max) {
  return min + rand() * (max - min);
}
