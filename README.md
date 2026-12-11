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

- **Arrows / WASD** — move one turn
- **Bump a foe** — an encounter opens: **1** fight, **2** sneak past,
  **3** offer a ration, **4** use a torch. Every option prints what it
  will do before you pick it; the choice decides how it ends. The modal
  also names the cheapest safe play, and each foe has its own ASCII
  portrait. Sneak odds differ by foe: timid goat/crow always let you
  past, wolf/bandit spot you half the time, the storm eagle spots you
  3 times in 4, and the cave snake always feels your step.
- **H** — eat a ration (+5 HP)
- **R** — restart the run / back to the title screen
- **Enter** — begin

Seven foes haunt the pass: mountain goat, shrine crow, grey wolf, pass
bandit, the Ridge Beast, cave snake (Dark Cave — fire drives it off)
and storm eagle (high ridges — it watches from above). Gear gates
danger as before, plus two finds: a **healing herb `+`** (+4 HP on the
spot) and a **shiny trinket `$`** — a crow will trade for it, since it
refuses food. Standing on the **old shrine `S`** blesses you once
(+3 HP). The map now names every region on the pass itself, marks the
region you stand in, shows an HP bar and a 1–9 pass tracker, and prints
a terrain legend under the log.

## Screenshots (real renders of the game's own code, seed 7317)

1. `1-cover.png` — title screen over the pass: seed, quest, gear to find.
2. `2-encounter.png` — an ordinary grey wolf encounter with four real
   tactical choices, a foe portrait, the cheapest safe play, and the
   quest / clue / gear panels beside it.
3. `3-return.png` — the return journey: relic recovered, rockfall
   blocking old trails, the pass changed, region labels on the map.
4. `4-end.png` — the run's end: death by blizzard, with its outcome.

## Source layout

- `game/src/config.js` — fixed numbers: map, regions, colours, vitals
- `game/src/random.js` — the seeded generator (mulberry32)
- `game/src/world.js` — the seeded pass: regions, quest, clue, gear,
  hazards, the changed pass, pathfinding, shrine blessing, herbs
- `game/src/encounter.js` — ordinary encounters and their four choices,
  per-foe sneak odds, the cheapest safe play, foe ASCII portraits
- `game/src/render.js` — the ASCII canvas renderer and HUD panels
- `game/src/input.js` — keyboard input
- `game/src/play.js` — the rules a turn runs through
- `game/src/shots.js` — the screenshot scenes (real play, autopilot)
- `game/src/main.js` — boot and the one loop
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the kit's library
- `vendor/makefun-game.ts` — make.fun's game library, unchanged

ASCII only, no borrowed art, no network requests. Built by joybow for Jaxx.
