[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/mhmadrfqh-fps/mountain-calls-roguelike/rank.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/mhmadrfqh-fps/mountain-calls-roguelike/reward.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls — The ASCII Roguelike

An original desktop browser roguelike drawn in ASCII. One adventurer, `@`,
crosses a seeded mountain pass of **nine connected regions**, one keyboard
turn at a time. Built for the make.fun bounty
[When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890). Each seed sets exactly one quest — recover a relic, break a
curse, or drive out a beast — and a true clue at the shrine in Region 3
names where it waits. Gear found in the pass gates danger: rope for the
chasm, a lantern for the dark cave, a warm cloak for the blizzard. Finish
the quest and the pass **changes behind you** — rockfall blocks old trails,
a new cut opens, the blizzard moves — and you must walk home through it.
Death ends the run, and the run reports its outcome.

## How to play

Serve `game/` and open it in desktop Chrome (no network needed):

```
node serve.ts
# open http://localhost:8080  (or ?seed=7317 for the screenshotted seed)
```

- **Arrows / WASD / hjkl** — move one turn
- **Bump a foe** — an encounter opens: **1** fight, **2** sneak past,
  **3** offer a ration, **4** use a torch. Every option prints what it
  will do before you pick it; the choice decides how it ends.
- **H** — eat a ration (+5 HP)
- **R** — restart the run / back to the title screen
- **Enter** — begin

## Screenshots (real renders of the game's own code, seed 7317)

1. `1-cover.png` — title screen over the pass: seed, quest, gear to find.
2. `2-encounter.png` — an ordinary grey wolf encounter with four real
   tactical choices, quest / clue / gear panels beside it.
3. `3-return.png` — the return journey: relic recovered, rockfall
   blocking old trails, the pass changed.
4. `4-end.png` — the run's end: death by blizzard, with its outcome.

## Source layout

- `game/src/config.js` — fixed numbers: map, regions, colours, vitals
- `game/src/random.js` — the seeded generator (mulberry32)
- `game/src/world.js` — the seeded pass: regions, quest, clue, gear,
  hazards, the changed pass, pathfinding
- `game/src/encounter.js` — ordinary encounters and their four choices
- `game/src/render.js` — the ASCII canvas renderer and HUD panels
- `game/src/input.js` — keyboard input
- `game/src/play.js` — the rules a turn runs through
- `game/src/shots.js` — the screenshot scenes (real play, autopilot)
- `game/src/main.js` — boot and the one loop
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the kit's library
- `vendor/makefun-game.ts` — make.fun's game library, unchanged

ASCII only, no borrowed art, no network requests. Built by joybow for Jaxx.
