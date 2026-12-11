// shots.js — the screenshot scenes behind ?shot=start|encounter|return|end.
// Each one plays the real rules forward from a fresh world for a fixed
// purpose, steered by a small autopilot (breadth-first path to a target,
// fights when it must), so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { COLS, ROWS } from './config.js';
import { regionRect, regionAt, stepBlocked } from './world.js';
import { movePlayer, answerEncounter } from './play.js';

/** BFS like world.findPath, but `avoid` tiles are treated as blocked too. */
function findPathAvoid(state, fromX, fromY, toX, toY, avoid) {
  const key = (x, y) => `${x},${y}`;
  const prev = new Map();
  const queue = [[fromX, fromY]];
  prev.set(key(fromX, fromY), null);
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    if (x === toX && y === toY) {
      const path = [];
      let cur = key(x, y);
      while (cur) {
        const [cx, cy] = cur.split(',').map(Number);
        path.unshift([cx, cy]);
        cur = prev.get(cur);
      }
      return path.slice(1);
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
      if (prev.has(key(nx, ny))) continue;
      if (avoid && avoid.has(key(nx, ny))) continue;
      if (stepBlocked(state, nx, ny)) continue;
      if (state.foes.some((f) => f.x === nx && f.y === ny)) continue;
      prev.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}

/**
 * Walk toward (tx, ty) one real turn at a time, answering any encounter
 * that opens with `opts.choice` (default '1', fight). Stops after
 * `opts.maxSteps` steps, on arrival, or when the run ends.
 */
function walkTo(game, tx, ty, opts = {}) {
  const state = game.world;
  const maxSteps = opts.maxSteps ?? 400;
  let steps = 0;
  while (!state.over && steps < maxSteps) {
    const p = state.player;
    if (p.x === tx && p.y === ty) return 'arrived';
    if (game.encounterFoe) {
      answerEncounter(game, opts.choice ?? '1');
      continue;
    }
    const path = findPathAvoid(state, p.x, p.y, tx, ty, opts.avoid);
    if (!path || path.length === 0) return 'stuck';
    const [nx, ny] = path[0];
    const before = state.turns;
    movePlayer(game, nx - p.x, ny - p.y);
    if (state.turns === before && !game.encounterFoe) return 'stuck';
    steps += 1;
  }
  return state.over ? 'over' : 'steps';
}

/** Walk beside a foe, then step into it so the encounter opens. */
function walkIntoFoe(game, foe, opts = {}) {
  const state = game.world;
  let best = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const tx = foe.x + dx;
    const ty = foe.y + dy;
    if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) continue;
    if (stepBlocked(state, tx, ty)) continue;
    if (state.foes.some((f) => f.x === tx && f.y === ty)) continue;
    const path = findPathAvoid(state, state.player.x, state.player.y, tx, ty, opts.avoid);
    if (path && (best === null || path.length < best.path.length)) best = { tx, ty, path };
  }
  if (!best) return 'stuck';
  walkTo(game, best.tx, best.ty, opts);
  if (state.over || game.encounterFoe) return 'done';
  movePlayer(game, foe.x - state.player.x, foe.y - state.player.y);
  return game.encounterFoe ? 'done' : 'stuck';
}

function findTile(state, glyph) {
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (state.tiles[y][x] === glyph) return [x, y];
    }
  }
  return null;
}

/**
 * Walk onto each named gear item in turn, the way a thorough player
 * would: rope before the chasm, lantern before the dark cave, cloak
 * before the blizzard. Stops early if the run ends.
 */
function collectGear(game, kinds) {
  for (const kind of kinds) {
    const item = game.world.items.find((it) => it.kind === kind);
    if (!item) continue;
    walkTo(game, item.x, item.y, { choice: '1' });
    if (game.world.over) return;
  }
}

/**
 * Set the game to the named scene and return the screen to draw and any
 * open encounter. 'start' (and anything else) is the title screen.
 */
export function stageShot(name, game) {
  const state = game.world;
  game.screen = 'play';
  if (name === 'encounter') {
    // An ordinary wolf in the Dark Cave (Region 5), met with gear in hand.
    collectGear(game, ['rope', 'lantern', 'cloak']);
    const wolf = state.foes.find((f) => f.glyph === 'w' && regionAt(f.x, f.y) === 5);
    if (wolf) walkIntoFoe(game, wolf, { choice: '1' });
    return { screen: state.over ? 'over' : 'play', encounterFoe: game.encounterFoe };
  }
  if (name === 'return') {
    // Take the relic on the Summit, then walk home a dozen steps through
    // the pass as it changed behind you.
    collectGear(game, ['rope', 'lantern', 'cloak']);
    const relic = findTile(state, 'Y');
    if (relic) walkTo(game, relic[0], relic[1], { choice: '1' });
    if (state.questDone && !state.over) {
      const home = regionRect(1);
      walkTo(game, home.cx, home.cy, { choice: '1', maxSteps: 12 });
    }
    return { screen: state.over ? 'over' : 'play', encounterFoe: null };
  }
  if (name === 'end') {
    // Climb into the blizzard with rope and lantern, but without ever
    // picking up the warm cloak: the autopilot routes around the cloak's
    // tile, then wanders the snow until the cold ends the run — a death
    // the real rules deal out.
    collectGear(game, ['rope', 'lantern']);
    const cloak = state.items.find((it) => it.kind === 'cloak');
    const avoid = cloak ? new Set([`${cloak.x},${cloak.y}`]) : new Set();
    const r6 = regionRect(6);
    walkTo(game, r6.cx, r6.cy, { choice: '1', avoid });
    let guard = 0;
    while (!state.over && guard < 80) {
      guard += 1;
      if (game.encounterFoe) {
        answerEncounter(game, '1');
        continue;
      }
      const p = state.player;
      let moved = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = p.x + dx;
        const ny = p.y + dy;
        if (regionAt(nx, ny) === 6 && !stepBlocked(state, nx, ny)) {
          movePlayer(game, dx, dy);
          moved = true;
          break;
        }
      }
      if (!moved) break;
    }
    return { screen: state.over ? 'over' : 'play', encounterFoe: null };
  }
  return { screen: 'title', encounterFoe: null };
}
