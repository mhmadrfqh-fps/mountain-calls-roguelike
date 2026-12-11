// encounter.js — the ordinary encounter: the game's first-place measure.
// Bumping a foe opens a choice, and the choice — not a die roll alone —
// decides how it ends. Every option prints what it will do before you pick
// it, so the tactic is a decision, not a guess.
//
//   1 FIGHT  — your damage (3, or 6 with a spear) against the foe's HP;
//              the foe hits back for its attack each round you trade blows.
//   2 SNEAK  — timid foes (goat, crow) always let you slip past; a wolf or
//              bandit spots you half the time and lands a free hit; the
//              storm eagle watches from above and spots you 3 times in 4;
//              the cave snake never lets you sneak past at all.
//   3 OFFER RATION — a hungry goat, wolf or bandit takes the food and
//              leaves; a crow wants shiny things, not food — but it will
//              trade for a shiny trinket if you carry one; the Beast
//              cannot be bought.
//   4 USE TORCH — fire drives off a goat, crow, wolf or snake; a bandit
//              laughs at it and hits you; the Beast is not afraid of fire.

/** One ASCII portrait per foe, drawn for the encounter modal. */
export const FOE_ART = {
  g: [
    '   /\\_/\\',
    '  ( o.o )',
    '   > ^ <',
    '  /|   |\\',
  ],
  c: [
    '   ,,,',
    '  (o>  )',
    '  / )  )',
    '  / /  ',
  ],
  w: [
    '  /\\_/\\',
    ' ( o.o )',
    '  > ^ <',
    ' /|   |\\',
  ],
  b: [
    '   _____',
    '  | . . |',
    '  |  -  |',
    '  \\_____/',
  ],
  B: [
    '  /\\___/\\',
    ' (  o o  )',
    '  (  =  )',
    '  /|___|\\',
  ],
  s: [
    '   ~~~~~',
    '  / o o \\',
    '  \\  ^  /',
    '   \\___/',
  ],
  e: [
    '  \\  |  /',
    '   \\o o/',
    '    \\V/',
    '   /   \\',
  ],
};
import { PLAYER_BASE_DMG, PLAYER_SPEAR_DMG } from './config.js';
import { FOES, completeQuest, endRun } from './world.js';

export function describeFoe(foe) {
  return `${foe.name} — HP ${foe.hp}, hits for ${foe.atk}`;
}

/** The chance a sneak succeeds against this foe (timid foes never notice). */
export function sneakChance(foe) {
  if (foe.timid) return 1;
  if (foe.glyph === 's') return 0; // the snake feels every step on the stone
  if (foe.glyph === 'e') return 0.25; // the eagle watches from above
  return 0.5;
}

/** The cheapest safe play, in plain words, for the encounter modal. */
export function bestSafePlay(state, foe) {
  if (foe.timid) return 'Best safe play: SNEAK (2) — it never notices you.';
  if (foe.glyph === 's' && state.gear.torch) return 'Best safe play: TORCH (4) — fire drives the snake off.';
  if (foe.glyph !== 'b' && foe.glyph !== 'B' && state.gear.torch) return 'Best safe play: TORCH (4) — fire drives it off, unharmed.';
  if (foe.glyph === 'c' && state.gear.trinket) return 'Best safe play: OFFER (3) — the crow trades for your shiny trinket.';
  if (foe.glyph !== 'c' && foe.glyph !== 'B' && state.player.rations > 0) return 'Best safe play: OFFER (3) — costs 1 ration, no HP lost.';
  if (foe.glyph === 's') return 'Best safe play: none is free — FIGHT (1) or bring a torch next time.';
  return 'Best safe play: none is free — weigh FIGHT (1) against SNEAK (2).';
}
export function encounterOptions(state, foe) {
  const hasSpear = !!state.gear.spear;
  const hasTorch = !!state.gear.torch;
  const dmg = hasSpear ? PLAYER_SPEAR_DMG : PLAYER_BASE_DMG;
  const rounds = Math.ceil(foe.hp / dmg);
  const fightCost = (rounds - 1) * foe.atk;
  return [
    {
      key: '1', label: 'FIGHT',
      detail: `You hit for ${dmg}; it takes ${rounds} round${rounds > 1 ? 's' : ''} — you take about ${fightCost} damage.`,
    },
    {
      key: '2', label: 'SNEAK PAST',
      detail: foe.timid
        ? 'Timid — it never notices you. You slip past unharmed.'
        : foe.glyph === 's'
          ? 'The snake feels every step — it will always catch you.'
          : foe.glyph === 'e'
            ? 'The eagle watches from above — it spots you 3 times in 4.'
            : 'It may spot you (about half the time) and land a free hit.',
    },
    {
      key: '3', label: 'OFFER A RATION',
      detail: foe.glyph === 'c'
        ? state.gear.trinket
          ? 'The crow takes your shiny trinket and flies off, cawing.'
          : 'The crow wants shiny things, not food. It will refuse — find a trinket.'
        : foe.glyph === 'B'
          ? 'The Beast cannot be bought. It will refuse.'
          : state.player.rations > 0
            ? `It takes your food and leaves. Rations left: ${state.player.rations - 1}.`
            : 'You have no rations to offer.',
    },
    {
      key: '4', label: 'USE TORCH',
      detail: !hasTorch
        ? 'You carry no torch.'
        : foe.glyph === 'b'
          ? 'The bandit laughs at fire — and hits you.'
          : foe.glyph === 'B'
            ? 'The Beast is not afraid of fire.'
            : 'Fire drives it off at once, unharmed.',
    },
  ];
}

