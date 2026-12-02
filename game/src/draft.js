// The between-wave draft: pick 1 of 3 upgrades, paid in salt.
//
// Salt comes from kills; the draft is where a run takes shape — a wider
// wedge, a longer perfect window, chain insurance, a bigger shatterwave.
// Cards the player cannot afford are shown dimmed with their cost, and
// skipping pays +15 salt, so the choice is always a real one.

import { SALT, UPGRADES } from './config.js';

export function createUpgradeState() {
  return {
    wide: false,
    long: false,
    lens: false,
    keeper: false,
    swift: false,
    heart: 0,
    nova: false,
    magnet: false,
    double: false,
    owned: [],
  };
}

/** Deal 3 distinct upgrades the player does not already own (heart stacks). */
export function dealDraftCards(random, upgrades) {
  const pool = UPGRADES.filter((u) => u.id === 'heart' || !upgrades.owned.includes(u.id));
  const cards = [];
  const used = new Set();
  while (cards.length < 3 && used.size < pool.length) {
    const index = Math.floor(random() * pool.length);
    if (used.has(index)) continue;
    used.add(index);
    cards.push(pool[index]);
  }
  return cards;
}

/**
 * Buy a draft card: pays the salt, applies the upgrade, returns true.
 * Returns false (and changes nothing) when the player cannot afford it.
 */
export function buyDraftCard(world, card) {
  const { scoreState, upgrades, player } = world;
  if (scoreState.salt < card.cost) return false;
  scoreState.salt -= card.cost;
  upgrades.owned.push(card.id);
  if (card.id === 'heart') {
    upgrades.heart += 1;
    player.lives = Math.min(5, player.lives + 1);
  } else {
    upgrades[card.id] = true;
  }
  return true;
}

/** Skip the draft: +15 salt and on to the next wave. */
export function skipDraft(world) {
  world.scoreState.salt += SALT.skipDraft;
  world.scoreState.saltEarned += SALT.skipDraft;
  return SALT.skipDraft;
}
