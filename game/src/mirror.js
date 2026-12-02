// The mirror wedge: aim, same-frame snap, parry flash and shatterwave.
//
// snapMirrorWedgeSameFrame() points the wedge at the mouse with NO easing
// and NO one-frame lag: the angle the collision pass tests is the angle
// under the player's cursor right now. flashWedgeOnParry() lights the
// wedge white in the same frame the parry opens, so the player sees the
// answer in the frame they pressed — the cover screenshot freezes exactly
// that moment, wedge mid-snap with its white arc flash and PARRY! label.

import { MIRROR, SHATTER } from './config.js';

export function createMirror() {
  return {
    angle: -Math.PI / 2,
    parryLeft: 0,
    cooldownLeft: 0,
    flash: 0,
    snapArc: 0,
    shatterMeter: 0,
    shatterReady: false,
    shatterRing: null,
    parryPressStamp: 0,
  };
}

/**
 * Light the wedge white in the same frame the parry opens. flash = 1 the
 * instant the press is sampled; the renderer paints the wedge white-hot
 * with a PARRY! label while flash is high, then it cools over ~90 ms.
 */
export function flashWedgeOnParry(mirror) {
  mirror.flash = 1;
  mirror.parryLeft = MIRROR.parrySeconds;
  mirror.cooldownLeft = MIRROR.parrySeconds + MIRROR.cooldownSeconds;
}

/**
 * Snap the wedge onto the aim point in this frame. There is deliberately
 * no lerp: the wedge angle becomes the aim angle immediately, and a short
 * snap arc is recorded so the renderer can draw the swing streak.
 */
export function snapMirrorWedgeSameFrame(mirror, playerX, playerY, aimX, aimY) {
  const target = Math.atan2(aimY - playerY, aimX - playerX);
  let swing = target - mirror.angle;
  while (swing > Math.PI) swing -= Math.PI * 2;
  while (swing < -Math.PI) swing += Math.PI * 2;
  mirror.snapArc = swing;
  mirror.angle = target;
  return swing;
}

/** Open a parry from a sampled press. Returns true when it opened. */
export function openParryFromPress(mirror, pressStamp, extraSeconds) {
  if (mirror.cooldownLeft > 0) return false;
  mirror.parryPressStamp = pressStamp;
  flashWedgeOnParry(mirror);
  mirror.parryLeft += extraSeconds;
  mirror.cooldownLeft += extraSeconds;
  return true;
}

/** Advance parry timers, flash cooling and the shatterwave ring. */
export function stepMirrorTimers(mirror, dt) {
  if (mirror.parryLeft > 0) mirror.parryLeft -= dt;
  if (mirror.cooldownLeft > 0) mirror.cooldownLeft -= dt;
  if (mirror.flash > 0) mirror.flash = Math.max(0, mirror.flash - dt * 9);
  if (mirror.snapArc !== 0) mirror.snapArc *= Math.max(0, 1 - dt * 14);
  if (mirror.shatterRing) {
    mirror.shatterRing.age += dt;
    mirror.shatterRing.radius += dt * 620;
    if (mirror.shatterRing.age > 0.55) mirror.shatterRing = null;
  }
}

/** Feed the shatter meter; at full it latches SHATTER READY. */
export function feedShatterMeter(mirror, amount) {
  if (mirror.shatterReady) return;
  mirror.shatterMeter = Math.min(SHATTER.meterMax, mirror.shatterMeter + amount);
  if (mirror.shatterMeter >= SHATTER.meterMax) mirror.shatterReady = true;
}

/**
 * Fire the shatterwave: a ring of salt shards bursts from the player and
 * destroys every hostile bolt inside its radius. Returns the ring so the
 * parry pass can score the kills; the ring stays drawable for 0.55 s.
 */
export function fireShatterwave(mirror, x, y, radius) {
  mirror.shatterReady = false;
  mirror.shatterMeter = 0;
  mirror.shatterRing = { x, y, radius: 30, maxRadius: radius, age: 0 };
  return mirror.shatterRing;
}

/** Is a point inside the wedge sector right now (reach + half-angle)? */
export function pointInsideWedge(mirror, playerX, playerY, x, y, reach, halfAngle) {
  const dx = x - playerX;
  const dy = y - playerY;
  const dist = Math.hypot(dx, dy);
  if (dist > reach) return false;
  let diff = Math.atan2(dy, dx) - mirror.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= halfAngle;
}
