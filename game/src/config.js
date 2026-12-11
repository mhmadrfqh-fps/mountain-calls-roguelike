// config.js — the fixed numbers of When the Mountain Calls: map size, region
// layout, colours, and the starting vitals. Nothing here knows about a seed;
// world.js turns a seed into a pass using these constants.
export const COLS = 62;
export const ROWS = 26;

// Nine regions in a 3 x 3 grid. Each region is 20 x 8 tiles; one tile of
// mountain sits between neighbours, and corridors are carved through it.
export const REGION_W = 20;
export const REGION_H = 8;
export const REGION_GAP_X = 1;
export const REGION_GAP_Y = 1;

// The snake the pass follows from the trailhead to the summit: a single
// chain, so every hazard on the way must be faced in order — the rope
// before the chasm, the lantern before the dark cave, the cloak before
// the blizzard. The return journey cuts its own new way home.
export const PASS_CHAIN = [1, 2, 3, 6, 5, 4, 7, 8, 9];

export const PLAYER_MAX_HP = 20;
export const PLAYER_BASE_DMG = 3;
export const PLAYER_SPEAR_DMG = 6;
export const START_RATIONS = 2;
export const RATION_HEAL = 5;

// Cold and dark: what the pass costs each turn without the gear that gates it.
export const BLIZZARD_DMG = 2;
export const DARK_DMG = 1;

// Canvas layout (1280 x 800 screenshots).
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const CELL_W = 14;
export const CELL_H = 21;
export const MAP_X = 16;
export const MAP_Y = 56;
export const HUD_X = 900;
export const HUD_W = 364;

export const COLORS = {
  bg: '#0d1320',
  panel: '#131c2e',
  panelEdge: '#2c3d5c',
  header: '#ffd75e',
  text: '#d7e0ee',
  dim: '#7d8aa5',
  floor: '#9aa7bd',
  wall: '#6b7fa8',
  tree: '#5da864',
  snow: '#cfe6ff',
  water: '#4fa8c9',
  chasm: '#05070c',
  rockfall: '#c96a4a',
  shrine: '#e8c96a',
  player: '#ffe14d',
  goat: '#d8c9a3',
  crow: '#8a93a8',
  wolf: '#c9c9d4',
  bandit: '#e07a5f',
  beast: '#ff5a5a',
  snake: '#b8e05a',
  eagle: '#e8b25a',
  herb: '#7fe0a8',
  trinket: '#ffd75e',
  gear: '#7fe0c3',
  relic: '#ffd75e',
  good: '#7fe0a8',
  bad: '#ff7a6e',
  clue: '#a8c8ff',
};
