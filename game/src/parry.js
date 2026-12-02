// The parry pass: reflections, perfects, chain, graze, risk and damage.
//
// This runs AFTER the input sample and the wedge snap of the same frame
// (world.step enforces the order), so a press is judged against the bolts
// exactly where they are when the player pressed. Scoring pays for risk:
// a catch inside the 120 ms perfect window pays x2 and cracks the
// salt-glass fracture; a catch at knife range adds a RISK bonus; a graze
// (a bolt that whips past without touching) pays without any parry at
// all. Every reflect feeds the chain toward x8; a hit breaks it.

import { BOLT_KINDS, MIRROR, PLAYER, SALT, SCORE, SHATTER } from './config.js';
import { boltTimeToImpact, reflectBoltToSender } from './bolts.js';
import { feedShatterMeter, pointInsideWedge } from './mirror.js';
import { damageBoss } from './boss.js';
import { damageSentry } from './sentries.js';

export function createScoreState() {
  return {
    score: 0,
    salt: 0,
    chain: 0,
    chainLeft: 0,
    bestChain: 0,
    perfects: 0,
    parries: 0,
    grazes: 0,
    shatters: 0,
    kills: 0,
    saltEarned: 0,
    killer: '',
  };
}

export function chainMultiplier(state) {
  return Math.max(1, Math.min(MIRROR.maxChain, state.chain));
}

function addScore(state, points) {
  state.score += points;
  return points;
}

function addSalt(state, amount, doubled) {
  const gained = doubled ? amount * 2 : amount;
  state.salt += gained;
  state.saltEarned += gained;
  return gained;
}

/**
 * Judge one hostile bolt against the open wedge. A bolt inside the sector
 * while the parry is open is reflected back at its sender. The catch is
 * PERFECT when the bolt was inside the perfect window of impact, and a
 * RISK catch when it was already at knife range. Returns an event object
 * the world turns into popups, fracture bursts and hit-stop.
 */
export function judgeBoltAgainstWedge(world, bolt) {
  const { player, mirror, scoreState, upgrades } = world;
  const reach = MIRROR.reach + BOLT_KINDS[bolt.kind].radius;
  const halfAngle = MIRROR.halfAngle + (upgrades.wide ? 0.16 : 0);
  if (!pointInsideWedge(mirror, player.x, player.y, bolt.x, bolt.y, reach, halfAngle)) return null;

  const dist = Math.hypot(bolt.x - player.x, bolt.y - player.y);
  const impact = boltTimeToImpact(bolt, player.x, player.y);
  const perfectWindow = upgrades.lens ? 0.17 : MIRROR.perfectSeconds;
  const perfect = impact <= perfectWindow || dist <= 66;
  const risk = dist <= MIRROR.riskRadius;

  const owner = bolt.owner;
  const targetX = owner && !owner.dead ? owner.x : bolt.x + Math.cos(mirror.angle) * 400;
  const targetY = owner && !owner.dead ? owner.y : bolt.y + Math.sin(mirror.angle) * 400;
  reflectBoltToSender(bolt, targetX, targetY);

  scoreState.chain = Math.min(MIRROR.maxChain, scoreState.chain + 1);
  scoreState.chainLeft = MIRROR.chainSeconds;
  scoreState.bestChain = Math.max(scoreState.bestChain, scoreState.chain);
  scoreState.parries += 1;
  const mult = chainMultiplier(scoreState);
  let points = BOLT_KINDS[bolt.kind].base * mult;
  if (perfect) {
    points *= 2;
    scoreState.perfects += 1;
    feedShatterMeter(mirror, SHATTER.perPerfect);
  }
  let riskPoints = 0;
  if (risk) riskPoints = addScore(scoreState, SCORE.riskBonus * mult);
  addScore(scoreState, points);
  return { type: 'reflect', bolt, perfect, risk, points, riskPoints, mult, x: bolt.x, y: bolt.y };
}

/**
 * Graze check: a hostile bolt that passes inside the graze radius without
 * hitting pays once. Grazing is the purest risk pay in the game — no
 * parry spent, the bolt nearly touched you.
 */
