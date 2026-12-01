// Ember Chain — score, combo, lives and wave bookkeeping.
// One file, one job: every number on the HUD is computed here.

import { CONFIG } from './config.js';

export class Scoreboard {
  constructor() {
    this.reset();
    this.best = 0;
  }

  reset() {
    this.score = 0;
    this.lives = CONFIG.player.startLives;
    this.wave = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.kills = 0;
    this.chains = 0;
  }

  // A kill pays its base points times the live combo multiplier, and the
  // combo clock restarts. Chain kills pay their bonus on top.
  addKill(enemy, wasChain) {
    this.combo = Math.min(this.combo + 1, CONFIG.comboCap);
    this.comboTimer = CONFIG.comboWindowSeconds;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const multiplier = 1 + (this.combo - 1) * 0.25;
    const gained = Math.round(enemy.points * multiplier) + (wasChain ? CONFIG.chainBonus : 0);
    this.score += gained;
    this.kills += 1;
    if (wasChain) this.chains += 1;
    return gained;
  }

  addGraze() {
    this.score += CONFIG.grazePoints;
    this.combo = Math.min(this.combo + 1, CONFIG.comboCap);
    this.comboTimer = CONFIG.comboWindowSeconds;
    return CONFIG.grazePoints;
  }

  addWaveClearBonus(wave) {
    const bonus = CONFIG.waves.clearBonusPerWave * wave;
    this.score += bonus;
    return bonus;
  }

  loseLife() {
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    return this.lives;
  }

  update(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
  }

  comboMultiplier() {
    return 1 + (this.combo - 1) * 0.25;
  }

  finish() {
    this.best = Math.max(this.best, this.score);
  }
}
