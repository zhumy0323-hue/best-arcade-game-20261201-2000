// Ember Chain — game loop and wiring.
// One file, one job: phases, collisions, wave flow and the frame loop.
// It owns the state object the renderer reads; it never draws itself.

import { CONFIG } from './config.js';
import { mulberry32, randomSeed } from './random.js';
import { Input } from './input.js';
import { Player } from './player.js';
import { EnemyField } from './enemies.js';
import { Scoreboard } from './scoring.js';
import { Particles } from './particles.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { stageShot, exposeForTests } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');

const input = new Input(canvas);
const renderer = new Renderer(canvas);
const sound = new SoundBank();

const state = {
  phase: 'title',
  time: 0,
  player: null,
  field: null,
  scoreboard: new Scoreboard(),
  particles: new Particles(),
  banner: null,
  betweenWaves: 0,
  newBest: false,
  rand: mulberry32(randomSeed()),
  autoPlay: false,
};

function resize() {
  const width = Math.max(CONFIG.minWidth, window.innerWidth);
  const height = Math.max(CONFIG.minHeight, window.innerHeight);
  renderer.resize(width, height);
  if (state.player) state.player.resize(width, height);
  if (state.field) state.field.resize(width, height);
}

function startGame() {
  const { width, height } = renderer;
  state.player = new Player(width, height);
  state.field = new EnemyField(width, height);
  state.scoreboard.reset();
  state.particles.reset();
  state.banner = null;
  state.newBest = false;
  state.rand = mulberry32(randomSeed());
  state.phase = 'playing';
  state.scoreboard.wave = 1;
  state.field.startWave(1, state.rand);
  showBanner('WAVE 1', 'chain the colours — same colour blows up together');
  announce('Wave 1. Score zero, three lives.');
}

