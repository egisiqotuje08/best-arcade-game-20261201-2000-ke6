// The six bolt kinds: spawn, flight behaviour and reflection.
//
// Every kind reads at a glance by silhouette alone: NEEDLE a fast thin
// triangle, ORB a slow fat ring, SHARD a wall-bouncing diamond, SEEKER a
// homing arrowhead, SPLITTER a double dot that bursts into two needles,
// LANCE a long telegraphed bar. Hostile bolts fly at the player; a
// reflected bolt turns friendly, speeds up and homes back to the sentry
// (or boss) that fired it — the player has no gun, the enemy's own bolts
// are the only weapon.

import { BOLT_KINDS, FIELD } from './config.js';
import { pickRandom, randomRange } from './random.js';

let nextBoltId = 1;

export function spawnBolt(kindIndex, x, y, angle, owner) {
  const kind = BOLT_KINDS[kindIndex];
  return {
    id: nextBoltId++,
    kind: kindIndex,
    x,
    y,
    vx: Math.cos(angle) * kind.speed,
    vy: Math.sin(angle) * kind.speed,
    angle,
    owner,
    friendly: false,
    age: 0,
    bouncesLeft: kind.bounces || 0,
    splitDone: false,
    grazed: false,
    telegraphLeft: kind.telegraphSeconds || 0,
    telegraphAngle: angle,
    dead: false,
  };
}

/** Spawn one bolt aimed at the player with a little spread. */
export function spawnBoltAtPlayer(random, kinds, fromX, fromY, playerX, playerY, owner, spread) {
  const kindIndex = pickRandom(random, kinds);
  const base = Math.atan2(playerY - fromY, playerX - fromX);
  const angle = base + randomRange(random, -spread, spread);
  return spawnBolt(kindIndex, fromX, fromY, angle, owner);
}

/** Turn a hostile bolt friendly: faster, aimed back at whoever fired it. */
export function reflectBoltToSender(bolt, targetX, targetY) {
  const angle = Math.atan2(targetY - bolt.y, targetX - bolt.x);
  const speed = BOLT_KINDS[bolt.kind].speed * 1.45;
  bolt.vx = Math.cos(angle) * speed;
  bolt.vy = Math.sin(angle) * speed;
  bolt.angle = angle;
  bolt.friendly = true;
  bolt.telegraphLeft = 0;
  bolt.grazed = true;
  return bolt;
}

/**
 * Advance every bolt one step: seekers steer, shards bounce off the arena
 * walls, splitters burst into two needles, lances wait out their
 * telegraph then launch. Returns any new bolts born this step (splits).
 */
export function stepBolts(bolts, dt, playerX, playerY) {
  const born = [];
  for (const bolt of bolts) {
    if (bolt.dead) continue;
    bolt.age += dt;
    const kind = BOLT_KINDS[bolt.kind];

    if (bolt.telegraphLeft > 0) {
      bolt.telegraphLeft -= dt;
      if (bolt.telegraphLeft <= 0) {
        bolt.vx = Math.cos(bolt.telegraphAngle) * kind.speed;
        bolt.vy = Math.sin(bolt.telegraphAngle) * kind.speed;
        bolt.angle = bolt.telegraphAngle;
      }
      continue;
    }

    if (kind.id === 'SEEKER' && !bolt.friendly) {
      const want = Math.atan2(playerY - bolt.y, playerX - bolt.x);
      let diff = want - bolt.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-kind.turnRate * dt, Math.min(kind.turnRate * dt, diff));
      bolt.angle += turn;
      bolt.vx = Math.cos(bolt.angle) * kind.speed;
      bolt.vy = Math.sin(bolt.angle) * kind.speed;
    }

    if (kind.id === 'SPLITTER' && !bolt.splitDone && bolt.age >= kind.splitAfter) {
      bolt.splitDone = true;
      bolt.dead = true;
      for (const offset of [-0.34, 0.34]) {
        const child = spawnBolt(0, bolt.x, bolt.y, bolt.angle + offset, bolt.owner);
        child.friendly = bolt.friendly;
        if (bolt.friendly) {
          child.vx = Math.cos(child.angle) * BOLT_KINDS[0].speed * 1.45;
          child.vy = Math.sin(child.angle) * BOLT_KINDS[0].speed * 1.45;
        }
        born.push(child);
      }
      continue;
    }

    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    bolt.angle = Math.atan2(bolt.vy, bolt.vx);

    const minX = FIELD.wall + kind.radius;
    const maxX = FIELD.width - FIELD.wall - kind.radius;
    const minY = FIELD.wall + kind.radius;
    const maxY = FIELD.height - FIELD.wall - kind.radius;
    if (kind.id === 'SHARD' && bolt.bouncesLeft > 0) {
      if (bolt.x < minX || bolt.x > maxX) {
        bolt.vx = -bolt.vx;
        bolt.x = Math.max(minX, Math.min(maxX, bolt.x));
        bolt.bouncesLeft -= 1;
      }
      if (bolt.y < minY || bolt.y > maxY) {
        bolt.vy = -bolt.vy;
        bolt.y = Math.max(minY, Math.min(maxY, bolt.y));
        bolt.bouncesLeft -= 1;
      }
    } else if (bolt.x < minX - 30 || bolt.x > maxX + 30 || bolt.y < minY - 30 || bolt.y > maxY + 30) {
      bolt.dead = true;
    }
  }
  return born;
}

/** Seconds until a bolt reaches the player at its current closing speed. */
export function boltTimeToImpact(bolt, playerX, playerY) {
  const dx = playerX - bolt.x;
  const dy = playerY - bolt.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return 0;
  const closing = (bolt.vx * dx + bolt.vy * dy) / dist;
  if (closing <= 1) return Infinity;
  return dist / closing;
}

/** The nearest hostile bolt — the one that wears the white NEAREST rim. */
export function nearestHostileBolt(bolts, playerX, playerY) {
  let best = null;
  let bestDist = Infinity;
  for (const bolt of bolts) {
    if (bolt.dead || bolt.friendly || bolt.telegraphLeft > 0) continue;
    const dist = Math.hypot(bolt.x - playerX, bolt.y - playerY);
    if (dist < bestDist) {
      bestDist = dist;
      best = bolt;
    }
  }
  return best;
}