export function judgeGraze(world, bolt) {
  const { player, mirror, scoreState, upgrades } = world;
  if (bolt.grazed || bolt.friendly || bolt.telegraphLeft > 0) return null;
  const dist = Math.hypot(bolt.x - player.x, bolt.y - player.y);
  const grazeRadius = MIRROR.grazeRadius + (upgrades.magnet ? 20 : 0);
  if (dist > grazeRadius || dist <= PLAYER.radius + BOLT_KINDS[bolt.kind].radius) return null;
  bolt.grazed = true;
  scoreState.grazes += 1;
  const mult = chainMultiplier(scoreState);
  const points = addScore(scoreState, SCORE.graze * mult * (upgrades.magnet ? 2 : 1));
  feedShatterMeter(mirror, SHATTER.perGraze);
  return { type: 'graze', points, mult, x: bolt.x, y: bolt.y };
}

/** A friendly bolt reaching a sentry or the boss: the kill the parry bought. */
export function judgeFriendlyHit(world, bolt) {
  const { scoreState, mirror, upgrades } = world;
  const mult = chainMultiplier(scoreState);
  if (world.boss && !world.boss.dead) {
    const dist = Math.hypot(bolt.x - world.boss.x, bolt.y - world.boss.y);
    if (dist <= world.boss.radius + BOLT_KINDS[bolt.kind].radius) {
      bolt.dead = true;
      const killed = damageBoss(world.boss);
      const points = addScore(scoreState, killed ? 5000 : 200 * mult);
      if (killed) {
        scoreState.kills += 1;
        addSalt(scoreState, SALT.perWaveClear * 2, upgrades.double);
      }
      return { type: killed ? 'bossKill' : 'bossHit', points, x: bolt.x, y: bolt.y };
    }
  }
  for (const sentry of world.sentries) {
    if (sentry.dead) continue;
    const dist = Math.hypot(bolt.x - sentry.x, bolt.y - sentry.y);
    if (dist <= 24 + BOLT_KINDS[bolt.kind].radius) {
      bolt.dead = true;
      const killed = damageSentry(sentry);
      if (!killed) return { type: 'sentryHit', points: 0, x: bolt.x, y: bolt.y };
      scoreState.kills += 1;
      const perfectKill = bolt.age < 0.5;
      const points = addScore(scoreState, SCORE.killBonus * mult);
      addSalt(scoreState, perfectKill ? SALT.perPerfectKill : SALT.perKill, upgrades.double);
      feedShatterMeter(mirror, SHATTER.perKill);
      return { type: 'kill', points, x: sentry.x, y: sentry.y };
    }
  }
  return null;
}

/**
 * A hostile bolt reaching the player: lose a life, break the chain (or
 * halve it with CHAIN KEEPER), and name the killer bolt for the banner
 * and the game-over screen. Every death has a clear reason.
 */
export function judgePlayerHit(world, bolt) {
  const { player, scoreState, upgrades } = world;
  if (player.invulnerableLeft > 0) return null;
  const dist = Math.hypot(bolt.x - player.x, bolt.y - player.y);
  if (dist > PLAYER.radius + BOLT_KINDS[bolt.kind].radius) return null;
  bolt.dead = true;
  player.lives -= 1;
  player.invulnerableLeft = PLAYER.invulnerableSeconds;
  scoreState.killer = BOLT_KINDS[bolt.kind].id;
  if (upgrades.keeper) scoreState.chain = Math.floor(scoreState.chain / 2);
  else scoreState.chain = 0;
  scoreState.chainLeft = 0;
  return { type: 'hurt', killer: scoreState.killer, livesLeft: player.lives, x: player.x, y: player.y };
}

/** Shatterwave kills: every hostile bolt inside the ring dies for points. */
export function judgeShatterwave(world, ring) {
  const { scoreState } = world;
  const events = [];
  const mult = chainMultiplier(scoreState);
  for (const bolt of world.bolts) {
    if (bolt.dead || bolt.friendly) continue;
    const dist = Math.hypot(bolt.x - ring.x, bolt.y - ring.y);
    if (dist <= ring.maxRadius) {
      bolt.dead = true;
      const points = addScore(scoreState, SHATTER.pointsPerBolt * mult);
      events.push({ type: 'shatterKill', points, x: bolt.x, y: bolt.y });
    }
  }
  scoreState.shatters += 1;
  return events;
}

/** Chain decay: the multiplier holds for chainSeconds after each reflect. */
export function stepChainTimer(scoreState, dt) {
  if (scoreState.chainLeft > 0) {
    scoreState.chainLeft -= dt;
    if (scoreState.chainLeft <= 0) scoreState.chain = 0;
  }
}
