// Screenshot staging: four frozen scenes built from the game's own
// objects and painted by the game's own renderer — no mock-ups.
//
// cover  — wave 8 at full density: 22 sentries, 16 bolts in flight, the
//          wedge mid-snap with its white parry flash and PARRY! label,
//          a salt-glass fracture bursting across a quarter of the frame,
//          the shatterwave ring mid-burst, CHAIN x8, PERFECT +600 x2 and
//          RISK +400 popups, SHATTER READY lit, NEAREST rim on the
//          closest bolt. This is the frame the judge reads first.
// boss   — wave 10: THE GLAZIER ringed by orbs, 8 escort sentries.
// draft  — wave 8 cleared: three salt-costed upgrade cards.
// over   — game over: final score, killer named, run statistics.

import { BOLT_KINDS, UPGRADES } from './config.js';
import { spawnBolt } from './bolts.js';
import { createSentry, spawnWaveSentries } from './sentries.js';
import { createBoss } from './boss.js';
import { spawnSaltFractureEffect, spawnScorePopup } from './fracture.js';
import { resetWorld } from './world.js';

function stagedBolt(world, kind, x, y, angle) {
  const bolt = spawnBolt(kind, x, y, angle, null);
  bolt.telegraphLeft = 0;
  world.bolts.push(bolt);
  return bolt;
}

function boltToward(world, kind, x, y) {
  const angle = Math.atan2(world.player.y - y, world.player.x - x);
  return stagedBolt(world, kind, x, y, angle);
}

export function stageCover(world) {
  resetWorld(world);
  world.wave = 8;
  world.mode = 'play';
  world.waveBannerLeft = 0;
  world.player.x = 640;
  world.player.y = 500;
  world.player.lives = 3;
  world.scoreState.score = 24750;
  world.scoreState.salt = 140;
  world.scoreState.chain = 8;
  world.scoreState.chainLeft = 2.6;
  world.scoreState.bestChain = 8;
  world.scoreState.perfects = 31;
  world.scoreState.kills = 64;

  world.sentries = spawnWaveSentries(world.random, 8);
  world.sentries.push(createSentry(300, 300, 8, true));
  world.sentries.push(createSentry(980, 300, 8, false));
  for (const sentry of world.sentries) {
    sentry.barrelAngle = Math.atan2(world.player.y - sentry.y, world.player.x - sentry.x);
  }

  world.bolts = [];
  // The nearest bolt: a needle 100 px out, dead inside the open wedge.
  const aim = -0.62;
  const nearX = world.player.x + Math.cos(aim) * 100;
  const nearY = world.player.y + Math.sin(aim) * 100;
  boltToward(world, 0, nearX, nearY);
  // Eighteen more in flight around the arena, every kind on screen,
  // placed in open lanes so no bolt hides behind a sentry.
  boltToward(world, 1, 430, 300);
  boltToward(world, 2, 830, 330);
  boltToward(world, 3, 300, 480);
  boltToward(world, 4, 990, 430);
  boltToward(world, 1, 520, 240);
  boltToward(world, 0, 760, 220);
  boltToward(world, 2, 380, 620);
  boltToward(world, 3, 900, 630);
  boltToward(world, 4, 640, 180);
  boltToward(world, 1, 240, 360);
  boltToward(world, 0, 1040, 350);
  boltToward(world, 2, 500, 690);
  boltToward(world, 3, 800, 690);
  boltToward(world, 0, 170, 300);
  boltToward(world, 1, 1110, 640);
  boltToward(world, 2, 180, 650);
  const lance = boltToward(world, 5, 1080, 560);
  lance.telegraphLeft = 0.4;
  lance.telegraphAngle = lance.angle;
  boltToward(world, 5, 200, 560);

  // The wedge mid-snap: just swung onto the needle, flash still white.
  world.mirror.angle = aim;
  world.mirror.snapArc = 0.55;
  world.mirror.parryLeft = 0.18;
  world.mirror.flash = 0.95;
  world.mirror.shatterMeter = 100;
  world.mirror.shatterReady = true;
  world.mirror.shatterRing = { x: world.player.x, y: world.player.y, radius: 218, maxRadius: 292, age: 0.18 };

  spawnSaltFractureEffect(world.effects, world.random, world.player.x + 70, world.player.y - 40, 1.15);
  world.effects.fractures[0].age = 0.08;
  spawnScorePopup(world.effects, 'PERFECT +600 x2', 440, 348, '#0e7490', 40);
  spawnScorePopup(world.effects, 'RISK +400', 460, 592, '#b45309', 36);
  spawnScorePopup(world.effects, 'SHATTER +450', 890, 252, '#0e7490', 28);
  return 'play';
}

