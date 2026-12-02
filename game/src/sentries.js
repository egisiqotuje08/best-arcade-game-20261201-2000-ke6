// Sentries: the turrets that fill the arena and fire the bolts.
//
// Sentries ring the arena in two bands so the field reads full from wave 1
// and dense by wave 8 (20 turrets). Each fires on its own timer with a
// slight aim spread; from wave 6 every third sentry is armored (2 HP, a
// steel collar). A sentry dies only to its own side's reflected bolts —
// the parry is the kill, which is the whole game in one rule.

import { FIELD, SENTRY, boltKindsForWave, sentriesForWave } from './config.js';
import { spawnBoltAtPlayer } from './bolts.js';
import { randomRange } from './random.js';

let nextSentryId = 1;

export function createSentry(x, y, wave, armored) {
  return {
    id: nextSentryId++,
    x,
    y,
    hp: armored ? 2 : 1,
    armored,
    fireLeft: randomRange(Math.random, 0.7, 2.2),
    barrelAngle: Math.PI / 2,
    flash: 0,
    dead: false,
    wave,
  };
}

/**
 * Lay out a wave's sentries: an outer ring hugging the walls plus an inner
 * ring, jittered by the seeded random so each wave's pattern differs.
 * Wave 8 places 20; the cover shot stages 22 the same way.
 */
export function spawnWaveSentries(random, wave) {
  const count = sentriesForWave(wave);
  const sentries = [];
  const cx = FIELD.width / 2;
  const cy = FIELD.height / 2 + 30;
  for (let i = 0; i < count; i += 1) {
    const ring = i % 2 === 0 ? 0 : 1;
    const slots = Math.ceil(count / 2);
    const t = (Math.floor(i / 2) / slots) * Math.PI * 2 + ring * 0.31;
    const rx = ring === 0 ? 520 : 380;
    const ry = ring === 0 ? 295 : 205;
    const x = cx + Math.cos(t) * rx + randomRange(random, -16, 16);
    const y = cy + Math.sin(t) * ry + randomRange(random, -12, 12);
    const armored = wave >= SENTRY.armoredFromWave && i % 3 === 2;
    const sentry = createSentry(x, y, wave, armored);
    sentry.fireLeft = randomRange(random, 0.8, 2.4);
    sentries.push(sentry);
  }
  return sentries;
}

/** Fire interval shrinks as waves climb, floored so patterns stay readable. */
export function sentryFireSeconds(wave) {
  return Math.max(SENTRY.minFireSeconds, SENTRY.fireSeconds + SENTRY.fireSecondsPerWave * wave);
}

/**
 * Advance sentry timers; each due sentry fires one bolt at the player.
 * Returns the bolts fired this step. Barrels track the player so the
 * next threat is always readable before it launches.
 */
export function stepSentries(random, sentries, dt, wave, playerX, playerY) {
  const fired = [];
  const kinds = boltKindsForWave(wave);
  for (const sentry of sentries) {
    if (sentry.dead) continue;
    sentry.barrelAngle = Math.atan2(playerY - sentry.y, playerX - sentry.x);
    if (sentry.flash > 0) sentry.flash = Math.max(0, sentry.flash - dt * 6);
    sentry.fireLeft -= dt;
    if (sentry.fireLeft <= 0) {
      sentry.fireLeft = sentryFireSeconds(wave) * randomRange(random, 0.82, 1.22);
      sentry.flash = 1;
      fired.push(spawnBoltAtPlayer(random, kinds, sentry.x, sentry.y, playerX, playerY, sentry, SENTRY.aimSpread));
    }
  }
  return fired;
}

/** Damage a sentry with a reflected bolt. Returns true when it dies. */
export function damageSentry(sentry) {
  sentry.hp -= 1;
  sentry.flash = 1;
  if (sentry.hp <= 0) {
    sentry.dead = true;
    return true;
  }
  return false;
}
