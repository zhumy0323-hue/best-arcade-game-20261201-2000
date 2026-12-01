// Ember Chain — deterministic staged states for screenshots.
// One file, one job: ?shot=start|play|over builds a real game state from
// the game's own code, so a screenshot shows the game mid-play instead of
// an empty title screen. The loop then runs it live.

import { CONFIG, EMBER_COLOURS } from './config.js';
import { mulberry32 } from './random.js';

export function stageShot(state, helpers) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '7');
  if (!shot) return;
  const rand = mulberry32(seed);

  if (shot === 'start') {
    // Title screen: seed a drifting ember field behind it for depth.
    helpers.startGame();
    state.phase = 'title';
    state.banner = null;
    state.player.alive = true;
    state.player.y = state.player.height - 90;
    state.field.toSpawn = 0;
    state.field.waveActive = false;
    for (let i = 0; i < 9; i++) {
      state.field.spawnOne(rand);
      const enemy = state.field.enemies[state.field.enemies.length - 1];
      enemy.y = 90 + rand() * 320;
    }
    return;
  }

  if (shot === 'play') {
    helpers.startGame();
    state.autoPlay = true;
    const scoreboard = state.scoreboard;
    scoreboard.score = 12480;
    scoreboard.wave = 3;
    scoreboard.combo = 8;
    scoreboard.comboTimer = CONFIG.comboWindowSeconds;
    scoreboard.bestCombo = 11;
    scoreboard.kills = 47;
    state.field.startWave(3, rand);
    state.field.toSpawn = 0;
    // waveActive stays true: when the staged field is cleared the game
    // pays the wave-clear bonus and advances, exactly as in real play.
    // A busy mid-wave field: clusters of one colour so chains are visible.
    const clusters = [
      { colour: EMBER_COLOURS[0], cx: 0.3, cy: 0.3 },
      { colour: EMBER_COLOURS[1], cx: 0.62, cy: 0.22 },
      { colour: EMBER_COLOURS[2], cx: 0.78, cy: 0.42 },
    ];
    const width = state.field.width;
    const height = state.field.height;
    for (const cluster of clusters) {
      for (let i = 0; i < 6; i++) {
        state.field.spawnOne(rand);
        const enemy = state.field.enemies[state.field.enemies.length - 1];
        enemy.colour = cluster.colour;
        enemy.x = cluster.cx * width + (rand() - 0.5) * 120;
        enemy.y = cluster.cy * height + (rand() - 0.5) * 90;
        enemy.baseX = enemy.x;
      }
    }
    // Lone threats of the fourth colour, plus a bulwark for the HP pips.
    for (let i = 0; i < 7; i++) {
      state.field.spawnOne(rand);
      const enemy = state.field.enemies[state.field.enemies.length - 1];
      enemy.colour = EMBER_COLOURS[3];
      enemy.x = 80 + rand() * (width - 160);
      enemy.y = 90 + rand() * 260;
      enemy.baseX = enemy.x;
    }
    state.field.spawnOne(rand);
    const bulwark = state.field.enemies[state.field.enemies.length - 1];
    bulwark.kind = 'bulwark';
    bulwark.colour = EMBER_COLOURS[2];
    bulwark.radius = CONFIG.enemy.bulwark.radius;
    bulwark.hp = 3;
    bulwark.maxHp = 3;
    bulwark.x = width * 0.5;
    bulwark.y = height * 0.28;
    bulwark.baseX = bulwark.x;
    // Bullets already in flight and a chain already popping.
    state.player.x = width * 0.5;
    state.player.y = height - 120;
    state.particles.bigPopup(width * 0.5, height * 0.45, 'CHAIN x8!', '#ffd166');
    state.particles.explode(width * 0.3, height * 0.3, EMBER_COLOURS[0], 22, rand);
    state.banner = null;
    return;
  }

  if (shot === 'over') {
    helpers.startGame();
    const scoreboard = state.scoreboard;
    scoreboard.score = 18740;
    scoreboard.wave = 5;
    scoreboard.kills = 96;
    scoreboard.bestCombo = 14;
    scoreboard.best = 18740;
    state.player.destroy();
    state.phase = 'over';
    state.banner = null;
    state.newBest = true;
    state.field.toSpawn = 0;
    state.field.waveActive = false;
    for (let i = 0; i < 10; i++) {
      state.field.spawnOne(rand);
      const enemy = state.field.enemies[state.field.enemies.length - 1];
      enemy.y = 100 + rand() * 300;
    }
    return;
  }
}

// A tiny read-only handle for the smoke test and the screenshot driver.
export function exposeForTests(state) {
  window.__ember = {
    phase: () => state.phase,
    score: () => state.scoreboard.score,
    lives: () => state.scoreboard.lives,
    wave: () => state.scoreboard.wave,
    enemies: () => (state.field ? state.field.enemies.length : 0),
  };
}
