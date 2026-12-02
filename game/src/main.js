// Boot and the one loop. Screens: title, play, paused — plus the world's
// own draft and game-over modes. R restarts instantly from anywhere.
//
// ?seed=N fixes the waves. ?shot=cover|boss|draft|over stages that scene
// and sets window.__shotReady after two paints (screenshot runs).
// ?auto=1 hands control to the autopilot (soak tests); &speed=N runs N
// fixed steps per frame so a soak covers minutes of play in seconds.
// window.__game exposes live state for automated play tests.

import { BEST_KEY, FIELD, MIRROR, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_PARRY, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createWorld, pickDraftCard, resetWorld, stepWorld } from './world.js';
import { boltTimeToImpact, nearestHostileBolt } from './bolts.js';
import { createRenderer } from './render.js';
import { drawDraftScreen, drawGameOverScreen, drawHud, drawPausedScreen, drawTitleScreen } from './hud.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const autopilotOn = params.get('auto') === '1';
const speed = Math.max(1, Math.min(12, Number.parseInt(params.get('speed') ?? '1', 10) || 1));

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const ctx = renderer.ctx;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

window.__game = {
  world,
  state() {
    return {
      mode: world.mode,
      wave: world.wave,
      score: world.scoreState.score,
      lives: world.player.lives,
      chain: world.scoreState.chain,
      parries: world.scoreState.parries,
      perfects: world.scoreState.perfects,
      kills: world.scoreState.kills,
      grazes: world.scoreState.grazes,
      sentriesAlive: world.sentries.filter((s) => !s.dead).length,
      bolts: world.bolts.length,
      playerX: Math.round(world.player.x),
      playerY: Math.round(world.player.y),
      time: Math.round(world.time * 10) / 10,
    };
  },
};

function paint(screen, best) {
  renderer.drawArena(world);
  // HUD and panels draw in logical coordinates on top of the arena.
  const ratio = window.devicePixelRatio || 1;
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  void ratio;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  if (screen === 'title') drawTitleScreen(ctx, world, best);
  else if (screen === 'draft') {
    drawHud(ctx, world);
    drawDraftScreen(ctx, world);
  } else if (screen === 'over') {
    drawHud(ctx, world);
    drawGameOverScreen(ctx, world, best);
  } else if (screen === 'paused') {
    drawHud(ctx, world);
    drawPausedScreen(ctx);
  } else {
    drawHud(ctx, world);
  }
}

if (shotName) {
  const screen = stageShot(shotName, world);
  let painted = 0;
  const paintShot = () => {
    paint(screen === 'draft' ? 'draft' : screen === 'over' ? 'over' : 'play', 31480);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paintShot);
} else {
  runGame();
}

/**
 * The autopilot: aims the wedge at the nearest hostile bolt, parries
 * inside the perfect window, strafes out of lance lines, and drafts by
 * priority. It plays through the same input interface as a human — its
 * parry presses go through sampleParryInputBeforeCollision like any
 * other — so a soak exercises the real same-frame path.
 */
