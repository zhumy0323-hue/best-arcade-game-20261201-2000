// Ember Chain — all canvas drawing.
// One file, one job: background, entities, particles, HUD and screens.
// Nothing here changes game state; it only reads it.

import { PALETTE } from './config.js';
import { mulberry32 } from './random.js';

const HUD_HEIGHT = 56;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.stars = [];
    this.nebulae = [];
    this._seedBackdrop(20261201);
  }

  _seedBackdrop(seed) {
    const rand = mulberry32(seed);
    this.stars = [];
    for (let i = 0; i < 130; i++) {
      this.stars.push({
        x: rand(),
        y: rand(),
        size: 0.6 + rand() * 1.8,
        twinkle: rand() * Math.PI * 2,
        speed: 0.004 + rand() * 0.02,
      });
    }
    this.nebulae = [];
    const hues = ['#3b1d7a', '#0e3a5c', '#5c0e3a', '#123a2a'];
    for (let i = 0; i < 6; i++) {
      this.nebulae.push({
        x: rand(),
        y: rand(),
        radius: 0.18 + rand() * 0.22,
        hue: hues[i % hues.length],
      });
    }
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.canvas.width = Math.floor(width);
    this.canvas.height = Math.floor(height);
  }

  render(state, time) {
    const ctx = this.ctx;
    ctx.save();
    if (state.particles.shake > 0.3) {
      const s = state.particles.shake;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this._drawBackground(ctx, time);
    this._drawPlayerBullets(ctx, state);
    this._drawEnemies(ctx, state, time);
    this._drawPlayer(ctx, state, time);
    this._drawParticles(ctx, state);
    ctx.restore();
    this._drawHud(ctx, state);
    if (state.banner) this._drawBanner(ctx, state);
    if (state.phase === 'title') this._drawTitle(ctx, state);
    if (state.phase === 'over') this._drawGameOver(ctx, state);
    if (state.phase === 'paused') this._drawPaused(ctx, state);
    if (state.particles.flash > 0) {
      ctx.fillStyle = `rgba(255, 84, 112, ${state.particles.flash * 0.5})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  _drawBackground(ctx, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, PALETTE.backgroundTop);
    gradient.addColorStop(1, PALETTE.backgroundBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    for (const nebula of this.nebulae) {
      const radius = nebula.radius * Math.max(this.width, this.height);
      const glow = ctx.createRadialGradient(
        nebula.x * this.width, nebula.y * this.height, 0,
        nebula.x * this.width, nebula.y * this.height, radius,
      );
      glow.addColorStop(0, nebula.hue + '55');
      glow.addColorStop(1, nebula.hue + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.fillStyle = PALETTE.star;
    for (const star of this.stars) {
      const y = ((star.y + time * star.speed) % 1) * this.height;
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.4 + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillRect(star.x * this.width, y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  _drawPlayerBullets(ctx, state) {
    ctx.fillStyle = PALETTE.bullet;
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 8;
    for (const bullet of state.player.bullets) {
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  _emberShape(ctx, enemy, time) {
    const { x, y, radius } = enemy;
    ctx.save();
    ctx.translate(x, y);
    if (enemy.kind === 'darter') {
      ctx.rotate(Math.PI / 2 + Math.sin(enemy.wobblePhase) * 0.3);
      ctx.beginPath();
      ctx.moveTo(0, -radius - 6);
      ctx.lineTo(radius * 0.8, radius);
      ctx.lineTo(0, radius * 0.4);
      ctx.lineTo(-radius * 0.8, radius);
      ctx.closePath();
    } else if (enemy.kind === 'bulwark') {
      const sides = 6;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const angle = (i / sides) * Math.PI * 2 + time * 0.2;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (enemy.kind === 'splitter') {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.moveTo(radius * 0.55, 0);
      ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
    } else {
      const pulse = 1 + Math.sin(time * 5 + enemy.wobblePhase) * 0.08;
      ctx.beginPath();
      ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
    }
    ctx.restore();
  }

  _drawEnemies(ctx, state, time) {
    for (const enemy of state.field.enemies) {
      ctx.save();
      ctx.shadowColor = enemy.colour;
      ctx.shadowBlur = 18;
      ctx.fillStyle = enemy.colour;
      if (enemy.flash > 0) ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.92;
      this._emberShape(ctx, enemy, time);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      // A bright core so each ember reads at a glance, even shrunk.
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, Math.max(2.5, enemy.radius * 0.32), 0, Math.PI * 2);
      ctx.fill();
      // Armoured kinds wear their remaining hits on their face.
      if (enemy.maxHp > 1) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(enemy.radius * 0.7)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(enemy.hp), enemy.x, enemy.y + 1);
      }
      ctx.restore();
    }
  }

  _drawPlayer(ctx, state, time) {
    const player = state.player;
    if (!player.alive) return;
    if (player.isInvulnerable() && Math.floor(time * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    // Engine trail.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = PALETTE.playerTrim;
    for (const dot of player.trail) {
      if (dot.life <= 0) continue;
      ctx.globalAlpha = Math.max(0, dot.life) * 1.6;
      ctx.beginPath();
      ctx.arc(dot.x - player.x, dot.y - player.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowColor = PALETTE.playerTrim;
    ctx.shadowBlur = 16;
    ctx.fillStyle = PALETTE.playerBody;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(13, 12);
    ctx.lineTo(5, 8);
    ctx.lineTo(0, 12);
    ctx.lineTo(-5, 8);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.playerTrim;
    ctx.beginPath();
    ctx.arc(0, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawParticles(ctx, state) {
    for (const spark of state.particles.sparks) {
      ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
      ctx.fillStyle = spark.colour;
      ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const popup of state.particles.popups) {
      ctx.globalAlpha = Math.min(1, popup.life * 1.6);
      ctx.font = popup.big
        ? 'bold 30px sans-serif'
        : 'bold 17px sans-serif';
      ctx.fillStyle = popup.colour;
      ctx.fillText(popup.text, popup.x, popup.y);
    }
    ctx.globalAlpha = 1;
  }

  _drawHud(ctx, state) {
    const scoreboard = state.scoreboard;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 4, 24, 0.72)';
    ctx.fillRect(0, 0, this.width, HUD_HEIGHT);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.fillRect(0, HUD_HEIGHT, this.width, 2);

    // Lives, top left, as little ships.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('LIVES', 18, 20);
    for (let i = 0; i < Math.max(0, scoreboard.lives); i++) {
      const x = 76 + i * 26;
      ctx.fillStyle = i === 0 && scoreboard.lives === 1 ? PALETTE.danger : PALETTE.playerBody;
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x + 8, 26);
      ctx.lineTo(x, 22);
      ctx.lineTo(x - 8, 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '12px sans-serif';
    ctx.fillText(`BEST ${scoreboard.best}`, 18, 42);

    // Score, top centre, the biggest number on screen.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('SCORE', this.width / 2, 15);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(String(scoreboard.score).padStart(6, '0'), this.width / 2, 38);

    // Combo meter under the score.
    if (scoreboard.combo >= 2) {
      const fraction = scoreboard.comboTimer / 2.5;
      const barWidth = 150;
      const x = this.width / 2 - barWidth / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x, HUD_HEIGHT - 8, barWidth, 4);
      ctx.fillStyle = PALETTE.accent;
      ctx.fillRect(x, HUD_HEIGHT - 8, barWidth * fraction, 4);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = PALETTE.accent;
      ctx.fillText(`CHAIN x${scoreboard.combo}  (${scoreboard.comboMultiplier().toFixed(2)}x)`, this.width / 2, HUD_HEIGHT + 16);
    }

    // Wave, top right: one line for the wave, one for the kill count.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`WAVE ${Math.max(1, scoreboard.wave)}`, this.width - 18, 24);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '12px sans-serif';
    ctx.fillText(`${scoreboard.kills} KILLS`, this.width - 18, 46);

    ctx.restore();
  }

  _drawBanner(ctx, state) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = Math.min(1, state.banner.life * 2);
    ctx.font = 'bold 40px sans-serif';
    ctx.fillStyle = state.banner.colour || PALETTE.accent;
    ctx.shadowColor = state.banner.colour || PALETTE.accent;
    ctx.shadowBlur = 24;
    ctx.fillText(state.banner.text, this.width / 2, this.height * 0.32);
    ctx.shadowBlur = 0;
    if (state.banner.sub) {
      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText(state.banner.sub, this.width / 2, this.height * 0.32 + 38);
    }
    ctx.restore();
  }

  _drawTitle(ctx, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 3, 18, 0.62)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff9f1c';
    ctx.shadowColor = '#ff9f1c';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText('EMBER CHAIN', this.width / 2, this.height * 0.30);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Shoot one ember — every touching ember of its colour blows up.', this.width / 2, this.height * 0.30 + 52);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '19px sans-serif';
    ctx.fillText('Chain the colours. Graze the embers for bonus points. Survive the waves.', this.width / 2, this.height * 0.30 + 84);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('ENTER or CLICK to play', this.width / 2, this.height * 0.62);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '16px sans-serif';
    ctx.fillText('Move  WASD / arrows / mouse      Fire  SPACE or hold click      Pause  P      Mute  M', this.width / 2, this.height * 0.62 + 36);
    if (state.scoreboard.best > 0) {
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`BEST SCORE  ${state.scoreboard.best}`, this.width / 2, this.height * 0.62 + 70);
    }
    ctx.restore();
  }

  _drawGameOver(ctx, state) {
    const scoreboard = state.scoreboard;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 2, 10, 0.66)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.danger;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 28;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GAME OVER', this.width / 2, this.height * 0.26);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('FINAL SCORE', this.width / 2, this.height * 0.26 + 58);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(String(scoreboard.score), this.width / 2, this.height * 0.26 + 104);
    ctx.fillStyle = state.newBest ? PALETTE.accent : PALETTE.hudDim;
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(state.newBest ? 'NEW BEST SCORE!' : `BEST  ${scoreboard.best}`, this.width / 2, this.height * 0.26 + 148);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '20px sans-serif';
    ctx.fillText(`WAVE ${scoreboard.wave}   ·   ${scoreboard.kills} KILLS   ·   BEST CHAIN x${scoreboard.bestCombo}`, this.width / 2, this.height * 0.26 + 186);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('ENTER or CLICK to play again — instant restart', this.width / 2, this.height * 0.26 + 232);
    ctx.restore();
  }

  _drawPaused(ctx, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 3, 18, 0.6)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('PAUSED', this.width / 2, this.height * 0.4);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P or Esc to resume', this.width / 2, this.height * 0.4 + 44);
    ctx.restore();
  }
}
