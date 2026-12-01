// Ember Chain — the player ship.
// One file, one job: movement, firing, hit state and the ship's own bullets.

import { CONFIG } from './config.js';

export class Player {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.reset();
  }

  reset() {
    this.x = this.width / 2;
    this.y = this.height - 90;
    this.vx = 0;
    this.vy = 0;
    this.radius = CONFIG.player.radius;
    this.fireTimer = 0;
    this.invulnerable = 0;
    this.alive = true;
    this.bullets = [];
    this.trail = [];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.x = Math.min(Math.max(this.x, 24), width - 24);
    this.y = Math.min(Math.max(this.y, 24), height - 24);
  }

  // Keyboard steers; the mouse steers too when it moves and no key is held.
  update(dt, input, sound) {
    if (!this.alive) return;
    const move = input.moveVector();
    const speed = CONFIG.player.speed;
    if (move.x !== 0 || move.y !== 0) {
      this.vx = move.x * speed;
      this.vy = move.y * speed;
    } else if (input.mouseInside) {
      const dx = input.mouseX - this.x;
      const dy = input.mouseY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const pull = Math.min(1, dist / 90) * speed;
        this.vx = (dx / dist) * pull;
        this.vy = (dy / dist) * pull;
      } else {
        this.vx = 0;
        this.vy = 0;
      }
    } else {
      this.vx = 0;
      this.vy = 0;
    }
    this.x = Math.min(Math.max(this.x + this.vx * dt, 20), this.width - 20);
    // The ship flies the whole arena, but never under the HUD bar.
    this.y = Math.min(Math.max(this.y + this.vy * dt, 64), this.height - 20);

    this.trail.push({ x: this.x, y: this.y + 14, life: 0.25 });
    if (this.trail.length > 14) this.trail.shift();
    for (const dot of this.trail) dot.life -= dt;

    if (this.invulnerable > 0) this.invulnerable -= dt;

    this.fireTimer -= dt;
    if (input.firing() && this.fireTimer <= 0) {
      this.fireTimer = CONFIG.player.fireInterval;
      this.bullets.push({
        x: this.x,
        y: this.y - 18,
        vy: -CONFIG.player.bulletSpeed,
        radius: CONFIG.player.bulletRadius,
        dead: false,
      });
      this.bullets.push({
        x: this.x - 9,
        y: this.y - 8,
        vy: -CONFIG.player.bulletSpeed,
        vx: -60,
        radius: CONFIG.player.bulletRadius - 1,
        dead: false,
      });
      this.bullets.push({
        x: this.x + 9,
        y: this.y - 8,
        vy: -CONFIG.player.bulletSpeed,
        vx: 60,
        radius: CONFIG.player.bulletRadius - 1,
        dead: false,
      });
      sound.shoot();
    }

    for (const bullet of this.bullets) {
      bullet.y += bullet.vy * dt;
      if (bullet.vx) bullet.x += bullet.vx * dt;
      if (bullet.y < -20) bullet.dead = true;
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  hit() {
    if (this.invulnerable > 0 || !this.alive) return false;
    this.invulnerable = CONFIG.player.invulnerableSeconds;
    return true;
  }

  destroy() {
    this.alive = false;
  }

  isInvulnerable() {
    return this.invulnerable > 0;
  }
}
