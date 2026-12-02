// Drawing the arena: bright salt floor, bold silhouettes, the flashing
// wedge. The floor is deliberately LIGHT — a salt pan under noon glare —
// so every dark sentry and saturated bolt reads instantly, and the white
// NEAREST rim on the closest bolt is the brightest thing on screen after
// the parry flash. The wedge draws its snap streak and white flash in
// the frame the parry opens: same-frame feel you can see.

import { BOLT_KINDS, FIELD, FONT, MIRROR, PALETTE, PLAYER } from './config.js';
import { nearestHostileBolt } from './bolts.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function drawSaltFloor() {
    const gradient = ctx.createRadialGradient(640, 430, 120, 640, 430, 780);
    gradient.addColorStop(0, PALETTE.floorCenter);
    gradient.addColorStop(0.55, PALETTE.floorMid);
    gradient.addColorStop(1, PALETTE.floorEdge);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = FIELD.wall; x <= FIELD.width - FIELD.wall; x += 64) {
      ctx.moveTo(x, FIELD.wall);
      ctx.lineTo(x, FIELD.height - FIELD.wall);
    }
    for (let y = FIELD.wall; y <= FIELD.height - FIELD.wall; y += 64) {
      ctx.moveTo(FIELD.wall, y);
      ctx.lineTo(FIELD.width - FIELD.wall, y);
    }
    ctx.stroke();
    // Salt sparkle: a fixed glitter pattern so the floor never looks empty.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i += 1) {
      const x = FIELD.wall + ((i * 173) % (FIELD.width - FIELD.wall * 2));
      const y = FIELD.wall + ((i * 269) % (FIELD.height - FIELD.wall * 2));
      ctx.fillRect(x, y, 4, 4);
    }
    ctx.strokeStyle = PALETTE.wall;
    ctx.lineWidth = 10;
    ctx.strokeRect(FIELD.wall - 5, FIELD.wall - 5, FIELD.width - FIELD.wall * 2 + 10, FIELD.height - FIELD.wall * 2 + 10);
    ctx.strokeStyle = PALETTE.wallTrim;
    ctx.lineWidth = 3;
    ctx.strokeRect(FIELD.wall + 4, FIELD.wall + 4, FIELD.width - FIELD.wall * 2 - 8, FIELD.height - FIELD.wall * 2 - 8);
    // Corner salt crystals.
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = PALETTE.wallTrim;
    ctx.lineWidth = 2;
    for (const [cx, cy] of [[70, 70], [1210, 70], [70, 730], [1210, 730]]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 26);
      ctx.lineTo(cx + 16, cy + 14);
      ctx.lineTo(cx - 16, cy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawSentry(sentry) {
    ctx.save();
    ctx.translate(sentry.x, sentry.y);
    ctx.fillStyle = sentry.flash > 0.4 ? '#ffffff' : PALETTE.sentryBody;
    ctx.strokeStyle = PALETTE.sentryEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(a) * 26;
      const py = Math.sin(a) * 26;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (sentry.armored) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.rotate(sentry.barrelAngle);
    ctx.fillStyle = PALETTE.sentryEdge;
    ctx.fillRect(10, -6, 26, 12);
    ctx.fillStyle = '#e8261c';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBoss(boss) {
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.fillStyle = boss.flash > 0.4 ? '#ffffff' : '#3b1054';
    ctx.strokeStyle = '#12041f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? boss.radius : boss.radius * 0.78;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f07d00';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    // The boss is named on its health bar (hud.js); the sprite stays clean
    // so the orb ring around it reads without text collisions.
    ctx.restore();
  }

  function boltPath(bolt) {
    const kind = BOLT_KINDS[bolt.kind];
    ctx.beginPath();
    if (kind.shape === 'triangle') {
      ctx.moveTo(21, 0);
      ctx.lineTo(-17, 10);
      ctx.lineTo(-17, -10);
    } else if (kind.shape === 'ring') {
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
    } else if (kind.shape === 'diamond') {
      ctx.moveTo(17, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-17, 0);
      ctx.lineTo(0, -13);
    } else if (kind.shape === 'arrowhead') {
      ctx.moveTo(19, 0);
      ctx.lineTo(-6, 13);
      ctx.lineTo(-15, 0);
      ctx.lineTo(-6, -13);
    } else if (kind.shape === 'bar') {
      ctx.rect(-48, -8, 96, 16);
    }
    ctx.closePath();
  }

  function drawBolt(bolt, isNearest) {
    const kind = BOLT_KINDS[bolt.kind];
    if (bolt.telegraphLeft > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(201,146,0,0.75)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.moveTo(bolt.x, bolt.y);
      ctx.lineTo(bolt.x + Math.cos(bolt.telegraphAngle) * 420, bolt.y + Math.sin(bolt.telegraphAngle) * 420);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(bolt.x, bolt.y);
    ctx.rotate(bolt.angle);
    ctx.shadowColor = bolt.friendly ? '#22c55e' : kind.color;
    ctx.shadowBlur = 12;
    if (kind.shape === 'double-dot') {
      for (const offset of [-9, 9]) {
        ctx.fillStyle = bolt.friendly ? '#16a34a' : kind.color;
        ctx.strokeStyle = '#0a1f31';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, offset, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = kind.core;
        ctx.beginPath();
        ctx.arc(0, offset, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      boltPath(bolt);
      ctx.fillStyle = bolt.friendly ? '#16a34a' : kind.color;
      ctx.strokeStyle = '#0a1f31';
      ctx.lineWidth = 3.5;
      ctx.fill();
      ctx.stroke();
      if (kind.shape === 'ring') {
        ctx.fillStyle = kind.core;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = kind.core;
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    if (isNearest) drawNearestThreatRim(bolt);
  }

  /** White rim + chevron + NEAREST tag on the closest hostile bolt. */
  function drawNearestThreatRim(bolt) {
    const kind = BOLT_KINDS[bolt.kind];
    const r = kind.radius + 14;
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#0a1f31';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(bolt.x, bolt.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(bolt.x, bolt.y - r - 22);
    ctx.lineTo(bolt.x - 11, bolt.y - r - 40);
    ctx.lineTo(bolt.x + 11, bolt.y - r - 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0a1f31';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `900 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.lineWidth = 4;
    ctx.strokeText('NEAREST', bolt.x + r + 10, bolt.y + 6);
    ctx.fillText('NEAREST', bolt.x + r + 10, bolt.y + 6);
    ctx.restore();
  }

  /**
   * The wedge: silver sector, cyan edge, and — in the frame a parry
   * opens — a white-hot flash fill, the snap streak arc showing the
   * swing, and a PARRY! label. Same-frame feel, drawn.
   */
  function drawMirrorWedge(world) {
    const { player, mirror } = world;
    const half = MIRROR.halfAngle + (world.upgrades.wide ? 0.16 : 0);
    ctx.save();
    ctx.translate(player.x, player.y);
    if (mirror.snapArc !== 0 && Math.abs(mirror.snapArc) > 0.02) {
      ctx.strokeStyle = 'rgba(14,116,144,0.5)';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(0, 0, MIRROR.reach - 8, mirror.angle - mirror.snapArc, mirror.angle, mirror.snapArc < 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, MIRROR.reach, mirror.angle - half, mirror.angle + half);
    ctx.closePath();
    if (mirror.parryLeft > 0) {
      ctx.fillStyle = mirror.flash > 0.35 ? 'rgba(255,255,255,0.95)' : 'rgba(125,211,252,0.8)';
    } else {
      ctx.fillStyle = 'rgba(56,189,248,0.42)';
    }
    ctx.fill();
    ctx.strokeStyle = '#0a1f31';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, MIRROR.reach, mirror.angle - half, mirror.angle + half);
    ctx.strokeStyle = mirror.parryLeft > 0 ? '#ffffff' : PALETTE.wedgeEdge;
    ctx.lineWidth = mirror.parryLeft > 0 ? 9 : 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, MIRROR.reach - 12, mirror.angle - half, mirror.angle + half);
    ctx.strokeStyle = PALETTE.wedgeEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (mirror.parryLeft > 0) {
      const labelX = Math.cos(mirror.angle) * 104;
      const labelY = Math.sin(mirror.angle) * 104 - 66;
      ctx.font = `900 50px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText('PARRY!', labelX, labelY);
      ctx.fillStyle = '#0a1f31';
      ctx.fillText('PARRY!', labelX, labelY);
    }
    ctx.restore();
  }

  function drawPlayer(world) {
    const { player, mirror } = world;
    if (player.invulnerableLeft > 0 && Math.floor(player.invulnerableLeft * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(mirror.angle);
    ctx.fillStyle = PALETTE.playerCape;
    ctx.beginPath();
    ctx.moveTo(-6, -16);
    ctx.lineTo(-34, 0);
    ctx.lineTo(-6, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.playerBody;
    ctx.strokeStyle = PALETTE.playerEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.playerEdge;
    ctx.beginPath();
    ctx.arc(6, -5, 3.4, 0, Math.PI * 2);
    ctx.arc(6, 5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8261c';
    ctx.beginPath();
    ctx.moveTo(2, -19);
    ctx.lineTo(12, -30);
    ctx.lineTo(16, -17);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFractures(world) {
    for (const fracture of world.effects.fractures) {
      const alpha = 1 - fracture.age / fracture.life;
      ctx.save();
      ctx.globalAlpha = alpha;
      for (const [width, color] of [[8, PALETTE.fractureShadow], [4, PALETTE.fracture]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        for (const crack of fracture.cracks) {
          ctx.beginPath();
          crack.forEach((point, i) => {
            if (i === 0) ctx.moveTo(point.x, point.y);
            else ctx.lineTo(point.x, point.y);
          });
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fracture.x, fracture.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = PALETTE.fractureShadow;
    ctx.lineWidth = 1.5;
    for (const shard of world.effects.shards) {
      ctx.save();
      ctx.globalAlpha = 1 - shard.age / shard.life;
      ctx.translate(shard.x, shard.y);
      ctx.rotate(shard.angle);
      ctx.beginPath();
      ctx.moveTo(shard.size, 0);
      ctx.lineTo(-shard.size * 0.7, shard.size * 0.6);
      ctx.lineTo(-shard.size * 0.7, -shard.size * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawShatterRing(world) {
    const ring = world.mirror.shatterRing;
    if (!ring) return;
    const alpha = 1 - ring.age / 0.55;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#0e7490';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius - 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      const x = ring.x + Math.cos(a) * ring.radius;
      const y = ring.y + Math.sin(a) * ring.radius;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-8, 6);
      ctx.lineTo(-8, -6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Paint the arena and everything in it (HUD is hud.js's job). */
  function drawArena(world) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d2233';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    let shakeX = 0;
    let shakeY = 0;
    if (world.effects.shake > 0) {
      shakeX = (Math.random() - 0.5) * world.effects.shake;
      shakeY = (Math.random() - 0.5) * world.effects.shake;
    }
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSaltFloor();
    drawShatterRing(world);
    for (const sentry of world.sentries) if (!sentry.dead) drawSentry(sentry);
    if (world.boss && !world.boss.dead) drawBoss(world.boss);
    drawFractures(world);
    drawMirrorWedge(world);
    const nearest = nearestHostileBolt(world.bolts, world.player.x, world.player.y);
    for (const bolt of world.bolts) if (!bolt.dead) drawBolt(bolt, bolt === nearest);
    drawPlayer(world);
  }

  return { drawArena, ctx };
}
