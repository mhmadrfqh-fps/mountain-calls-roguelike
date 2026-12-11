// main.js — boot and the one loop: title → play → (encounter modal) → over.
// Keyboard turns only; the renderer paints what is there every frame.
//
// ?seed=N fixes the seed. ?shot=start|encounter|return|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot — the same code a player runs.
import { createGame, movePlayer, answerEncounter, eatRation } from './play.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7317;

const canvas = document.getElementById('game');
canvas.width = 1280;
canvas.height = 800;
const renderer = createRenderer(canvas);

function runShot(name) {
  const game = createGame(seed);
  const scene = stageShot(name, game);
  game.screen = scene.screen;
  game.encounterFoe = scene.encounterFoe ?? null;
  window.__shotInfo = JSON.stringify({
    shot: name,
    screen: game.screen,
    turns: game.world.turns,
    x: game.world.player.x,
    y: game.world.player.y,
    hp: game.world.player.hp,
    region: game.world.region,
    gear: Object.keys(game.world.gear),
    questDone: game.world.questDone,
    returning: game.world.returning,
    over: game.world.over,
    won: game.world.won,
    deathCause: game.world.deathCause,
    encounter: game.encounterFoe ? game.encounterFoe.name : null,
  });
  document.getElementById('status').textContent = window.__shotInfo;
  let painted = 0;
  function paint() {
    renderer.draw(game.world, game.screen, game.encounterFoe);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const game = createGame(seed);
  const input = createInput();
  renderer.draw(game.world, game.screen, game.encounterFoe);

  function handleKey(key) {
    if (game.screen === 'title') {
      if (key === 'Enter' || key === ' ') {
        game.screen = 'play';
        game.world.log.push('You set out from the Trailhead. The mountain is calling.');
      }
      return;
    }
    if (game.screen === 'over') {
      if (key === 'r' || key === 'R') {
        const fresh = createGame(game.world.seed);
        Object.assign(game.world, fresh.world);
        game.rng = fresh.rng;
        game.world.log.push(`Seed ${game.world.seed}. A new run begins.`);
        game.screen = 'title';
        game.encounterFoe = null;
      } else if (key === 'Enter' || key === ' ') game.screen = 'title';
      return;
    }
    if (game.encounterFoe) {
      if (['1', '2', '3', '4'].includes(key)) answerEncounter(game, key);
      return;
    }
    const move = input.moveOf(key);
    if (move) movePlayer(game, move[0], move[1]);
    else if (key === 'h' || key === 'H') eatRation(game);
    else if (key === 'r' || key === 'R') {
      game.screen = 'title';
      game.world.log.push('Run abandoned — back to the title screen.');
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    for (const key of input.takeKeys()) handleKey(key);
    renderer.draw(game.world, game.screen, game.encounterFoe);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
