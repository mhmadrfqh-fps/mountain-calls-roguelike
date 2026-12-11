// render.js — paints the whole game on one canvas in ASCII: the map on the
// left, the panels on the right, the log and credits at the bottom. The
// title, encounter and run-end screens are overlays on the same map, so
// every screenshot is one honest frame of the running game.
import { COLS, ROWS, CELL_W, CELL_H, MAP_X, MAP_Y, HUD_X, HUD_W, COLORS } from './config.js';
import { regionAt } from './world.js';
import { describeFoe, encounterOptions } from './encounter.js';

const MAP_FONT = 'bold 15px "DejaVu Sans Mono", Menlo, Consolas, monospace';
const UI_FONT = '15px "DejaVu Sans Mono", Menlo, Consolas, monospace';
const UI_FONT_BOLD = 'bold 15px "DejaVu Sans Mono", Menlo, Consolas, monospace';
const BIG_FONT = 'bold 44px "DejaVu Sans Mono", Menlo, Consolas, monospace';
const TITLE_FONT = 'bold 20px "DejaVu Sans Mono", Menlo, Consolas, monospace';

function tileColor(state, x, y) {
  const t = state.tiles[y][x];
  if (state.blizzardRegion === regionAt(x, y) && (t === '*' || t === '.')) return COLORS.snow;
  switch (t) {
    case '#': return COLORS.wall;
    case 'T': return COLORS.tree;
    case '*': return COLORS.snow;
    case '~': return COLORS.water;
    case ' ': return COLORS.chasm;
    case 'X': return COLORS.rockfall;
    case ',': return state.gear.lantern ? COLORS.floor : '#4a5568';
    case 'S': case 'A': return COLORS.shrine;
    case '?': return COLORS.clue;
    case 'Y': return COLORS.relic;
    case 'x': return COLORS.dim;
    default: return COLORS.floor;
  }
}