function createAutopilot() {
  let pressStamp = 0;
  const priority = ['lens', 'wide', 'nova', 'heart', 'keeper', 'long', 'magnet', 'double', 'swift'];
  return {
    input: {
      sampleParryInputBeforeCollision() {
        const nearest = nearestHostileBolt(world.bolts, world.player.x, world.player.y);
        if (nearest && world.mode === 'play') {
          const impact = boltTimeToImpact(nearest, world.player.x, world.player.y);
          const dist = Math.hypot(nearest.x - world.player.x, nearest.y - world.player.y);
          if ((impact < 0.19 && dist < MIRROR.reach + 60) || dist < 70) {
            pressStamp = performance.now();
            const stamp = pressStamp;
            pressStamp = 0;
            return stamp;
          }
        }
        return 0;
      },
      takeActions() {
        return 0;
      },
      takeDraftPick() {
        return -1;
      },
    },
    control() {
      const nearest = nearestHostileBolt(world.bolts, world.player.x, world.player.y);
      let aimX = world.player.x;
      let aimY = world.player.y - 200;
      let moveX = 0;
      let moveY = 0;
      if (nearest) {
        aimX = nearest.x + nearest.vx * 0.06;
        aimY = nearest.y + nearest.vy * 0.06;
        const dist = Math.hypot(nearest.x - world.player.x, nearest.y - world.player.y);
        const impact = boltTimeToImpact(nearest, world.player.x, world.player.y);
        if (impact < 0.3 && dist < 130 && world.mirror.cooldownLeft > 0.05) {
          const away = Math.atan2(world.player.y - nearest.y, world.player.x - nearest.x) + Math.PI / 2;
          moveX = Math.cos(away);
          moveY = Math.sin(away);
        } else if (dist < 200) {
          const toward = Math.atan2(nearest.y - world.player.y, nearest.x - world.player.x);
          moveX = Math.cos(toward) * 0.4;
          moveY = Math.sin(toward) * 0.4;
        }
      }
      const driftX = 640 - world.player.x;
      const driftY = 520 - world.player.y;
      if (Math.hypot(driftX, driftY) > 240) {
        moveX += driftX / 400;
        moveY += driftY / 400;
      }
      const len = Math.hypot(moveX, moveY);
      if (len > 1) {
        moveX /= len;
        moveY /= len;
      }
      return { aimX, aimY, moveX, moveY };
    },
    draftPick() {
      let bestIndex = -1;
      let bestRank = Infinity;
      world.draftCards.forEach((card, i) => {
        if (world.scoreState.salt < card.cost) return;
        const rank = priority.indexOf(card.id);
        if (rank < bestRank) {
          bestRank = rank;
          bestIndex = i;
        }
      });
      return bestIndex;
    },
  };
}

function runGame() {
  const input = createInput(canvas);
  const autopilot = autopilotOn ? createAutopilot() : null;
  let screen = autopilotOn ? 'play' : 'title';
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let overSaved = false;

  function announce(message) {
    status.textContent = message;
  }

  function startRun() {
    resetWorld(world);
    screen = 'play';
    overSaved = false;
    accumulator = 0;
    announce('Playing. Reflect the bolts. 3 lives.');
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (world.mode === 'draft' && screen === 'play') {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
      const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
      const cardW = 330;
      const startX = 640 - (cardW * 3 + 40) / 2;
      if (y >= 250 && y <= 580) {
        const index = Math.floor((x - startX) / (cardW + 20));
        if (index >= 0 && index < 3) pickDraftCard(world, index);
      } else if (y > 600) {
        pickDraftCard(world, -1);
      }
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Digit0' && world.mode === 'draft') pickDraftCard(world, -1);
  });

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;

    const actions = input.takeActions();
    if (actions & ACTION_RESTART) {
      startRun();
    } else if (screen === 'title' && (actions & (ACTION_CONFIRM | ACTION_PARRY))) {
      startRun();
    } else if (actions & ACTION_PAUSE && screen === 'play' && world.mode === 'play') {
      screen = 'paused';
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === 'paused') {
      screen = 'play';
      announce('Playing.');
    }
    const pick = input.takeDraftPick();
    if (pick >= 0 && world.mode === 'draft') pickDraftCard(world, pick);

    if (screen === 'play') {
      let steps = 0;
      while (accumulator >= STEP && steps < 60) {
        for (let s = 0; s < speed; s += 1) {
          if (world.mode === 'draft' && autopilot) {
            pickDraftCard(world, autopilot.draftPick());
          }
          const control = autopilot
            ? autopilot.control()
            : { aimX: input.mouse.x, aimY: input.mouse.y, ...input.moveVector() };
          if (!autopilot) {
            control.moveX = control.x;
            control.moveY = control.y;
          }
          stepWorld(world, STEP, control, autopilot ? autopilot.input : input);
        }
        accumulator -= STEP;
        steps += 1;
      }
      if (world.mode === 'over' && !overSaved) {
        overSaved = true;
        if (world.scoreState.score > best) {
          best = world.scoreState.score;
          saveBest(best);
        }
        announce(`Game over. Final score ${world.scoreState.score}. Shattered by ${world.scoreState.killer}. Press R to restart.`);
      }
    } else {
      accumulator = 0;
    }

    const view = screen === 'title' ? 'title' : screen === 'paused' ? 'paused' : world.mode === 'draft' ? 'draft' : world.mode === 'over' ? 'over' : 'play';
    paint(view, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play' && world.mode === 'play') screen = 'paused';
  });

  announce('SALT MIRROR. No weapon — reflect. Click or press Space to play.');
  requestAnimationFrame(frame);
}
