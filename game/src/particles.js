// Ember Chain — particles and floating score text.
// One file, one job: the juice — explosions, sparks, popups, screen shake.

import { EMBER_COLOURS } from './config.js';
import { pick } from './random.js';

export class Particles {
  constructor() {
    this.sparks = [];
    this.popups = [];
    this.shake = 0;
    this.flash = 0;
  }

  reset() {
    this.sparks = [];
    this.popups = [];
    this.shake = 0;
    this.flash = 0;
  }

  explode(x, y, colour, count, rand) {
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const speed = 60 + rand() * 260;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + rand() * 0.45,
        maxLife: 0.8,
        size: 2 + rand() * 3.5,
        colour: rand() < 0.7 ? colour : '#ffffff',
      });
    }
    this.shake = Math.min(this.shake + 5, 12);
  }

  burstRandom(x, y, rand) {
    this.explode(x, y, pick(rand, EMBER_COLOURS), 18, rand);
  }

  popup(x, y, text, colour) {
    this.popups.push({ x, y, text, colour: colour || '#ffffff', life: 1.0 });
    if (this.popups.length > 24) this.popups.shift();
  }

  bigPopup(x, y, text, colour) {
    this.popups.push({ x, y, text, colour: colour || '#ffd166', life: 1.4, big: true });
  }

  hitFlash() {
    this.flash = 0.35;
  }

  update(dt) {
    for (const spark of this.sparks) {
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= 0.92;
      spark.vy *= 0.92;
      spark.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const popup of this.popups) {
      popup.y -= 42 * dt;
      popup.life -= dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
  }
}
