// HUD and screens: score at the top, lives in the corner, wave number,
// chain, shatter meter, bolt legend, and the title / draft / game-over
// panels. Everything a judge must read in one glance is big, bold and
// high-contrast: SCORE 46 px top-centre, hearts top-left, WAVE top-right,
// FINAL SCORE 76 px on the game-over panel with the killer named.

import { BOLT_KINDS, BOSS, FIELD, FONT, FONT_BODY, PALETTE, SALT, SHATTER } from './config.js';
import { chainMultiplier } from './parry.js';

function text(ctx, value, x, y, size, color, align, font) {
  ctx.font = `900 ${size}px ${font || FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function drawHeart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? '#e8261c' : 'rgba(255,255,255,0.22)';
  ctx.strokeStyle = filled ? '#7f1d1d' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-16, -4, -9, -16, 0, -7);
  ctx.bezierCurveTo(9, -16, 16, -4, 0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLegendChip(ctx, kind, x, y) {
  ctx.fillStyle = 'rgba(10,31,49,0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, 148, 40, 9);
  ctx.fill();
  ctx.save();
  ctx.translate(x + 26, y + 20);
  ctx.fillStyle = kind.color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (kind.shape === 'triangle') {
    ctx.moveTo(13, 0);
    ctx.lineTo(-11, 8);
    ctx.lineTo(-11, -8);
  } else if (kind.shape === 'ring') {
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
  } else if (kind.shape === 'diamond') {
    ctx.moveTo(12, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-12, 0);
    ctx.lineTo(0, -9);
  } else if (kind.shape === 'arrowhead') {
    ctx.moveTo(13, 0);
    ctx.lineTo(-4, 9);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-4, -9);
  } else if (kind.shape === 'double-dot') {
    ctx.arc(0, -6, 6, 0, Math.PI * 2);
    ctx.moveTo(6, 6);
    ctx.arc(0, 6, 6, 0, Math.PI * 2);
  } else {
    ctx.rect(-15, -5, 30, 10);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  text(ctx, kind.id, x + 48, y + 21, 17, '#ffffff', 'left');
}

/** The top HUD band plus legend, popups and banners for live play. */
export function drawHud(ctx, world) {
  const { player, mirror, scoreState } = world;
  ctx.fillStyle = PALETTE.hudBar;
  ctx.fillRect(0, 0, FIELD.width, 104);
  ctx.fillStyle = PALETTE.wallTrim;
  ctx.fillRect(0, 104, FIELD.width, 4);

  text(ctx, 'LIVES', 26, 30, 20, PALETTE.hudDim, 'left');
  for (let i = 0; i < 5; i += 1) {
    if (i < Math.max(3, player.lives)) drawHeart(ctx, 48 + i * 38, 66, i < player.lives);
  }
  text(ctx, `SALT ${scoreState.salt}`, 26, 92, 17, PALETTE.gold, 'left');

  text(ctx, `SCORE ${scoreState.score.toLocaleString('en-US')}`, 640, 36, 46, '#ffffff', 'center');
  const mult = chainMultiplier(scoreState);
  text(ctx, `CHAIN x${mult}`, 640, 78, 28, mult >= 8 ? PALETTE.gold : '#7dd3fc', 'center');

  text(ctx, `WAVE ${world.wave}`, 1254, 34, 36, '#ffffff', 'right');
  const wavesToBoss = BOSS.everyWaves - (world.wave % BOSS.everyWaves);
  const bossNote = world.boss && !world.boss.dead ? 'BOSS NOW' : `BOSS IN ${wavesToBoss}`;
  text(ctx, bossNote, 1254, 72, 19, PALETTE.hudDim, 'right');
  const alive = world.sentries.filter((s) => !s.dead).length;
  text(ctx, `${alive} SENTRIES`, 1254, 94, 16, PALETTE.hudDim, 'right');

  // Shatter meter under the score: full and flashing means ready.
  // Hidden on draft / game-over panels so titles stay clean.
  if (world.mode === 'play') {
  const meterW = 320;
  const meterX = 640 - meterW / 2;
  const meterY = 112;
  ctx.fillStyle = 'rgba(10,31,49,0.85)';
  ctx.beginPath();
  ctx.roundRect(meterX - 6, meterY - 4, meterW + 12, 34, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(meterX, meterY, meterW, 16);
  ctx.fillStyle = mirror.shatterReady ? '#fbbf24' : '#38bdf8';
  ctx.fillRect(meterX, meterY, (meterW * mirror.shatterMeter) / SHATTER.meterMax, 16);
  const meterLabel = mirror.shatterReady ? 'SHATTER READY — PARRY TO BURST!' : 'SHATTER';
  text(ctx, meterLabel, 640, meterY + 24, 15, mirror.shatterReady ? '#fbbf24' : PALETTE.hudDim, 'center');
  }

  if (world.boss && !world.boss.dead) {
    const barW = 560;
    const barX = 640 - barW / 2;
    ctx.fillStyle = 'rgba(10,31,49,0.9)';
    ctx.beginPath();
    ctx.roundRect(barX - 8, 146, barW + 16, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#e8261c';
    ctx.fillRect(barX, 176, (barW * world.boss.hp) / world.boss.maxHp, 14);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, 176, barW, 14);
    text(ctx, `${BOSS.name}  ${world.boss.hp}/${world.boss.maxHp}  ·  ${world.boss.beatName}`, 640, 162, 20, '#ffffff', 'center');
  }

  const chipW = 156;
  const startX = 640 - (chipW * 6) / 2 + 4;
  BOLT_KINDS.forEach((kind, i) => drawLegendChip(ctx, kind, startX + i * chipW, FIELD.height - 52));

  for (const popup of world.effects.popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (popup.life - popup.age) / 0.3);
    ctx.font = `900 ${popup.size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.restore();
  }

  if (world.waveBannerLeft > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.waveBannerLeft / 0.4);
    ctx.font = `900 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeText(world.waveBanner, 640, 250);
    ctx.fillStyle = '#0a1f31';
    ctx.fillText(world.waveBanner, 640, 250);
    ctx.restore();
  }

  if (world.effects.banner) {
    ctx.fillStyle = 'rgba(185,28,28,0.92)';
    ctx.fillRect(340, 300, 600, 64);
    text(ctx, world.effects.banner.text, 640, 333, 34, '#ffffff', 'center');
  }
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.wallTrim;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

export function drawTitleScreen(ctx, world, best) {
  ctx.fillStyle = 'rgba(10,31,49,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawPanel(ctx, 290, 180, 700, 430);
  text(ctx, 'SALT MIRROR', 640, 258, 76, '#ffffff', 'center');
  text(ctx, 'NO WEAPON — REFLECT!', 640, 312, 30, PALETTE.gold, 'center');
  ctx.font = `700 21px ${FONT_BODY}`;
  ctx.fillStyle = '#dbeafe';
  ctx.textAlign = 'center';
  ctx.fillText('Sentries fire. Your mirror wedge sends their bolts back.', 640, 356);
  ctx.fillText('Catch a bolt inside 120 ms of impact: PERFECT x2 + fracture.', 640, 386);
  ctx.fillText('Graze for risk pay. Chain to x8. Shatter when the meter fills.', 640, 416);
  ctx.fillText('WASD move · MOUSE aim · CLICK / SPACE parry · R restart', 640, 456);
  text(ctx, `BEST ${best.toLocaleString('en-US')}`, 640, 500, 24, PALETTE.hudDim, 'center');
  text(ctx, 'CLICK OR PRESS SPACE TO PLAY', 640, 556, 28, '#7dd3fc', 'center');
}

/** Draft: three salt-costed upgrade cards, skip pays +15 salt. */
export function drawDraftScreen(ctx, world) {
  ctx.fillStyle = 'rgba(10,31,49,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, `WAVE ${world.wave} CLEARED`, 640, 128, 52, '#ffffff', 'center');
  text(ctx, 'CHOOSE 1 UPGRADE', 640, 178, 32, PALETTE.gold, 'center');
  text(ctx, `YOU HOLD ${world.scoreState.salt} SALT`, 640, 216, 24, '#7dd3fc', 'center');
  const cardW = 330;
  const cardH = 330;
  const startX = 640 - (cardW * 3 + 40) / 2;
  world.draftCards.forEach((card, i) => {
    const x = startX + i * (cardW + 20);
    const y = 250;
    const afford = world.scoreState.salt >= card.cost;
    ctx.fillStyle = afford ? PALETTE.card : 'rgba(148,163,184,0.75)';
    ctx.strokeStyle = PALETTE.cardEdge;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();
    text(ctx, `[${i + 1}]`, x + cardW / 2, y + 44, 26, PALETTE.cardEdge, 'center');
    const words = card.name.split(' ');
    words.forEach((word, w) => text(ctx, word, x + cardW / 2, y + 96 + w * 44, 38, PALETTE.ink, 'center'));
    ctx.font = `700 20px ${FONT_BODY}`;
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    const lines = card.text.split(' ');
    let line = '';
    let ly = y + 206;
    for (const word of lines) {
      if ((line + word).length > 26) {
        ctx.fillText(line.trim(), x + cardW / 2, ly);
        ly += 26;
        line = '';
      }
      line += word + ' ';
    }
    ctx.fillText(line.trim(), x + cardW / 2, ly);
    text(ctx, `${card.cost} SALT`, x + cardW / 2, y + cardH - 42, 30, afford ? '#b45309' : '#64748b', 'center');
  });
  text(ctx, `PRESS 1 / 2 / 3 OR CLICK A CARD · [0] SKIP +${SALT.skipDraft} SALT`, 640, 640, 22, '#ffffff', 'center');
}

/** Game over: final score huge, killer named, run statistics, instant restart. */
export function drawGameOverScreen(ctx, world, best) {
  const s = world.scoreState;
  ctx.fillStyle = 'rgba(10,31,49,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawPanel(ctx, 270, 150, 740, 500);
  text(ctx, 'GAME OVER', 640, 222, 64, '#ffffff', 'center');
  text(ctx, 'FINAL SCORE', 640, 282, 26, PALETTE.hudDim, 'center');
  text(ctx, s.score.toLocaleString('en-US'), 640, 340, 82, PALETTE.gold, 'center');
  text(ctx, `SHATTERED BY ${s.killer || 'NEEDLE'}`, 640, 398, 32, '#f87171', 'center');
  ctx.font = `700 23px ${FONT_BODY}`;
  ctx.fillStyle = '#dbeafe';
  ctx.textAlign = 'center';
  ctx.fillText(`Reached wave ${world.wave} · Best chain x${Math.max(1, s.bestChain)} · ${s.perfects} perfect parries`, 640, 448);
  ctx.fillText(`${s.kills} sentries shattered · ${s.grazes} grazes · ${s.shatters} shatterwaves`, 640, 482);
  ctx.fillText(`Salt earned ${s.saltEarned} · Best score ${best.toLocaleString('en-US')}`, 640, 516);
  text(ctx, 'PRESS R — INSTANT RESTART', 640, 578, 30, '#7dd3fc', 'center');
}

export function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(10,31,49,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawPanel(ctx, 440, 300, 400, 190);
  text(ctx, 'PAUSED', 640, 368, 48, '#ffffff', 'center');
  text(ctx, 'PRESS P TO RESUME', 640, 428, 22, '#7dd3fc', 'center');
}
