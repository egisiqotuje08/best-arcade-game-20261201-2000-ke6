// The world: player, waves, and the one step order that makes v3 answer
// in the same frame.
//
// step() runs in this exact order every frame:
//   1. sampleParryInputBeforeCollision() — drain the parry press queue
//   2. snapMirrorWedgeSameFrame()        — wedge onto the aim, no lag
//   3. open the parry + flashWedgeOnParry() — wedge lights this frame
//   4. shatterwave, player movement, bolt flight
//   5. collision pass: wedge catches, grazes, kills, player hits
// Because 1-3 happen before 5, a press is judged against the bolts where
// they stand in the frame the player pressed. That is the whole fix.

import { BOSS, FIELD, MIRROR, PLAYER, SALT, SHATTER } from './config.js';
import { createMirror, fireShatterwave, openParryFromPress, snapMirrorWedgeSameFrame, stepMirrorTimers } from './mirror.js';
import { stepBolts } from './bolts.js';
import { spawnWaveSentries, stepSentries } from './sentries.js';
import { createBoss, stepBoss } from './boss.js';
import {
  createScoreState,
  judgeBoltAgainstWedge,
  judgeFriendlyHit,
  judgeGraze,
  judgePlayerHit,
  judgeShatterwave,
  stepChainTimer,
} from './parry.js';
import { createEffects, showKillerBanner, spawnSaltFractureEffect, spawnScorePopup, stepEffects, triggerHitStop, triggerScreenShake } from './fracture.js';
import { buyDraftCard, createUpgradeState, dealDraftCards, skipDraft } from './draft.js';

export function createWorld(random) {
  const world = {
    random,
    mode: 'play',
    wave: 1,
    time: 0,
    player: {
      x: PLAYER.startX,
      y: PLAYER.startY,
      lives: PLAYER.lives,
      invulnerableLeft: 0,
    },
    mirror: createMirror(),
    scoreState: createScoreState(),
    upgrades: createUpgradeState(),
    effects: createEffects(),
    sentries: [],
    bolts: [],
    boss: null,
    draftCards: [],
    waveBanner: '',
    waveBannerLeft: 0,
    parryScoredThisOpen: false,
  };
  startWave(world, 1);
  return world;
}

/** Reset everything for a fresh run: instant restart is one call. */
export function resetWorld(world) {
  world.mode = 'play';
  world.time = 0;
  world.player = { x: PLAYER.startX, y: PLAYER.startY, lives: PLAYER.lives, invulnerableLeft: 0 };
  world.mirror = createMirror();
  world.scoreState = createScoreState();
  world.upgrades = createUpgradeState();
  world.effects = createEffects();
  world.bolts = [];
  world.boss = null;
  world.draftCards = [];
  startWave(world, 1);
}

/** Field a wave: sentries, or THE GLAZIER plus escorts every fifth wave. */
export function startWave(world, wave) {
  world.wave = wave;
  world.bolts = world.bolts.filter((b) => b.friendly);
  if (wave % BOSS.everyWaves === 0) {
    world.boss = createBoss(wave / BOSS.everyWaves - 1);
    world.sentries = spawnWaveSentries(world.random, 3).slice(0, 4);
    world.waveBanner = `WAVE ${wave} — ${BOSS.name}`;
  } else {
    world.boss = null;
    world.sentries = spawnWaveSentries(world.random, wave);
    world.waveBanner = `WAVE ${wave}`;
  }
  world.waveBannerLeft = 1.6;
  world.mode = 'play';
}

function applyReflectEvent(world, event) {
  const { effects } = world;
  world.parryScoredThisOpen = true;
  if (event.perfect) {
    spawnSaltFractureEffect(effects, world.random, event.x, event.y, 1);
    triggerHitStop(effects, MIRROR.hitStopSeconds);
    spawnScorePopup(effects, `PERFECT +${event.points.toLocaleString('en-US')} x2`, event.x, event.y - 46, '#0e7490', 38);
  } else {
    spawnScorePopup(effects, `+${event.points.toLocaleString('en-US')}`, event.x, event.y - 40, '#123a52', 30);
  }
  if (event.risk) {
    spawnScorePopup(effects, `RISK +${event.riskPoints.toLocaleString('en-US')}`, event.x, event.y + 34, '#b45309', 34);
  }
}

function waveCleared(world) {
  const sentriesDown = world.sentries.every((s) => s.dead);
  const bossDown = !world.boss || world.boss.dead;
  return sentriesDown && bossDown;
}

function openDraft(world) {
  world.scoreState.salt += SALT.perWaveClear;
  world.scoreState.saltEarned += SALT.perWaveClear;
  world.draftCards = dealDraftCards(world.random, world.upgrades);
  world.mode = 'draft';
}

/** Pick a draft card by index (or -1 to skip) and start the next wave. */
export function pickDraftCard(world, index) {
  if (world.mode !== 'draft') return false;
  if (index >= 0 && index < world.draftCards.length) {
    if (!buyDraftCard(world, world.draftCards[index])) return false;
  } else {
    skipDraft(world);
  }
  startWave(world, world.wave + 1);
  return true;
}

