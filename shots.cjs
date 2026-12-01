// Ember Chain — smoke test + screenshot driver.
// Serves game/ over plain HTTP, opens it in headless Chromium, plays it
// with real key presses, reports console/page/network errors, and writes
// the staged screenshots into screenshots/ as JPEGs under the 256 KiB cap.
const { chromium } = require('/home/hatch/workspace/makefun/shots-tool/node_modules/playwright-core');
const http = require('http');
const fs = require('fs');
const path = require('path');

const REPO = '/home/hatch/workspace/makefun/best-arcade-game-20261201-2000';
const GAME = path.join(REPO, 'game');
const OUT = path.join(REPO, 'screenshots');
const SHOTS = JSON.parse(fs.readFileSync(path.join(REPO, 'shots.json'), 'utf8'));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(GAME, path.normalize(p));
  if (!f.startsWith(GAME) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(8124, '127.0.0.1', r));
  const browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',
    args: ['--no-sandbox'],
  });

  const errors = [];
  const requests = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
  page.on('request', (r) => requests.push(r.url()));

  // Smoke test: title, start with Enter, fly and shoot, score moves.
  await page.goto('http://127.0.0.1:8124/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  console.log('TITLE phase=', await page.evaluate(() => window.__ember.phase()));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  console.log('AFTER ENTER phase=', await page.evaluate(() => window.__ember.phase()));
  await page.keyboard.down('Space');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Space');
  const mid = await page.evaluate(() => ({
    phase: window.__ember.phase(),
    score: window.__ember.score(),
    lives: window.__ember.lives(),
    wave: window.__ember.wave(),
    enemies: window.__ember.enemies(),
  }));
  console.log('MID-GAME', JSON.stringify(mid));
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(200);
  console.log('PAUSE phase=', await page.evaluate(() => window.__ember.phase()));
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(200);
  console.log('RESUME phase=', await page.evaluate(() => window.__ember.phase()));
  const external = requests.filter((u) => !u.startsWith('http://127.0.0.1:8124/'));
  console.log('REQUESTS total=', requests.length, 'external=', external.length ? external.join(', ') : 'none');
  console.log('ERRORS:', errors.length ? errors.join(' ; ') : 'none');

  // Screenshots: staged states run live for a moment, then capture.
  fs.mkdirSync(OUT, { recursive: true });
  for (const shot of SHOTS) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    p.on('console', (m) => { if (m.type() === 'error') errors.push(`shot ${shot.name} console: ` + m.text()); });
    p.on('pageerror', (e) => errors.push(`shot ${shot.name} pageerror: ` + e.message));
    await p.goto('http://127.0.0.1:8124/' + shot.query, { waitUntil: 'networkidle' });
    await p.waitForTimeout(shot.query.includes('shot=play') ? 1400 : 1200);
    const file = path.join(OUT, shot.name);
    let quality = 82;
    await p.screenshot({ path: file, type: 'jpeg', quality });
    let size = fs.statSync(file).size;
    while (size > 250 * 1024 && quality > 55) {
      quality -= 8;
      await p.screenshot({ path: file, type: 'jpeg', quality });
      size = fs.statSync(file).size;
    }
    const st = await p.evaluate(() => ({ phase: window.__ember.phase(), score: window.__ember.score(), wave: window.__ember.wave() }));
    console.log(`SHOT ${shot.name} ${size} bytes quality=${quality} phase=${st.phase} score=${st.score} wave=${st.wave}`);
    await p.close();
  }

  console.log('ERRORS AFTER SHOTS:', errors.length ? errors.join(' ; ') : 'none');
  await browser.close();
  server.close();
})().catch((e) => { console.error('DRIVER FAILED', e); process.exit(1); });
