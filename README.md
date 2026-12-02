# SALT MIRROR — parry-only arena

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/egisiqotuje08/best-arcade-game-20261201-2000-ke6/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/egisiqotuje08/best-arcade-game-20261201-2000-ke6/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

You have no weapon. Sentries ring a bright salt arena and fire; your only
move is a mouse-aimed mirror wedge that sends their bolts back. Catch a
bolt inside 120 ms of impact and the parry is PERFECT: double pay, a
salt-glass fracture cracks across the arena, and the chain climbs toward
x8. Graze a bolt that whips past for risk pay. Fill the shatter meter and
your next parry bursts a shatterwave that clears every bolt around you.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and
visit http://localhost:8080). No network, no build step, no assets — every
sprite is drawn in code.

- **WASD / arrows** — move
- **Mouse** — aim the mirror wedge (it snaps to your cursor the same frame)
- **Click / Space** — parry (sampled before the collision pass, so the
  wedge answers in the frame you press; the white flash proves it)
- **1 / 2 / 3** — pick a draft upgrade between waves, **0** skips (+15 salt)
- **R** — instant restart, **P** — pause

## The game

- **6 bolt kinds**, each with its own silhouette: NEEDLE (fast triangle),
  ORB (slow ring), SHARD (wall-bouncing diamond), SEEKER (homing
  arrowhead), SPLITTER (double dot that bursts in two), LANCE
  (telegraphed bar). The nearest threat wears a white NEAREST rim.
- **Waves escalate readably**: 6 sentries on wave 1, 20 on wave 8, armored
  sentries from wave 6, faster fire every wave.
- **THE GLAZIER** owns every 5th wave: orb rings, lance fans and seeker
  volleys with summoned sentries, on a named 3-beat clock.
- **Draft 9 upgrades** paid in salt: wider wedge, longer perfect window
  (120 ms → 170 ms), chain insurance, shatter reach, extra lives.
- **Scoring pays for risk**: perfect catches x2, knife-range RISK bonuses,
  grazes, and a chain multiplier to x8 that a hit breaks.
- **Every death names its killer** ("SHATTERED BY SEEKER"), and the
  game-over screen shows the final score and run statistics.

## Structure

`game/src/` holds 15 single-job files: `config.js` (tuning tables),
`random.js` (seeded RNG), `input.js` (same-frame parry sampling),
`mirror.js` (wedge snap, flash, shatterwave), `bolts.js` (6 bolt kinds),
`sentries.js`, `boss.js` (THE GLAZIER), `parry.js` (reflect/perfect/
chain/graze scoring), `fracture.js` (salt-glass effect), `draft.js`
(upgrades), `world.js` (step order: sample → snap → flash → collide),
`render.js` (arena drawing), `hud.js` (HUD and screens), `shots.js`
(screenshot staging), `main.js` (loop and autopilot).

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun
library. Outside the grader: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Test hooks

`?seed=N` fixes the waves. `?shot=cover|boss|draft|over&seed=7` stages the
four screenshots. `?auto=1&speed=6` runs the autopilot soak (it plays
through the same input interface as a human and reaches wave 9+).
