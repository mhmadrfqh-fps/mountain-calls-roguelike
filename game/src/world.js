// world.js — the seeded mountain pass: nine connected regions, one quest,
// one true clue, gear that gates danger, and a pass that changes behind you.
//
// A tile is one character. Terrain: '#' mountain wall, '.' trail, 'T' pine,
// '*' snow, '~' stream, ' ' chasm void, 'X' rockfall, ',' dark cave floor.
// Things standing on the pass: '@' the adventurer, 'g' goat, 'c' crow,
// 'w' wolf, 'b' bandit, 'B' the beast, 's' cave snake, 'e' storm eagle,
// 'S' shrine, '?' clue stone, 'A' altar, 'R' rope, 'L' lantern, 'C' cloak,
// '!' torch, '/' spear, '%' ration, '+' healing herb, '$' shiny trinket,
// 'Y' the relic.
import {
  COLS, ROWS, REGION_W, REGION_H, REGION_GAP_X, REGION_GAP_Y,
  PASS_CHAIN, PLAYER_MAX_HP, START_RATIONS,
  BLIZZARD_DMG, DARK_DMG,
} from './config.js';

export const QUESTS = {
  relic: {
    key: 'relic',
    name: 'RECOVER THE RELIC',
    target: 'the Sun Relic',
    targetGlyph: 'Y',
    done: 'Relic recovered.',
  },
  curse: {
    key: 'curse',
    name: 'BREAK THE CURSE',
    target: 'the Cursed Shrine',
    targetGlyph: 'S',
    done: 'Curse broken.',
  },
  beast: {
    key: 'beast',
    name: 'DRIVE OUT THE BEAST',
    target: 'the Ridge Beast',
    targetGlyph: 'B',
    done: 'Beast driven out.',
  },
};

export const GEAR = {
  rope: { glyph: 'R', name: 'rope', blurb: 'rope — cross the chasm (Region 4)' },
  lantern: { glyph: 'L', name: 'lantern', blurb: 'lantern — light the dark cave (Region 5)' },
  cloak: { glyph: 'C', name: 'warm cloak', blurb: 'warm cloak — stand the blizzard (Region 6)' },
  torch: { glyph: '!', name: 'torch', blurb: 'torch — scare wolves, crows, goats and snakes' },
  spear: { glyph: '/', name: 'spear', blurb: 'spear — fight for 6 damage, not 3' },
  trinket: { glyph: '$', name: 'shiny trinket', blurb: 'shiny trinket — a crow will trade for it' },
};

export const FOES = {
  g: { glyph: 'g', name: 'mountain goat', hp: 4, atk: 2, timid: true },
  c: { glyph: 'c', name: 'shrine crow', hp: 3, atk: 1, timid: true },
  w: { glyph: 'w', name: 'grey wolf', hp: 6, atk: 3, timid: false },
  b: { glyph: 'b', name: 'pass bandit', hp: 8, atk: 3, timid: false },
  B: { glyph: 'B', name: 'the Ridge Beast', hp: 14, atk: 4, timid: false },
  // New foes: the snake haunts the dark cave (fire drives it off, but it
  // never lets you sneak past), the eagle watches the high ridges from
  // above (it spots a sneaking climber three times in four).
  s: { glyph: 's', name: 'cave snake', hp: 5, atk: 2, timid: false },
  e: { glyph: 'e', name: 'storm eagle', hp: 5, atk: 3, timid: false },
};

// Where each region sits on the grid, and what region a tile belongs to.
export function regionRect(n) {
  const c = (n - 1) % 3;
  const r = Math.floor((n - 1) / 3);
  return {
    x: c * (REGION_W + REGION_GAP_X),
    y: r * (REGION_H + REGION_GAP_Y),
    w: REGION_W,
    h: REGION_H,
    cx: c * (REGION_W + REGION_GAP_X) + Math.floor(REGION_W / 2),
    cy: r * (REGION_H + REGION_GAP_Y) + Math.floor(REGION_H / 2),
  };
}

export function regionAt(x, y) {
  for (let n = 1; n <= 9; n += 1) {
    const r = regionRect(n);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return n;
  }
  return 0; // corridor or mountain
}

export function regionName(n) {
  return [
    '', 'Trailhead', 'Pinewood', 'Old Shrine', 'The Chasm', 'Dark Cave',
    'Blizzard Ridge', 'Goat Crags', 'Bandit Hollow', 'The Summit',
  ][n];
}

