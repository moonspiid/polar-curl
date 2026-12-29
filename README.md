# Polar Curl — Magnetic Bonspiel

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/moonspiid/polar-curl/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/moonspiid/polar-curl/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original offline curling game for desktop browsers: **every stone carries a magnetic pole, and every nearby pair draws a glowing arc across the sheet.** Opposite poles pull stones together; equal poles push them apart. Choose your polarity before each throw, set four weights, curl the stone, and sweep to carve a golden lane that straightens the line.

## Features

- **Visible in one second:** large gold arcs (attraction) and cyan arcs (repulsion) between stones, animated with directional chevrons.
- **Oversized house:** twice the usual share of the frame, with four crisp rings and a highlighted button.
- **Real curling physics:** friction, spin-driven curl that grows as the stone slows, elastic take-outs, sweeping that lowers friction and straightens the line, and pairwise magnetic acceleration.
- **Complete match:** 6 ends, 8 stones per team, hammer and last-stone advantage, blank ends, full line score, and a tactical AI skip that simulates candidate magnetic shots.
- **Keyboard and mouse:** mouse aim, keys `1`–`4` for weight, `Q`/`E` for polarity, `Z`/`X` for curl direction, `Enter` or click to release, hold `Space` or drag to sweep, `M` to mute.
- **Original presentation:** procedural WebAudio stone rumble, impact clacks, sweep swish and magnet tones; aurora-lit arena boards, pebbled ice and granite stones with polarity cores.
- **Offline static files:** `game/index.html` loads only local ES modules; no network request, no build step, no external library.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshot presets use the real game engine: `http://localhost:8080/?shot=1` through `?shot=4`.

## Build the submission dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.

## Architecture

| File | Job |
| --- | --- |
| `game/index.html` | Full-viewport canvas entrypoint |
| `game/src/config.js` | Rink geometry, teams, magnet and physics tuning |
| `game/src/physics.js` | Stone motion, curl, sweeping, magnet forces, collisions |
| `game/src/scoring.js` | House measurement and end score |
| `game/src/state.js` | Match state, delivery order, AI simulation hook |
| `game/src/ai.js` | Tactical skip search over magnetic shot candidates |
| `game/src/render-ice.js` | Sheet, oversized house, pebble texture and aim guide |
| `game/src/render-effects.js` | Magnet arcs, stones, brush trails, shockwaves, particles |
| `game/src/render-hud.js` | Score, end/hammer, action banner, controls, scorecard |
| `game/src/input.js` | Mouse and keyboard controls |
| `game/src/audio.js` | Procedural WebAudio effects |
| `game/src/game.js` | Main loop, turn flow and genuine screenshot presets |
| `main.ts` | Copies game/screenshots and writes `dossier.json` |

## Verification

```sh
npm test                 # physics + scoring unit tests
node tools/shots.mjs     # four real Chrome CDP captures
node tools/playtest.mjs  # real mouse/keyboard playtest
node tools/test-build.mjs # deterministic dossier build
```

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=moonspiid&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
