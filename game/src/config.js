// Ember Chain — tuning, palette and wave table.
// One file, one job: every number the game balances on lives here.

export const CONFIG = {
  // Logical playfield. The canvas stretches to the window; the game reads
  // the live canvas size, and these are the minimums it is designed around.
  minWidth: 880,
  minHeight: 560,

  player: {
    radius: 14,
    speed: 460,
    fireInterval: 0.16,
    bulletSpeed: 720,
    bulletRadius: 4,
    invulnerableSeconds: 2.0,
    startLives: 3,
  },

  // Chain rule: a killed ember detonates every same-colour ember whose
  // centre is within this distance; those kills chain in turn.
  chainRadius: 96,
  chainBonus: 50,
  comboWindowSeconds: 2.5,
  comboCap: 24,

  // Graze: an ember that slips past within this distance of the ship
  // without touching it pays for the risk.
  grazeRadius: 46,
  grazePoints: 25,

  waves: {
    baseCount: 7,
    perWave: 3,
    spawnIntervalStart: 0.85,
    spawnIntervalMin: 0.28,
    speedStart: 62,
    speedPerWave: 9,
    clearBonusPerWave: 250,
  },

  enemy: {
    ember: { radius: 15, hp: 1, points: 100, speed: 1.0 },
    darter: { radius: 12, hp: 1, points: 150, speed: 1.9 },
    splitter: { radius: 19, hp: 2, points: 200, speed: 0.7 },
    bulwark: { radius: 26, hp: 3, points: 300, speed: 0.45 },
    mite: { radius: 9, hp: 1, points: 60, speed: 1.4 },
  },
};

// Ember colours. Colour is the whole chain mechanic, so the four hues are
// far apart and each carries its own glow.
export const EMBER_COLOURS = ['#ff9f1c', '#2ec4ff', '#ff4fd8', '#a6ff4f'];

export const PALETTE = {
  backgroundTop: '#0b0620',
  backgroundBottom: '#160a2e',
  hudText: '#f5f0ff',
  hudDim: '#9d8fd0',
  accent: '#ffd166',
  danger: '#ff5470',
  playerBody: '#e8f6ff',
  playerTrim: '#2ec4ff',
  bullet: '#ffe9a8',
  star: '#ffffff',
};

// Which enemy kinds a wave may spawn. Wave 1 is embers only; each later
// wave adds a kind, so the player learns one threat at a time.
export function kindsForWave(wave) {
  const kinds = ['ember'];
  if (wave >= 2) kinds.push('darter');
  if (wave >= 3) kinds.push('splitter');
  if (wave >= 5) kinds.push('bulwark');
  return kinds;
}

// How many of each kind a wave spawns, weighted toward the wave's new kind.
export function pickKind(wave, rand) {
  const kinds = kindsForWave(wave);
  const weights = kinds.map((kind) => {
    if (kind === 'ember') return 5;
    if (kind === 'darter') return 3;
    if (kind === 'splitter') return 2;
    return 1;
  });
  let total = 0;
  for (const w of weights) total += w;
  let roll = rand() * total;
  for (let i = 0; i < kinds.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return kinds[i];
  }
  return 'ember';
}