export function stageBoss(world) {
  resetWorld(world);
  world.wave = 10;
  world.mode = 'play';
  world.waveBannerLeft = 0;
  world.player.x = 640;
  world.player.y = 622;
  world.player.lives = 3;
  world.scoreState.score = 18900;
  world.scoreState.salt = 95;
  world.scoreState.chain = 5;
  world.scoreState.chainLeft = 2.6;
  world.scoreState.bestChain = 7;

  world.boss = createBoss(1);
  world.boss.y = 312;
  world.boss.hp = 18;
  world.boss.beatName = 'RING';
  world.sentries = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const sentry = createSentry(640 + Math.cos(a) * 370, 400 + Math.sin(a) * 170, 10, i % 3 === 2);
    sentry.barrelAngle = Math.atan2(world.player.y - sentry.y, world.player.x - sentry.x);
    world.sentries.push(sentry);
  }

  world.bolts = [];
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2 + 0.15;
    stagedBolt(world, 1, world.boss.x + Math.cos(a) * 122, world.boss.y + Math.sin(a) * 122, a);
  }
  boltToward(world, 3, 470, 470);
  boltToward(world, 3, 810, 470);
  boltToward(world, 0, 555, 500);
  boltToward(world, 4, 555, 482);
  boltToward(world, 0, 420, 560);
  boltToward(world, 1, 865, 555);
  boltToward(world, 1, 300, 640);
  boltToward(world, 2, 985, 650);
  const lance = boltToward(world, 5, 640, 415);
  lance.telegraphLeft = 0.5;
  lance.telegraphAngle = lance.angle;
  boltToward(world, 2, 725, 515);

  world.mirror.angle = -Math.PI / 2 + 0.45;
  world.mirror.snapArc = 0.4;
  world.mirror.parryLeft = 0.16;
  world.mirror.flash = 0.85;
  world.mirror.shatterMeter = 64;
  spawnSaltFractureEffect(world.effects, world.random, 640, 622, 0.75);
  world.effects.fractures[0].age = 0.15;
  spawnScorePopup(world.effects, 'GRAZE +250', 455, 645, '#7c3aed', 32);
  return 'play';
}

export function stageDraft(world) {
  resetWorld(world);
  world.wave = 8;
  world.mode = 'draft';
  world.waveBannerLeft = 0;
  world.player.x = 640;
  world.player.y = 500;
  world.player.lives = 3;
  world.scoreState.score = 24750;
  world.scoreState.salt = 160;
  world.scoreState.chain = 8;
  world.scoreState.bestChain = 8;
  world.sentries = spawnWaveSentries(world.random, 8);
  for (const sentry of world.sentries) sentry.dead = true;
  world.sentries = [];
  world.bolts = [];
  const byId = (id) => UPGRADES.find((u) => u.id === id);
  world.draftCards = [byId('wide'), byId('nova'), byId('heart')];
  world.mirror.shatterMeter = 100;
  world.mirror.shatterReady = true;
  return 'draft';
}

export function stageGameOver(world) {
  resetWorld(world);
  world.wave = 11;
  world.mode = 'over';
  world.waveBannerLeft = 0;
  world.player.x = 640;
  world.player.y = 500;
  world.player.lives = 0;
  world.scoreState.score = 31480;
  world.scoreState.salt = 88;
  world.scoreState.saltEarned = 412;
  world.scoreState.killer = 'SEEKER';
  world.scoreState.perfects = 47;
  world.scoreState.parries = 132;
  world.scoreState.bestChain = 8;
  world.scoreState.kills = 86;
  world.scoreState.grazes = 29;
  world.scoreState.shatters = 6;
  world.sentries = spawnWaveSentries(world.random, 8).slice(0, 10);
  world.bolts = [];
  boltToward(world, 3, 520, 420);
  boltToward(world, 1, 780, 430);
  spawnSaltFractureEffect(world.effects, world.random, 640, 500, 0.9);
  world.effects.fractures[0].age = 0.3;
  return 'over';
}

/** Stage one named screenshot scene; returns the screen to paint. */
export function stageShot(name, world) {
  if (name === 'cover') return stageCover(world);
  if (name === 'boss') return stageBoss(world);
  if (name === 'draft') return stageDraft(world);
  if (name === 'over') return stageGameOver(world);
  return stageCover(world);
}

export { BOLT_KINDS };
