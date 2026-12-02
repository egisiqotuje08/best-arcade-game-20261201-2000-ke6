// Salt-glass fracture: the signature effect of a perfect parry.
//
// A perfect catch cracks the air like a struck salt pane: white crack
// lines race outward from the catch point, salt shards hang frozen for a
// beat, then everything fades. The burst is BIG — cracks reach a quarter
// of the frame — because it is the game's signature look and the cover
// screenshot freezes it mid-burst. Hit-stop and screen shake live here
// too: the 40 ms freeze on a perfect is what makes the catch feel earned.

import { randomRange } from './random.js';

export function createEffects() {
  return {
    fractures: [],
    shards: [],
    popups: [],
    hitStopLeft: 0,
    shake: 0,
    banner: null,
  };
}

/**
 * Spawn a salt-glass fracture burst at (x, y): 9 crack lines radiating
 * with jittered branches plus a spray of salt shards. reach scales the
 * burst; a perfect parry uses reach 1 (cracks span ~340 px).
 */
export function spawnSaltFractureEffect(effects, random, x, y, reach) {
  const cracks = [];
  const spokes = 9;
  for (let i = 0; i < spokes; i += 1) {
    const angle = (i / spokes) * Math.PI * 2 + randomRange(random, -0.2, 0.2);
    const length = randomRange(random, 190, 350) * reach;
    const points = [{ x, y }];
    let px = x;
    let py = y;
    const segments = 4;
    for (let s = 1; s <= segments; s += 1) {
      const step = length / segments;
      const wobble = randomRange(random, -0.3, 0.3);
      px += Math.cos(angle + wobble) * step;
      py += Math.sin(angle + wobble) * step;
      points.push({ x: px, y: py });
    }
    cracks.push(points);
    if (i % 2 === 0) {
      const branchAngle = angle + randomRange(random, 0.5, 0.9);
      const bx = x + Math.cos(angle) * length * 0.55;
      const by = y + Math.sin(angle) * length * 0.55;
      cracks.push([
        { x: bx, y: by },
        { x: bx + Math.cos(branchAngle) * length * 0.3, y: by + Math.sin(branchAngle) * length * 0.3 },
      ]);
    }
  }
  effects.fractures.push({ x, y, cracks, age: 0, life: 0.85 });
  for (let i = 0; i < 26; i += 1) {
    const angle = randomRange(random, 0, Math.PI * 2);
    const speed = randomRange(random, 60, 320) * reach;
    effects.shards.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: randomRange(random, 4, 11),
      spin: randomRange(random, -6, 6),
      angle: randomRange(random, 0, Math.PI),
      age: 0,
      life: randomRange(random, 0.5, 0.9),
    });
  }
}

/** A floating score popup: "PERFECT +600 x2", "RISK +400", "GRAZE +150". */
export function spawnScorePopup(effects, text, x, y, color, size) {
  effects.popups.push({ text, x, y, color, size: size || 34, age: 0, life: 1.15 });
}

/** The death-reason banner: "SHATTERED BY NEEDLE" for 1.4 s. */
export function showKillerBanner(effects, killer) {
  effects.banner = { text: `SHATTERED BY ${killer}`, age: 0, life: 1.4 };
}

/** Freeze the world for a few milliseconds: the perfect-parry hit-stop. */
export function triggerHitStop(effects, seconds) {
  effects.hitStopLeft = Math.max(effects.hitStopLeft, seconds);
}

export function triggerScreenShake(effects, amount) {
  effects.shake = Math.max(effects.shake, amount);
}

/** Advance fractures, shards, popups, banner, hit-stop and shake. */
export function stepEffects(effects, dt) {
  for (const fracture of effects.fractures) fracture.age += dt;
  effects.fractures = effects.fractures.filter((f) => f.age < f.life);
  for (const shard of effects.shards) {
    shard.age += dt;
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.vx *= 1 - dt * 2.2;
    shard.vy *= 1 - dt * 2.2;
    shard.angle += shard.spin * dt;
  }
  effects.shards = effects.shards.filter((s) => s.age < s.life);
  for (const popup of effects.popups) {
    popup.age += dt;
    popup.y -= dt * 46;
  }
  effects.popups = effects.popups.filter((p) => p.age < p.life);
  if (effects.banner) {
    effects.banner.age += dt;
    if (effects.banner.age >= effects.banner.life) effects.banner = null;
  }
  if (effects.hitStopLeft > 0) effects.hitStopLeft -= dt;
  if (effects.shake > 0) effects.shake = Math.max(0, effects.shake - dt * 26);
}
