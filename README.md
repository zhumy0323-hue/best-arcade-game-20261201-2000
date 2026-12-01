# Ember Chain — Best Arcade Game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zhumy0323-hue/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zhumy0323-hue/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Ember Chain** is an original arcade game for desktop Chrome, built
for the make.fun bounty
[best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000).
One rule, learned in ten seconds: shoot one ember, and every touching
ember of its colour blows up with it. Chain the colours, graze the
embers for bonus points, and survive the escalating waves.

## The game

- **One rule, deep mastery:** each ember has one of four colours. A
  bullet kills one ember; its death detonates every same-colour ember
  within reach, and those kills chain in turn. A well-set field clears
  in a single shot.
- **Scoring that pays for risk:** kills pay base points times a combo
  multiplier that grows with every kill inside the combo window.
  Slipping past an ember without touching it pays a graze bonus.
  Clearing a wave pays a bonus that grows with the wave.
- **Escalating waves:** embers drift down in waves of growing size and
  speed. Wave 2 adds darters that lean toward your ship; wave 3 adds
  splitters that burst into mites; wave 5 adds armoured bulwarks that
  take three hits.
- **Three lives, earned deaths:** a hit costs a life and resets the
  combo, with two seconds of invulnerability to get clear. Lose all
  three and the game is over, with the final score, wave, kills and
  best chain on screen. Restart is instant — Enter or click.
- **Feel:** particles on every pop, screen shake, hit flash, floating
  score popups, a combo meter under the score, and synthesised Web
  Audio sound effects (no audio files).

## Controls

| Action | Key / mouse |
|---|---|
| Move | WASD or arrow keys, or the mouse |
| Fire | Space, or hold the left mouse button |
| Start / restart | Enter or click |
| Pause | P or Esc |
| Mute | M |

## How to run

No build step, no network. Serve `game/` with any static server and open
`game/index.html` in desktop Chrome, for example:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080/
```

## Layout

- `game/index.html` — the page; `game/src/main.js` — game loop and wiring
- `game/src/config.js` — tuning, palette, wave table
- `game/src/random.js` — seeded random numbers
- `game/src/input.js` — keyboard and mouse
- `game/src/player.js` — the ship, its movement and bullets
- `game/src/enemies.js` — enemy kinds, spawning, waves, chain reaction
- `game/src/scoring.js` — score, combo, lives, wave bonuses
- `game/src/particles.js` — explosions, sparks, popups, screen shake
- `game/src/render.js` — background, entities, HUD, title and game-over screens
- `game/src/audio.js` — synthesised sound effects (Web Audio, no files)
- `game/src/shots.js` — deterministic staged screenshots of the real game
- `main.ts` — hands the entry in (`MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `screenshots/` — real renders of the game in a browser
