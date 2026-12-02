// SALT MIRROR v3 — every tuning number, colour and table in one place.
// The playfield is a fixed 1280x800 logical arena; the renderer scales it to
// the window, so no rule depends on the screen size. No network, no assets:
// every sprite is drawn with canvas paths from the numbers below.

export const FIELD = { width: 1280, height: 800, wall: 44 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 19,
  speed: 355,
  startX: 640,
  startY: 520,
  invulnerableSeconds: 1.3,
  lives: 3,
  maxLives: 5,
};

// The mirror wedge: a silver sector in front of the player. A parry press
// opens it for parrySeconds; a bolt caught inside it is reflected. A catch
// inside perfectSeconds of impact (120 ms) pays double and cracks the
// salt-glass fracture. Sampling order is the whole point of v3: the press
// is read BEFORE the collision pass of the same frame (see input.js and
// mirror.js), so the wedge answers in the frame the player pressed.
export const MIRROR = {
  reach: 132,
  halfAngle: 0.58,
  parrySeconds: 0.22,
  cooldownSeconds: 0.1,
  perfectSeconds: 0.12,
  riskRadius: 78,
  grazeRadius: 52,
  chainSeconds: 2.6,
  maxChain: 8,
  hitStopSeconds: 0.04,
};

export const SHATTER = {
  meterMax: 100,
  radius: 292,
  perPerfect: 18,
  perGraze: 10,
  perKill: 6,
  pointsPerBolt: 150,
};

// Six bolt kinds, each with its own silhouette, colour, speed and behaviour.
// base = score paid for reflecting it (before chain multiplier and the x2
// perfect bonus). The legend chips in the HUD use these exact colours.
export const BOLT_KINDS = [
  { id: 'NEEDLE', color: '#e8261c', core: '#ffffff', speed: 545, radius: 9, base: 100, shape: 'triangle' },
  { id: 'ORB', color: '#f07d00', core: '#fff3d6', speed: 245, radius: 17, base: 120, shape: 'ring' },
  { id: 'SHARD', color: '#8b2fc9', core: '#f3e2ff', speed: 350, radius: 13, base: 150, shape: 'diamond', bounces: 2 },
  { id: 'SEEKER', color: '#d90f6e', core: '#ffe0ef', speed: 305, radius: 12, base: 180, shape: 'arrowhead', turnRate: 1.7 },
  { id: 'SPLITTER', color: '#0a84c9', core: '#e0f4ff', speed: 285, radius: 14, base: 160, shape: 'double-dot', splitAfter: 0.95 },
  { id: 'LANCE', color: '#c99200', core: '#fff6cf', speed: 720, radius: 10, base: 220, shape: 'bar', telegraphSeconds: 0.72 },
];

export const SENTRY = {
  radius: 24,
  fireSeconds: 2.35,
  fireSecondsPerWave: -0.09,
  minFireSeconds: 1.05,
  aimSpread: 0.14,
  armoredFromWave: 6,
};

export const BOSS = {
  name: 'THE GLAZIER',
  everyWaves: 5,
  radius: 62,
  baseHp: 30,
  hpPerBoss: 10,
  beatSeconds: 3.4,
  hitPoints: 200,
  killPoints: 5000,
};

// Nine draft upgrades. After every cleared wave the player picks 1 of 3,
// paid in salt (earned from kills). The pool is the depth: wide wedge,
// longer perfect window, chain insurance, shatter reach and more.
export const UPGRADES = [
  { id: 'wide', name: 'WIDE MIRROR', cost: 30, text: 'Wedge arc +18 degrees' },
  { id: 'long', name: 'LONG PARRY', cost: 35, text: 'Parry stays open +70 ms' },
  { id: 'lens', name: 'PERFECT LENS', cost: 45, text: 'Perfect window 120 ms -> 170 ms' },
  { id: 'keeper', name: 'CHAIN KEEPER', cost: 50, text: 'A hit halves the chain, never erases it' },
  { id: 'swift', name: 'SWIFT SALT', cost: 30, text: 'Move 16% faster' },
  { id: 'heart', name: 'SALT HEART', cost: 60, text: '+1 life now (max 5)' },
  { id: 'nova', name: 'SHATTER NOVA', cost: 55, text: 'Shatterwave radius +95' },
  { id: 'magnet', name: 'GRAZE MAGNET', cost: 40, text: 'Graze radius +20, grazes pay double' },
  { id: 'double', name: 'DOUBLE SALT', cost: 45, text: 'All salt earned x2' },
];

export const SALT = { perKill: 8, perPerfectKill: 14, perWaveClear: 20, skipDraft: 15 };

export const SCORE = { killBonus: 50, graze: 50, riskBonus: 200 };

export const PALETTE = {
  floorCenter: '#f2f7fa',
  floorMid: '#c3d9e6',
  floorEdge: '#7ea6bf',
  grid: 'rgba(23,64,94,0.28)',
  wall: '#123a52',
  wallTrim: '#2e7ea6',
  sentryBody: '#16324a',
  sentryEdge: '#0a1f31',
  playerBody: '#ffffff',
  playerCape: '#0f7d8c',
  playerEdge: '#123a52',
  wedge: 'rgba(186,230,253,0.55)',
  wedgeEdge: '#0e7490',
  wedgeFlash: '#ffffff',
  fracture: '#ffffff',
  fractureShadow: '#0284c7',
  hudBar: 'rgba(10,31,49,0.92)',
  hudText: '#ffffff',
  hudDim: '#a8c6da',
  gold: '#fbbf24',
  danger: '#e8261c',
  panel: 'rgba(10,31,49,0.94)',
  card: '#f8fafc',
  cardEdge: '#0e7490',
  ink: '#0a1f31',
};

export const FONT = '"Arial Black", Arial, Helvetica, sans-serif';
export const FONT_BODY = 'Arial, Helvetica, sans-serif';
export const BEST_KEY = 'salt-mirror-v3.best';

/** How many sentries a normal wave fields: wave 8 fields 20. */
export function sentriesForWave(wave) {
  return 4 + wave * 2;
}

/** Which bolt kinds a wave may fire: kinds unlock as waves climb. */
export function boltKindsForWave(wave) {
  const kinds = [0, 1];
  if (wave >= 2) kinds.push(2);
  if (wave >= 3) kinds.push(4);
  if (wave >= 4) kinds.push(3);
  if (wave >= 6) kinds.push(5);
  return kinds;
}