function showBanner(text, sub, colour) {
  state.banner = { text, sub: sub || '', colour: colour || '#ffd166', life: 2.2 };
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function endGame() {
  state.phase = 'over';
  state.banner = null;
  state.newBest = state.scoreboard.score > state.scoreboard.best;
  state.scoreboard.finish();
  sound.gameOver();
  announce(`Game over. Final score ${state.scoreboard.score}, wave ${state.scoreboard.wave}.`);
}

function beginWave(wave) {
  state.scoreboard.wave = wave;
  state.field.startWave(wave, state.rand);
  showBanner(`WAVE ${wave}`, wave === 2 ? 'darters lean toward your ship' : wave === 3 ? 'splitters burst into mites' : wave === 5 ? 'bulwarks take three hits' : 'faster, denser, meaner');
}

function updatePlaying(dt) {
  const { player, field, scoreboard, particles } = state;
  player.update(dt, input, sound);
  field.update(dt, state.rand, player);
  scoreboard.update(dt);
  particles.update(dt);

  // Bullets against enemies: one bullet, one ember, then the chain.
  for (const bullet of player.bullets) {
    if (bullet.dead) continue;
    const killed = field.hitAt(bullet, state.rand, (enemy, step) => {
      sound.chainStep(Math.min(step, 12));
    });
    if (killed.length > 0) {
      const first = killed[0];
      for (let i = 0; i < killed.length; i++) {
        const enemy = killed[i];
        const gained = scoreboard.addKill(enemy, i > 0);
        particles.explode(enemy.x, enemy.y, enemy.colour, enemy.kind === 'bulwark' ? 26 : 14, state.rand);
        particles.popup(enemy.x, enemy.y - 10, `+${gained}`, enemy.colour);
        if (enemy.kind === 'splitter') field.splitMite(enemy, state.rand);
      }
      if (killed.length >= 3) {
        particles.bigPopup(player.x, player.y - 60, `CHAIN x${scoreboard.combo}!`, '#ffd166');
      }
      sound.pop();
    }
  }

  // Enemies against the ship, and the graze bonus for close calls.
  if (player.alive) {
    for (const enemy of field.enemies) {
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const dist = Math.hypot(dx, dy);
      const touch = enemy.radius + player.radius - 2;
      if (dist < touch) {
        enemy.dead = true;
        particles.explode(enemy.x, enemy.y, enemy.colour, 20, state.rand);
        if (player.hit()) {
          sound.playerHit();
          particles.hitFlash();
          const lives = scoreboard.loseLife();
          particles.bigPopup(player.x, player.y - 50, lives > 0 ? 'HIT!' : 'SHIP DOWN', '#ff5470');
          if (lives <= 0) {
            player.destroy();
            particles.burstRandom(player.x, player.y, state.rand);
            endGame();
            return;
          }
        }
      } else if (!enemy.grazed && dist < CONFIG.grazeRadius + enemy.radius) {
        enemy.grazed = true;
        const gained = scoreboard.addGraze();
        particles.popup(player.x, player.y - 34, `GRAZE +${gained}`, '#a6ff4f');
        sound.graze();
      }
    }
  }

  // Wave cleared: bonus, banner, next wave after a breath.
  if (field.isWaveCleared()) {
    const bonus = scoreboard.addWaveClearBonus(state.scoreboard.wave);
    sound.waveClear();
    showBanner(`WAVE ${state.scoreboard.wave} CLEAR`, `bonus +${bonus}`, '#a6ff4f');
    field.waveActive = false;
    state.betweenWaves = 2.4;
  }
  if (!field.waveActive && state.phase === 'playing') {
    state.betweenWaves -= dt;
    if (state.betweenWaves <= 0) beginWave(state.scoreboard.wave + 1);
  }

  if (state.banner) {
    state.banner.life -= dt;
    if (state.banner.life <= 0) state.banner = null;
  }
}

// The demo pilot: only in ?shot=play, so the staged screenshots show a
// ship that actually flies and shoots instead of a frozen frame.
function autoPilot(dt) {
  const { player, field } = state;
  if (!player || !player.alive || field.enemies.length === 0) return;
  let nearest = field.enemies[0];
  for (const enemy of field.enemies) {
    if (enemy.y > nearest.y) nearest = enemy;
  }
  const dx = nearest.x - player.x;
  const dy = (nearest.y + 120) - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 12) {
    player.x += (dx / dist) * 460 * dt;
    player.y += (dy / dist) * 460 * dt;
    player.x = Math.min(Math.max(player.x, 20), renderer.width - 20);
    player.y = Math.min(Math.max(player.y, 64), renderer.height - 20);
  }
  player.fireTimer -= dt;
  if (player.fireTimer <= 0) {
    player.fireTimer = CONFIG.player.fireInterval;
    player.bullets.push({
      x: player.x,
      y: player.y - 18,
      vy: -CONFIG.player.bulletSpeed,
      radius: CONFIG.player.bulletRadius,
      dead: false,
    });
    player.bullets.push({
      x: player.x - 9,
      y: player.y - 8,
      vy: -CONFIG.player.bulletSpeed,
      vx: -60,
      radius: CONFIG.player.bulletRadius - 1,
      dead: false,
    });
    player.bullets.push({
      x: player.x + 9,
      y: player.y - 8,
      vy: -CONFIG.player.bulletSpeed,
      vx: 60,
      radius: CONFIG.player.bulletRadius - 1,
      dead: false,
    });
    sound.shoot();
  }
}

function handlePhaseKeys() {
  if (input.wasPressed('Enter') || input.wasPressed('NumpadEnter') || input.wasPressed('Mouse')) {
    sound.unlock();
    if (state.phase === 'title' || state.phase === 'over') startGame();
  }
  if (input.wasPressed('KeyM')) {
    sound.unlock();
    const muted = sound.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (state.phase === 'playing' && (input.wasPressed('KeyP') || input.wasPressed('Escape'))) {
    state.phase = 'paused';
    announce('Paused.');
  } else if (state.phase === 'paused' && (input.wasPressed('KeyP') || input.wasPressed('Escape'))) {
    state.phase = 'playing';
    announce('Resumed.');
  }
}

let lastTimestamp = 0;
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  state.time += dt;

  handlePhaseKeys();
  if (state.phase === 'playing') {
    if (state.autoPlay) autoPilot(dt);
    updatePlaying(dt);
  } else if (state.phase === 'title' || state.phase === 'over') {
    state.particles.update(dt);
    if (state.field) state.field.update(dt, state.rand, state.player);
  }

  renderer.render(state, state.time);
  input.endFrame();
  requestAnimationFrame(frame);
}

resize();
window.addEventListener('resize', resize);

// A staged screenshot (?shot=start|play|over) sets up a real game state
// from the game's own code, then the loop runs it live.
stageShot(state, { startGame, showBanner, resize });
if (state.phase === 'title' && !state.player) {
  state.player = new Player(renderer.width, renderer.height);
  state.field = new EnemyField(renderer.width, renderer.height);
}
exposeForTests(state);
requestAnimationFrame(frame);