function wrap(text, width) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > width && line) {
      lines.push(line);
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function text(str, x, y, color, font = UI_FONT) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function panel(x, y, w, h, title) {
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    text(title, x + 12, y + 20, COLORS.header, UI_FONT_BOLD);
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 28);
    ctx.lineTo(x + w - 12, y + 28);
    ctx.stroke();
  }

  function drawMap(state) {
    ctx.font = MAP_FONT;
    ctx.textBaseline = 'middle';
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const px = MAP_X + x * CELL_W;
        const py = MAP_Y + y * CELL_H;
        const dark = state.tiles[y][x] === ',' && !state.gear.lantern;
        ctx.fillStyle = dark ? '#0a0f1c' : '#101827';
        ctx.fillRect(px, py, CELL_W, CELL_H);
        const ch = state.tiles[y][x];
        if (ch !== '.' && ch !== ',' && ch !== '#') {
          ctx.fillStyle = tileColor(state, x, y);
          ctx.fillText(ch, px + CELL_W / 2, py + CELL_H / 2 + 1);
        } else if (ch === '#') {
          ctx.fillStyle = COLORS.wall;
          ctx.fillText('#', px + CELL_W / 2, py + CELL_H / 2 + 1);
        } else {
          ctx.fillStyle = '#39445c';
          ctx.fillText('.', px + CELL_W / 2, py + CELL_H / 2 + 1);
        }
      }
    }
    // Items, foes, player — drawn over the floor.
    for (const item of state.items) {
      ctx.fillStyle = item.kind === 'ration' ? COLORS.good : COLORS.gear;
      ctx.fillText(item.glyph, MAP_X + item.x * CELL_W + CELL_W / 2, MAP_Y + item.y * CELL_H + CELL_H / 2 + 1);
    }
    for (const foe of state.foes) {
      ctx.fillStyle = { g: COLORS.goat, c: COLORS.crow, w: COLORS.wolf, b: COLORS.bandit, B: COLORS.beast }[foe.glyph];
      ctx.fillText(foe.glyph, MAP_X + foe.x * CELL_W + CELL_W / 2, MAP_Y + foe.y * CELL_H + CELL_H / 2 + 1);
    }
    const p = state.player;
    ctx.fillStyle = COLORS.player;
    ctx.fillText('@', MAP_X + p.x * CELL_W + CELL_W / 2, MAP_Y + p.y * CELL_H + CELL_H / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  function drawHud(state) {
    let y = MAP_Y;
    // Quest panel.
    panel(HUD_X, y, HUD_W, 108, 'QUEST');
    const questLines = wrap(state.questDone ? `${state.quest.done} Now RETURN to Region 1, the Trailhead.` : `Seed quest: ${state.quest.name} — ${state.quest.target} waits in REGION 9, the Summit.`, 36);
    questLines.slice(0, 3).forEach((line, i) => text(line, HUD_X + 12, y + 48 + i * 20, state.questDone ? COLORS.good : COLORS.text));
    y += 120;
    // Clue panel.
    panel(HUD_X, y, HUD_W, 108, 'TRUE CLUE');
    const clueLines = wrap(state.clue, 36);
    clueLines.slice(0, 3).forEach((line, i) => text(line, HUD_X + 12, y + 48 + i * 20, COLORS.clue));
    y += 120;
    // Gear panel.
    panel(HUD_X, y, HUD_W, 128, 'GEAR  (gear gates danger)');
    const names = Object.keys(state.gear);
    const gearLines = names.length === 0
      ? ['— none yet —', 'Rope, lantern and cloak', 'are found in the pass.']
      : names.map((k) => `+ ${k} — found`);
    gearLines.slice(0, 4).forEach((line, i) => text(line, HUD_X + 12, y + 48 + i * 20, COLORS.gear));
    y += 140;
    // Region + vitals panel.
    panel(HUD_X, y, HUD_W, 108, `REGION ${state.region} / 9 — ${state.regionLabel.toUpperCase()}`);
    text(`HP ${state.player.hp}/20   Rations ${state.player.rations}   Turns ${state.turns}`, HUD_X + 12, y + 48, state.player.hp <= 6 ? COLORS.bad : COLORS.text);
    text(`Foes ${state.foesBeaten}/${state.foesFaced} beaten   Regions ${state.visited.size}/9`, HUD_X + 12, y + 72, COLORS.dim);
    if (state.returning) text('!! THE PASS HAS CHANGED !!', HUD_X + 12, y + 96, COLORS.bad, UI_FONT_BOLD);
    else text('Reach Region 9, then walk home.', HUD_X + 12, y + 96, COLORS.dim);
  }

  function drawLog(state) {
    const y0 = MAP_Y + ROWS * CELL_H + 14;
    text('— LOG —', MAP_X, y0, COLORS.dim, UI_FONT_BOLD);
    const lines = state.log.slice(-3);
    lines.forEach((line, i) => {
      for (const part of wrap(line, 92).slice(0, 1)) text(part, MAP_X, y0 + 22 + i * 20, COLORS.text);
    });
    text('Move: arrows / WASD   ·   Bump a foe for an encounter   ·   H: eat a ration (+5 HP)   ·   R: restart run', MAP_X, y0 + 88, COLORS.dim);
    text('WHEN THE MOUNTAIN CALLS — an original ASCII roguelike · ASCII only, no borrowed art · built by joybow for Jaxx', MAP_X, y0 + 112, COLORS.header);
  }

  function overlayBox(x, y, w, h) {
    ctx.fillStyle = 'rgba(5, 8, 15, 0.82)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = COLORS.header;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.lineWidth = 1;
  }

  function drawEncounter(state, foe) {
    const w = 720;
    const h = 330;
    const x = (canvas.width - w) / 2;
    const y = 190;
    overlayBox(x, y, w, h);
    text('— ENCOUNTER —', x + 24, y + 40, COLORS.header, TITLE_FONT);
    text(describeFoe(foe), x + 24, y + 72, COLORS.text, UI_FONT_BOLD);
    text('An ORDINARY foe of the pass — not a boss. Your choice decides how this ends:', x + 24, y + 98, COLORS.dim);
    const options = encounterOptions(state, foe);
    options.forEach((opt, i) => {
      const oy = y + 132 + i * 44;
      text(`${opt.key}  ${opt.label}`, x + 24, oy, COLORS.player, UI_FONT_BOLD);
      text(opt.detail, x + 200, oy, COLORS.text);
    });
    text('Press 1 – 4.', x + 24, y + h - 18, COLORS.header, UI_FONT_BOLD);
  }

  function drawTitle(state) {
    overlayBox(190, 120, 900, 480);
    ctx.textAlign = 'center';
    ctx.font = BIG_FONT;
    ctx.fillStyle = COLORS.header;
    ctx.fillText('WHEN THE MOUNTAIN CALLS', 640, 200);
    ctx.font = TITLE_FONT;
    ctx.fillStyle = COLORS.text;
    ctx.fillText('An original ASCII roguelike — nine regions, one quest,', 640, 252);
    ctx.fillText('gear that gates danger, and a pass that changes behind you.', 640, 284);
    ctx.textAlign = 'left';
    text(`SEED ${state.seed}   ·   QUEST: ${state.quest.name} — ${state.quest.target} in REGION 9`, 260, 340, COLORS.clue, UI_FONT_BOLD);
    text('You are @, the adventurer. Cross all nine regions of the pass,', 260, 380, COLORS.text);
    text('read the TRUE CLUE at the shrine in Region 3, and mind your gear:', 260, 404, COLORS.text);
    text('rope for the chasm, lantern for the dark cave, cloak for the blizzard.', 260, 428, COLORS.text);
    text('After the quest the pass CHANGES — rockfall, a new cut, a moved blizzard.', 260, 452, COLORS.text);
    text('Death ends the run, and the run reports its outcome.', 260, 476, COLORS.text);
    text('ENTER — begin the climb      Arrows / WASD — move      H — eat ration', 260, 530, COLORS.header, UI_FONT_BOLD);
    text('Original ASCII roguelike · ASCII only, no borrowed art · built by joybow for Jaxx', 260, 566, COLORS.dim);
  }

  function drawEnd(state) {
    overlayBox(240, 130, 800, 470);
    const title = state.won ? 'RUN OVER — YOU MADE IT HOME' : 'RUN OVER — YOU DIED';
    ctx.textAlign = 'center';
    ctx.font = BIG_FONT;
    ctx.fillStyle = state.won ? COLORS.good : COLORS.bad;
    ctx.fillText(title, 640, 200);
    ctx.font = 'bold 17px "DejaVu Sans Mono", Menlo, Consolas, monospace';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(state.won
      ? 'OUTCOME: QUEST COMPLETE — the relic is home, the pass is crossed.'
      : `OUTCOME: DEATH — ${state.deathCause} (Region ${state.region}, ${state.regionLabel}).`, 640, 252);
    ctx.textAlign = 'left';
    const rows = [
      `Quest: ${state.quest.name} — ${state.questDone ? 'DONE' : 'not finished'}`,
      `Turns: ${state.turns}   ·   Regions seen: ${state.visited.size} / 9   ·   Foes faced: ${state.foesFaced}, beaten: ${state.foesBeaten}`,
      `Gear found: ${Object.keys(state.gear).join(', ') || 'none'}`,
      state.returning ? 'The pass changed on the way back — rockfall, a new cut, a moved blizzard.' : 'The pass never got the chance to change behind you.',
      `Seed ${state.seed} — press R for a new run on this seed, ENTER for the title screen.`,
    ];
    rows.forEach((row, i) => text(row, 290, 310 + i * 34, COLORS.text));
    text('WHEN THE MOUNTAIN CALLS — an original ASCII roguelike · built by joybow for Jaxx', 290, 540, COLORS.dim);
  }

  return {
    draw(state, screen, encounterFoe) {
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = 'left';
      text('WHEN THE MOUNTAIN CALLS', MAP_X, 32, COLORS.header, TITLE_FONT);
      text(`SEED ${state.seed}   ·   ${state.quest.name}   ·   ${state.returning ? 'RETURNING — THE PASS HAS CHANGED' : 'OUTWARD'}`, 560, 32, COLORS.text, UI_FONT_BOLD);
      drawMap(state);
      drawHud(state);
      drawLog(state);
      if (screen === 'title') drawTitle(state);
      else if (screen === 'over') drawEnd(state);
      else if (encounterFoe) drawEncounter(state, encounterFoe);
    },
  };
}
