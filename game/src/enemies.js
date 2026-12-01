// Ember Chain — enemies and waves.
// One file, one job: spawning, movement, wave flow and the chain reaction.

import { CONFIG, EMBER_COLOURS, kindsForWave, pickKind } from './config.js';
import { range } from './random.js';

export class EnemyField {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.enemies = [];
    this.wave = 0;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.spawnInterval = 1;
    this.waveSpeed = CONFIG.waves.speedStart;
    this.betweenWaves = 0;
    this.waveActive = false;
  }

  reset() {
    this.enemies = [];
    this.wave = 0;
    this.toSpawn = 0;
    this.waveActive = false;
    this.betweenWaves = 0;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  startWave(wave, rand) {
    this.wave = wave;
    this.toSpawn = CONFIG.waves.baseCount + CONFIG.waves.perWave * wave;
    this.spawnInterval = Math.max(
      CONFIG.waves.spawnIntervalMin,
      CONFIG.waves.spawnIntervalStart - wave * 0.05,
    );
    this.waveSpeed = CONFIG.waves.speedStart + CONFIG.waves.speedPerWave * (wave - 1);
    this.spawnTimer = 0.4;
    this.waveActive = true;
    this.rand = rand;
  }

  spawnOne(rand) {
    const kind = pickKind(this.wave, rand);
    const spec = CONFIG.enemy[kind];
    const colour = EMBER_COLOURS[Math.floor(rand() * EMBER_COLOURS.length)];
    const enemy = {
      kind,
      colour,
      x: range(rand, 40, this.width - 40),
      y: -30,
      radius: spec.radius,
      hp: spec.hp,
      maxHp: spec.hp,
      points: spec.points,
      speed: spec.speed * this.waveSpeed * range(rand, 0.85, 1.2),
      wobblePhase: rand() * Math.PI * 2,
      wobbleSpeed: range(rand, 1.2, 2.6),
      wobbleAmp: range(rand, 12, 42),
      baseX: 0,
      grazed: false,
      dead: false,
      flash: 0,
    };
    enemy.baseX = enemy.x;
    this.enemies.push(enemy);
  }

  splitMite(parent, rand) {
    const spec = CONFIG.enemy.mite;
    for (const side of [-1, 1]) {
      this.enemies.push({
        kind: 'mite',
        colour: parent.colour,
        x: parent.x + side * 14,
        y: parent.y,
        radius: spec.radius,
        hp: spec.hp,
        maxHp: spec.hp,
        points: spec.points,
        speed: spec.speed * this.waveSpeed,
        wobblePhase: rand() * Math.PI * 2,
        wobbleSpeed: 2.2,
        wobbleAmp: 26,
        baseX: parent.x + side * 14,
        grazed: false,
        dead: false,
        flash: 0,
      });
    }
  }

  update(dt, rand, player) {
    if (this.waveActive && this.toSpawn > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnOne(rand);
        this.toSpawn -= 1;
        this.spawnTimer = this.spawnInterval;
      }
    }
    for (const enemy of this.enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt * 6);
      enemy.wobblePhase += enemy.wobbleSpeed * dt;
      if (enemy.kind === 'darter' && player && player.alive) {
        // Darters lean toward the ship's x, so standing still is punished.
        const dx = player.x - enemy.x;
        enemy.baseX += Math.max(-1, Math.min(1, dx / 60)) * 90 * dt;
        enemy.y += enemy.speed * dt;
      } else {
        enemy.y += enemy.speed * dt;
      }
      enemy.x = enemy.baseX + Math.sin(enemy.wobblePhase) * enemy.wobbleAmp;
      if (enemy.y > this.height + 40) enemy.dead = true;
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  // A bullet hit: damage one ember; a kill detonates its colour chain.
  // Returns every enemy destroyed by this hit, the first one included.
  hitAt(bullet, rand, onChain) {
    const killed = [];
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const dx = bullet.x - enemy.x;
      const dy = bullet.y - enemy.y;
      const reach = enemy.radius + bullet.radius;
      if (dx * dx + dy * dy > reach * reach) continue;
      bullet.dead = true;
      enemy.hp -= 1;
      enemy.flash = 1;
      if (enemy.hp > 0) return killed;
      killed.push(enemy);
      enemy.dead = true;
      this._detonateChain(enemy, killed, rand, onChain);
      return killed;
    }
    return killed;
  }

  _detonateChain(source, killed, rand, onChain) {
    // Breadth-first through same-colour neighbours: a chain can cross
    // the whole screen when the player sets the colours up right.
    const queue = [source];
    let step = 0;
    while (queue.length > 0) {
      const current = queue.shift();
      step += 1;
      for (const other of this.enemies) {
        if (other.dead || other.colour !== current.colour) continue;
        const dx = other.x - current.x;
        const dy = other.y - current.y;
        if (dx * dx + dy * dy > CONFIG.chainRadius * CONFIG.chainRadius) continue;
        other.dead = true;
        other.hp = 0;
        killed.push(other);
        queue.push(other);
        if (onChain) onChain(other, step);
      }
    }
  }

  clear() {
    this.enemies = [];
  }

  isWaveCleared() {
    return this.waveActive && this.toSpawn === 0 && this.enemies.length === 0;
  }
}
