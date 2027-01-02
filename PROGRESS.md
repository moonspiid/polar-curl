# Progress — Polar Curl visual refonte (branch `refonte`)

## Done (each step tested and committed)
1. `430a57d` — Full-sheet framing: no camera zoom/pan crop, banner moved below the arena boards.
2. `7d2c8a0` — Night arena: animated aurora around the rim, crowd in tiered stands, sweeping spotlights, light ice reflections.
3. `ce3c602` — Two crisp magnetic arc colors (amber = attract, cyan = repel), double-ring shockwave + sharp ice shards, real double ejection recorded from physics `out` events.
4. `b01d039` — Compact HUD in the margins, `SOUND ON` fully inside its frame, horizontal victory scorecard below the rink, `tools/shots.mjs` verifies 1280×720, size and real engine state.
5. `HEAD` — Ice contrast + side aurora curtains (visual QA refinement).

## Verification
- `npm test`: 9/9 pass.
- `node tools/shots.mjs`: 4 genuine 1280×720 JPEGs (< 256 KiB), 0 console errors; shot 2 has 2 real ejected stones, shot 3 has 241 brush marks, shot 4 is the real `match` scorecard.
- `node tools/test-build.mjs`: deterministic hand-in (2 runs byte-identical).
- Official kit `check`: all offline file/gate checks pass; only `transcripts_present` (bundle needed at submission) and GitHub-side checks remain.
- Visual QA on all 4 captures: PASS on framing, decor, effects, HUD, scorecard.

## Quota and remaining work
- Quota not close: 0 entries today (10/day cap), 1 curling entry so far (20 total cap), deadline 2027-01-04T21:25:00Z (2+ days away).
- Not submitted, as requested. Remaining before any submission: push `refonte` to GitHub, create the transcript bundle (`node cli/makefun.mjs bundle --repo ... --system-prompt <file> --effort <level> --out transcripts.tar.gz`, after subagents finish), run `check --transcripts`, and wait for explicit approval ("Approuves-tu la soumission ?").