/** Build a fresh pass from a seed. Returns the whole mutable game state. */
export function createWorld(seed, rng) {
  const questKey = ['relic', 'curse', 'beast'][seed % 3];
  const quest = QUESTS[questKey];
  const tiles = [];
  for (let y = 0; y < ROWS; y += 1) tiles.push(new Array(COLS).fill('#'));

  // Carve the nine region floors.
  for (let n = 1; n <= 9; n += 1) {
    const r = regionRect(n);
    for (let y = r.y; y < r.y + r.h; y += 1) {
      for (let x = r.x; x < r.x + r.w; x += 1) tiles[y][x] = '.';
    }
  }

  // Carve corridors: the snake chain, one link at a time.
  const links = [];
  for (let i = 0; i < PASS_CHAIN.length - 1; i += 1) links.push([PASS_CHAIN[i], PASS_CHAIN[i + 1]]);
  const corridors = {}; // "a-b" -> list of [x, y] tiles
  for (const [a, b] of links) {
    const ra = regionRect(a);
    const rb = regionRect(b);
    const path = [];
    let x = ra.cx;
    let y = ra.cy;
    while (x !== rb.cx) {
      x += x < rb.cx ? 1 : -1;
      tiles[y][x] = '.';
      path.push([x, y]);
    }
    while (y !== rb.cy) {
      y += y < rb.cy ? 1 : -1;
      tiles[y][x] = '.';
      path.push([x, y]);
    }
    corridors[`${Math.min(a, b)}-${Math.max(a, b)}`] = path;
  }

  // Region dressing, fixed by the seed's quest only in the summit.
  const scatter = (n, glyph, count) => {
    const r = regionRect(n);
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < 400) {
      guard += 1;
      const x = r.x + 1 + rng.int(r.w - 2);
      const y = r.y + 1 + rng.int(r.h - 2);
      if (tiles[y][x] === '.') {
        tiles[y][x] = glyph;
        placed += 1;
      }
    }
  };
  scatter(1, 'T', 3);
  scatter(2, 'T', 9);
  scatter(6, '*', 14);
  scatter(7, '#', 5);
  scatter(8, 'T', 4);
  // The chasm: a void band right across Region 4, no dry way over — the
  // only crossing is to step on the void itself, which needs a rope.
  const r4 = regionRect(4);
  for (let x = r4.x; x < r4.x + r4.w; x += 1) {
    tiles[r4.y + 3][x] = ' ';
    tiles[r4.y + 4][x] = ' ';
  }
  // The dark cave floor of Region 5.
  const r5 = regionRect(5);
  for (let y = r5.y; y < r5.y + r5.h; y += 1) {
    for (let x = r5.x; x < r5.x + r5.w; x += 1) {
      if (tiles[y][x] === '.') tiles[y][x] = ',';
    }
  }
  // A stream through Region 2, with a ford where the trail crosses it —
  // the corridor row stays open, or the east of the pass is cut off.
  const r2 = regionRect(2);
  for (let y = r2.y; y < r2.y + r2.h; y += 1) {
    if (y !== r2.cy) tiles[y][r2.x + 14] = '~';
  }

  // Fixed things: shrine and clue stone in Region 3, altar in Region 9.
  const r3 = regionRect(3);
  tiles[r3.y + 2][r3.x + 4] = 'S';
  tiles[r3.y + 5][r3.x + 15] = '?';
  const r9 = regionRect(9);
  tiles[r9.y + 3][r9.x + 10] = 'A';
  if (questKey === 'relic') tiles[r9.y + 3][r9.x + 11] = 'Y';

  const state = {
    seed,
    quest,
    tiles,
    corridors,
    player: { x: regionRect(1).cx, y: regionRect(1).cy, hp: PLAYER_MAX_HP, rations: START_RATIONS },
    gear: {},
    log: [],
    turns: 0,
    visited: new Set([1]),
    foesFaced: 0,
    foesBeaten: 0,
    questDone: false,
    returning: false,
    changedAt: -1,
    blizzardRegion: 6,
    over: false,
    won: false,
    blessed: false,
    deathCause: '',
    items: [],
    foes: [],
  };

  const putItem = (region, glyph, kind) => {
    const r = regionRect(region);
    for (let tries = 0; tries < 60; tries += 1) {
      const x = r.x + 1 + rng.int(r.w - 2);
      const y = r.y + 1 + rng.int(r.h - 2);
      if (tiles[y][x] === '.' || tiles[y][x] === ',') {
        state.items.push({ x, y, glyph, kind });
        return;
      }
    }
  };
  putItem(2, 'R', 'rope');
  putItem(3, 'L', 'lantern');
  putItem(3, 'C', 'cloak');
  putItem(7, '!', 'torch');
  putItem(8, '/', 'spear');
  putItem(3, '$', 'trinket');
  putItem(2, '%', 'ration');
  putItem(4, '%', 'ration');
  putItem(6, '%', 'ration');
  putItem(8, '%', 'ration');
  // Healing herbs grow where the trail is kind: one near the start, one
  // in the dark cave, one on the summit approach. Picking one up heals.
  putItem(1, '+', 'herb');
  putItem(5, '+', 'herb');
  putItem(8, '+', 'herb');

  const putFoe = (region, glyph) => {
    const r = regionRect(region);
    for (let tries = 0; tries < 60; tries += 1) {
      const x = r.x + 1 + rng.int(r.w - 2);
      const y = r.y + 1 + rng.int(r.h - 2);
      const t = tiles[y][x];
      if ((t === '.' || t === ',' || t === '*') && !state.foes.some((f) => f.x === x && f.y === y)) {
        state.foes.push({ x, y, glyph, ...FOES[glyph] });
        return;
      }
    }
  };
  putFoe(2, 'g');
  putFoe(2, 'g');
  putFoe(3, 'c');
  putFoe(3, 'c');
  putFoe(4, 'b');
  putFoe(5, 'w');
  putFoe(5, 'w');
  putFoe(5, 's');
  putFoe(5, 's');
  putFoe(6, 'w');
  putFoe(6, 'e');
  putFoe(7, 'g');
  putFoe(7, 'g');
  putFoe(7, 'e');
  putFoe(8, 'b');
  putFoe(8, 'w');
  if (questKey === 'beast') putFoe(9, 'B');

  state.clue = `TRUE CLUE — ${quest.target} waits at the SUMMIT, REGION 9. ` +
    'Bring rope for the chasm, a lantern for the dark cave, a cloak for the blizzard.';
  state.region = 1;
  state.regionLabel = regionName(1);
  return state;
}

