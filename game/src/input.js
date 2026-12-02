// Keyboard and mouse input, built for same-frame answers.
//
// The one rule that matters: a parry press is timestamped the moment the
// browser delivers it and queued; sampleParryInputBeforeCollision() drains
// that queue at the TOP of the world step, before any bolt moves or any
// collision is tested. A press that lands between two frames therefore
// opens the wedge in the very next collision pass — never a frame late.
// Held movement keys and the mouse aim are read the same way, fresh every
// step, so steering and aim also answer in the same frame.

export const ACTION_PARRY = 1;
export const ACTION_RESTART = 2;
export const ACTION_PAUSE = 4;
export const ACTION_CONFIRM = 8;

/**
 * Drain every queued parry press BEFORE the collision pass of this frame.
 * Returns the earliest press timestamp, or 0 when no press is waiting.
 * world.step() calls this first, ahead of bolt movement and ahead of
 * every hit test — that ordering is what makes the parry answer in the
 * same frame the player pressed.
 */
export function sampleParryInputBeforeCollision(parryQueue) {
  if (parryQueue.length === 0) return 0;
  const earliest = parryQueue[0];
  parryQueue.length = 0;
  return earliest;
}

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const PARRY_KEYS = new Set(['Space', 'KeyJ', 'KeyK']);
const DIGITS = new Set(['Digit1', 'Digit2', 'Digit3']);

export function createInput(canvas) {
  const held = { left: false, right: false, up: false, down: false };
  const mouse = { x: 640, y: 300, inside: false };
  let parryQueue = [];
  let actions = 0;
  let draftPick = -1;

  function queueParryPress() {
    // Timestamped at delivery: the world step compares this stamp with
    // the bolt's time-to-impact to judge the 120 ms perfect window.
    parryQueue.push(performance.now());
    actions |= ACTION_PARRY;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (PARRY_KEYS.has(event.code)) {
      if (!event.repeat) queueParryPress();
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (DIGITS.has(event.code)) {
      draftPick = Number(event.code.slice(-1)) - 1;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
  });
  window.addEventListener('blur', () => {
    held.left = held.right = held.up = held.down = false;
    parryQueue = [];
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 800;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 800;
    mouse.inside = true;
    queueParryPress();
    actions |= ACTION_CONFIRM;
    event.preventDefault();
  });

  return {
    held,
    mouse,

    /** Same-frame parry sampling: see sampleParryInputBeforeCollision. */
    sampleParryInputBeforeCollision() {
      return sampleParryInputBeforeCollision(parryQueue);
    },

    /** One-shot actions since the last call (restart, pause, confirm). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },

    /** Draft card chosen by number key since the last call, or -1. */
    takeDraftPick() {
      const pick = draftPick;
      draftPick = -1;
      return pick;
    },

    /** Steering vector from held keys, normalised. */
    moveVector() {
      let x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      let y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
  };
}