/**
 * One fixed step. `control` carries the aim point and steering vector;
 * `input` is sampled for parry presses at the top, before collisions.
 */
export function stepWorld(world, dt, control, input) {
  if (world.mode !== 'play') {
    stepEffects(world.effects, dt);
    return;
  }
  const { player, mirror, effects } = world;
  world.time += dt;
  if (world.waveBannerLeft > 0) world.waveBannerLeft -= dt;

  // 1) Sample the parry press BEFORE any collision work this frame.
  const pressStamp = input.sampleParryInputBeforeCollision();

  // 2) Snap the wedge onto the aim in this same frame — no easing, no lag.
  snapMirrorWedgeSameFrame(mirror, player.x, player.y, control.aimX, control.aimY);

  // 3) Open the parry and flash the wedge white in this same frame.
  if (pressStamp > 0) {
    const extra = world.upgrades.long ? 0.07 : 0;
    if (openParryFromPress(mirror, pressStamp, extra)) {
      world.parryScoredThisOpen = false;
      if (mirror.shatterReady) {
        const radius = SHATTER.radius + (world.upgrades.nova ? 95 : 0);
        const ring = fireShatterwave(mirror, player.x, player.y, radius);
        for (const event of judgeShatterwave(world, ring)) {
          spawnScorePopup(effects, `SHATTER +${event.points.toLocaleString('en-US')}`, event.x, event.y - 24, '#0e7490', 26);
        }
        spawnSaltFractureEffect(effects, world.random, player.x, player.y, 0.8);
      }
    }
  }

  // Hit-stop: the world holds still for 40 ms after a perfect catch.
  if (effects.hitStopLeft > 0) {
    effects.hitStopLeft -= dt;
    stepEffects(effects, dt * 0.25);
    return;
  }

  // 4) Movement and flight.
  const speed = PLAYER.speed * (world.upgrades.swift ? 1.16 : 1);
  player.x += control.moveX * speed * dt;
  player.y += control.moveY * speed * dt;
  player.x = Math.max(FIELD.wall + PLAYER.radius, Math.min(FIELD.width - FIELD.wall - PLAYER.radius, player.x));
  player.y = Math.max(FIELD.wall + PLAYER.radius, Math.min(FIELD.height - FIELD.wall - PLAYER.radius, player.y));
  if (player.invulnerableLeft > 0) player.invulnerableLeft -= dt;

  const wasParryOpen = mirror.parryLeft > 0;
  stepMirrorTimers(mirror, dt);
  if (wasParryOpen && mirror.parryLeft <= 0 && !world.parryScoredThisOpen) {
    world.scoreState.chain = Math.max(0, world.scoreState.chain - 1);
  }

  const born = stepBolts(world.bolts, dt, player.x, player.y);
  world.bolts.push(...born);

  // 5) Collision pass — judged with this frame's wedge, this frame's press.
  for (const bolt of world.bolts) {
    if (bolt.dead) continue;
    if (!bolt.friendly) {
      if (mirror.parryLeft > 0 && bolt.telegraphLeft <= 0) {
        const reflect = judgeBoltAgainstWedge(world, bolt);
        if (reflect) {
          applyReflectEvent(world, reflect);
          continue;
        }
      }
      const graze = judgeGraze(world, bolt);
      if (graze) spawnScorePopup(effects, `GRAZE +${graze.points.toLocaleString('en-US')}`, graze.x, graze.y - 30, '#7c3aed', 30);
      const hurt = judgePlayerHit(world, bolt);
      if (hurt) {
        showKillerBanner(effects, hurt.killer);
        triggerScreenShake(effects, 12);
        spawnSaltFractureEffect(effects, world.random, player.x, player.y, 0.55);
        if (player.lives <= 0) {
          world.mode = 'over';
          return;
        }
      }
    } else {
      const hit = judgeFriendlyHit(world, bolt);
      if (hit && hit.points > 0) {
        spawnScorePopup(effects, `+${hit.points.toLocaleString('en-US')}`, hit.x, hit.y - 34, '#15803d', 28);
      }
      if (hit && hit.type === 'bossKill') {
        spawnSaltFractureEffect(effects, world.random, world.boss.x, world.boss.y, 1.5);
        triggerScreenShake(effects, 16);
      }
    }
  }
  world.bolts = world.bolts.filter((b) => !b.dead);

  // Enemies fire after collisions, so a bolt born this frame cannot hit
  // in the same frame it spawns.
  world.bolts.push(...stepSentries(world.random, world.sentries, dt, world.wave, player.x, player.y));
  if (world.boss) {
    const bossOut = stepBoss(world.random, world.boss, dt, player.x, player.y);
    world.bolts.push(...bossOut.fired);
    world.sentries.push(...bossOut.summoned);
  }

  stepChainTimer(world.scoreState, dt);
  stepEffects(effects, dt);

  if (waveCleared(world)) openDraft(world);
}