/** Can the adventurer step onto (x, y) with this gear? Returns a reason when not. */
export function stepBlocked(state, x, y) {
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return 'The mountain ends here.';
  const t = state.tiles[y][x];
  if (t === '#' || t === 'X') return t === 'X' ? 'Rockfall blocks the way — the pass has changed.' : 'Solid mountain.';
  if (t === 'T') return 'A pine blocks the way.';
  if (t === '~') return 'The stream is too swift to wade.';
  if (t === ' ') return state.gear.rope ? null : 'The chasm yawns below — you need a ROPE to cross.';
  if (t === 'S' || t === 'A' || t === '?') return null; // shrine, altar, clue stone: step beside, examine by standing on
  return null;
}

/** The tile the player stands on, after a move: hazards, pickups, quest. */
export function afterStep(state, rng) {
  const p = state.player;
  const region = regionAt(p.x, p.y);
  if (region > 0 && !state.visited.has(region)) {
    state.visited.add(region);
    state.log.push(`You enter Region ${region} — ${regionName(region)}.`);
  }
  if (region > 0) {
    state.region = region;
    state.regionLabel = regionName(region);
  }
  // Gear and rations are picked up by walking over them. Herbs heal on
  // the spot (+4 HP); everything else joins your gear.
  const itemIndex = state.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (itemIndex >= 0) {
    const item = state.items[itemIndex];
    state.items.splice(itemIndex, 1);
    if (item.kind === 'ration') {
      p.rations += 1;
      state.log.push(`Picked up a ration. Rations: ${p.rations}.`);
    } else if (item.kind === 'herb') {
      const healed = Math.min(PLAYER_MAX_HP - p.hp, 4);
      p.hp += healed;
      state.log.push(healed > 0 ? `You chew a healing herb. +${healed} HP (now ${p.hp}).` : 'You find a healing herb, but you are already at full health.');
    } else {
      state.gear[item.kind] = true;
      state.log.push(`Picked up ${GEAR[item.kind].name}. ${GEAR[item.kind].blurb}.`);
    }
  }
  // The shrine blesses you once: stand on it and the mountain gives
  // back a little strength (+3 HP). The clue stone is read the same way.
  if (state.tiles[p.y][p.x] === 'S' && !state.blessed) {
    state.blessed = true;
    const healed = Math.min(PLAYER_MAX_HP - p.hp, 3);
    p.hp += healed;
    state.log.push(healed > 0 ? `The old shrine blesses you. +${healed} HP (now ${p.hp}).` : 'The old shrine blesses you — you feel steady.');
  }
  // The clue stone, read by standing on it.
  if (state.tiles[p.y][p.x] === '?') state.log.push(state.clue);
  // Hazards of the ground you stand on.
  if (region === state.blizzardRegion && !state.gear.cloak) {
    p.hp -= BLIZZARD_DMG;
    state.log.push(`Blizzard bites! -${BLIZZARD_DMG} HP without a warm cloak.`);
    if (p.hp <= 0) state.deathCause = 'the blizzard';
  }
  if (region === 5 && !state.gear.lantern) {
    p.hp -= DARK_DMG;
    state.log.push(`You stumble in the dark cave. -${DARK_DMG} HP without a lantern.`);
    if (p.hp <= 0) state.deathCause = 'the dark cave';
  }
  // The quest target, reached on the summit.
  if (!state.questDone && region === 9) {
    const t = state.tiles[p.y][p.x];
    if (state.quest.key === 'relic' && t === 'Y') {
      state.tiles[p.y][p.x] = '.';
      completeQuest(state, 'You lift the Sun Relic from the altar!', rng);
    } else if (state.quest.key === 'curse' && t === 'A') {
      completeQuest(state, 'You speak the breaking words — the curse lifts!', rng);
    }
  }
  if (p.hp <= 0) {
    p.hp = 0;
    endRun(state, false, state.deathCause || 'the mountain itself');
  }
}