/**
 * Resolve one choice. Returns { done } — done when the encounter is over
 * (foe gone, or the player dead). A failed sneak or a refused offer leaves
 * the encounter open so the player picks again, poorer for it.
 */
export function resolveChoice(state, foe, choice, rng) {
  const p = state.player;
  const log = (m) => state.log.push(m);
  const removeFoe = () => {
    const i = state.foes.indexOf(foe);
    if (i >= 0) state.foes.splice(i, 1);
    state.foesBeaten += 1;
  };
  const hurt = (dmg, cause) => {
    p.hp -= dmg;
    log(`- ${dmg} HP (${cause}). HP ${Math.max(p.hp, 0)}.`);
    if (p.hp <= 0) {
      p.hp = 0;
      endRun(state, false, cause);
      return true;
    }
    return false;
  };

  if (choice === '1') {
    const dmg = state.gear.spear ? PLAYER_SPEAR_DMG : PLAYER_BASE_DMG;
    const rounds = Math.ceil(foe.hp / dmg);
    log(`You fight the ${foe.name} — ${rounds} round${rounds > 1 ? 's' : ''}, it hits back ${foe.atk} each round.`);
    foe.hp -= dmg * rounds;
    const taken = (rounds - 1) * foe.atk;
    if (taken > 0 && hurt(taken, `the ${foe.name}`)) return { done: true };
    log(`You beat the ${foe.name}.`);
    removeFoe();
    if (foe.glyph === 'B' && !state.questDone) {
      completeQuest(state, 'The Ridge Beast flees down the far slope — driven out!', rng);
    }
    return { done: true };
  }
  if (choice === '2') {
    if (rng.chance(sneakChance(foe))) {
      log(`You slip past the ${foe.name} without a sound.`);
      removeFoe();
      return { done: true };
    }
    log(foe.glyph === 's' ? `The ${foe.name} feels your step and strikes!` : `The ${foe.name} spots you!`);
    if (hurt(foe.atk, `the ${foe.name}`)) return { done: true };
    return { done: false };
  }
  if (choice === '3') {
    if (foe.glyph === 'c' && state.gear.trinket) {
      delete state.gear.trinket;
      log('The crow snatches your shiny trinket and flies off, cawing with delight.');
      removeFoe();
      return { done: true };
    }
    if (foe.glyph === 'c' || foe.glyph === 'B') {
      log(foe.glyph === 'c' ? 'The crow pecks at the ration and refuses — it wants shiny things.' : 'The Beast sniffs your ration and roars. It cannot be bought.');
      return { done: false };
    }
    if (p.rations <= 0) {
      log('You have no rations to offer.');
      return { done: false };
    }
    p.rations -= 1;
    log(`The ${foe.name} takes your ration and ambles away.`);
    removeFoe();
    return { done: true };
  }
  if (choice === '4') {
    if (!state.gear.torch) {
      log('You carry no torch.');
      return { done: false };
    }
    if (foe.glyph === 'b') {
      log('The bandit laughs at your torch —');
      if (hurt(foe.atk, 'the pass bandit')) return { done: true };
      return { done: false };
    }
    if (foe.glyph === 'B') {
      log('The Beast stares into the flame, unafraid.');
      return { done: false };
    }
    log(`The ${foe.name} flees the flame!`);
    removeFoe();
    return { done: true };
  }
  return { done: false };
}

export { FOES };
