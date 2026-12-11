// play.js — the rules a turn runs through, shared by the live game and the
// screenshot scenes: create a game, move the adventurer one step, answer an
// encounter, eat a ration. No DOM here; main.js owns the screen and input.
import { createRandom } from './random.js';
import { createWorld, afterStep, stepBlocked, endRun, regionAt } from './world.js';
import { resolveChoice } from './encounter.js';
import { PLAYER_MAX_HP } from './config.js';

export function createGame(seed) {
  const rng = createRandom(seed);
  const world = createWorld(seed, rng);
  world.log.push(`Seed ${seed}. Quest: ${world.quest.name}. Find the shrine in Region 3 — it holds the TRUE CLUE.`);
  return { world, rng, screen: 'title', encounterFoe: null };
}

/** One move step. Returns true when a turn was spent. */
export function movePlayer(game, dx, dy) {
  const state = game.world;
  if (state.over || game.encounterFoe) return false;
  const p = state.player;
  const nx = p.x + dx;
  const ny = p.y + dy;
  const foe = state.foes.find((f) => f.x === nx && f.y === ny);
  if (foe) {
    game.encounterFoe = foe;
    state.foesFaced += 1;
    state.log.push(`A ${foe.name} blocks the trail! Choose: fight, sneak, offer food, or torch.`);
    return true;
  }
  const blocked = stepBlocked(state, nx, ny);
  if (blocked) {
    state.log.push(blocked);
    return false;
  }
  p.x = nx;
  p.y = ny;
  state.turns += 1;
  afterStep(state, game.rng);
  // Walking home with the quest done ends the run in victory.
  if (state.returning && !state.over && regionAt(p.x, p.y) === 1) {
    endRun(state, true, '');
    game.screen = 'over';
  }
  if (state.over) game.screen = 'over';
  return true;
}

/** Answer the open encounter with '1'..'4'. Returns true when it closed. */
export function answerEncounter(game, choice) {
  if (!game.encounterFoe) return true;
  const result = resolveChoice(game.world, game.encounterFoe, choice, game.rng);
  if (result.done) game.encounterFoe = null;
  if (game.world.over) game.screen = 'over';
  return result.done;
}

export function eatRation(game) {
  const state = game.world;
  const p = state.player;
  if (state.over || game.encounterFoe) return;
  if (p.rations <= 0) {
    state.log.push('No rations left.');
    return;
  }
  if (p.hp >= PLAYER_MAX_HP) {
    state.log.push('Already at full health.');
    return;
  }
  p.rations -= 1;
  p.hp = Math.min(PLAYER_MAX_HP, p.hp + 5);
  state.turns += 1;
  state.log.push(`You eat a ration. +5 HP (now ${p.hp}). Rations: ${p.rations}.`);
}