/** The quest is done: the pass changes behind you and you must walk home. */
export function completeQuest(state, message, rng) {
  state.questDone = true;
  state.returning = true;
  state.changedAt = state.turns;
  state.log.push(message);
  state.log.push('THE PASS HAS CHANGED behind you! Rockfall blocks old trails; a new cut opens; the blizzard has moved.');
  // Rockfall blocks two old corridors; a new shortcut opens between 5 and 8.
  for (const key of ['4-7', '7-8']) {
    const path = state.corridors[key];
    if (path) {
      for (const [x, y] of path) state.tiles[y][x] = 'X';
    }
  }
  const r5 = regionRect(5);
  const r8 = regionRect(8);
  let x = r5.cx;
  let y = r5.cy;
  while (y !== r8.cy) {
    y += y < r8.cy ? 1 : -1;
    if (state.tiles[y][x] === '#') state.tiles[y][x] = '.';
  }
  // The blizzard moves from Region 6 to Region 7; the shrine stone cracks.
  state.blizzardRegion = 7;
  const r6 = regionRect(6);
  for (let yy = r6.y; yy < r6.y + r6.h; yy += 1) {
    for (let xx = r6.x; xx < r6.x + r6.w; xx += 1) {
      if (state.tiles[yy][xx] === '*') state.tiles[yy][xx] = '.';
    }
  }
  const r7 = regionRect(7);
  for (let i = 0; i < 12; i += 1) {
    const xx = r7.x + 1 + rng.int(r7.w - 2);
    const yy = r7.y + 1 + rng.int(r7.h - 2);
    if (state.tiles[yy][xx] === '.') state.tiles[yy][xx] = '*';
  }
  const r3 = regionRect(3);
  if (state.tiles[r3.y + 5][r3.x + 15] === '?') state.tiles[r3.y + 5][r3.x + 15] = 'x';
  // Fresh wolves move onto the return road.
  const spots = [[5, 'w'], [7, 'w'], [8, 'w']];
  for (const [region, glyph] of spots) {
    const r = regionRect(region);
    for (let tries = 0; tries < 40; tries += 1) {
      const xx = r.x + 1 + rng.int(r.w - 2);
      const yy = r.y + 1 + rng.int(r.h - 2);
      const t = state.tiles[yy][xx];
      if ((t === '.' || t === ',' || t === '*') && !state.foes.some((f) => f.x === xx && f.y === yy)) {
        state.foes.push({ x: xx, y: yy, glyph, ...FOES[glyph] });
        break;
      }
    }
  }
}

export function endRun(state, won, cause) {
  state.over = true;
  state.won = won;
  state.deathCause = won ? '' : cause;
}

/** Breadth-first path over tiles the player can step on (gates respected). */
export function findPath(state, fromX, fromY, toX, toY) {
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
      if (stepBlocked(state, nx, ny)) continue;
      // Never path through a foe: bumping one opens an encounter instead.
      if (state.foes.some((f) => f.x === nx && f.y === ny)) continue;
      prev.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}
