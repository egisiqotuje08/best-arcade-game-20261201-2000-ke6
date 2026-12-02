// THE GLAZIER: the boss that owns every fifth wave.
//
// Three readable beats cycle on a fixed clock: RING (a full circle of
// orbs), LANCES (five telegraphed bars), SEEKERS (a homing volley plus
// summoned sentries). The beat banner names what is coming, so the
// escalation is always readable. Reflected bolts chip its health bar;
// killing it pays 5,000 and opens the draft.

import { BOSS } from './config.js';
import { spawnBolt } from './bolts.js';
import { createSentry } from './sentries.js';

export function createBoss(bossIndex) {
  const maxHp = BOSS.baseHp + BOSS.hpPerBoss * bossIndex;
  return {
    x: 640,
    y: 190,
    radius: BOSS.radius,
    hp: maxHp,
    maxHp,
    beat: 0,
    beatLeft: 1.2,
    beatName: 'RING',
    flash: 0,
    dead: false,
    index: bossIndex,
  };
}

export const BOSS_BEATS = ['RING', 'LANCES', 'SEEKERS'];

/**
 * Advance the boss clock; when a beat falls due, fire it and return the
 * bolts (and any summoned sentries) it produced.
 */
export function stepBoss(random, boss, dt, playerX, playerY) {
  const fired = [];
  const summoned = [];
  if (!boss || boss.dead) return { fired, summoned };
  if (boss.flash > 0) boss.flash = Math.max(0, boss.flash - dt * 5);
  boss.beatLeft -= dt;
  if (boss.beatLeft > 0) return { fired, summoned };

  boss.beatName = BOSS_BEATS[boss.beat % BOSS_BEATS.length];
  boss.beat += 1;
  boss.beatLeft = BOSS.beatSeconds;

  if (boss.beatName === 'RING') {
    const count = 18;
    const offset = random() * Math.PI * 2;
    for (let i = 0; i < count; i += 1) {
      const angle = offset + (i / count) * Math.PI * 2;
      fired.push(spawnBolt(1, boss.x + Math.cos(angle) * 70, boss.y + Math.sin(angle) * 70, angle, boss));
    }
  } else if (boss.beatName === 'LANCES') {
    for (let i = 0; i < 5; i += 1) {
      const spread = (i - 2) * 0.17;
      const angle = Math.atan2(playerY - boss.y, playerX - boss.x) + spread;
      const lance = spawnBolt(5, boss.x, boss.y + 40, angle, boss);
      lance.telegraphAngle = angle;
      fired.push(lance);
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      const angle = Math.atan2(playerY - boss.y, playerX - boss.x) + (i - 2.5) * 0.22;
      fired.push(spawnBolt(3, boss.x, boss.y + 50, angle, boss));
    }
    for (let i = 0; i < 4; i += 1) {
      const angle = (i / 4) * Math.PI * 2 + 0.4;
      summoned.push(createSentry(boss.x + Math.cos(angle) * 210, boss.y + 130 + Math.sin(angle) * 60, 5, false));
    }
  }
  return { fired, summoned };
}

/** Chip the boss with a reflected bolt. Returns true on the killing blow. */
export function damageBoss(boss) {
  boss.hp -= 1;
  boss.flash = 1;
  if (boss.hp <= 0) {
    boss.dead = true;
    return true;
  }
  return false;
}
