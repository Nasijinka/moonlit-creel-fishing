# 🌙 Moonlit Creel

![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Nasijinka/moonlit-creel-fishing/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Nasijinka/moonlit-creel-fishing/reward.svg)

An entry for the make.fun competition [Make the best fishing game](https://make.fun/c/best-fishing-game-20261213-1200).

**One evening of fishing, from amber dusk to deep night.** Pick a spot on the
river, charge a cast into near, mid or far water, read the float through
teasing nibbles, strike when it goes under, then fight the fish on line
tension — hold to reel, give line when it surges, dives or leaps. Fill your
creel, sell at the tackle shop, upgrade your gear, and finish tonight's
quest before the lanterns go out at 23:30.

## How to play

- **Spots (keys 1–4 or click):** Reed Shallows, Sunken Log Deep, Stone
  Bridge, Moonlit Open Water. Each holds different fish.
- **Cast:** hold SPACE / mouse — the power bar sweeps through NEAR / MID /
  FAR zones — release to land the float. Far water is deeper and rarer.
- **Bite:** small dips are nibbles; striking early scares the fish. Strike
  the moment the float is dragged under (the **!** and the ring).
- **Fight:** hold to reel, release during surges and leaps. Keep tension in
  the green: red snaps the line, slack lets the hook slip. Fish telegraph
  their mood — calm, surging, diving, leaping — so read the fish.
- **Shop (B):** sell the creel and upgrade rod (cast reach), line (tension
  ceiling), bait (rarer species) and float (bite window). Gear changes the
  real odds, not just the numbers.
- **Evening:** 17:30 → 23:30. Dusk, nightfall and deep night each wake
  different species among the 12 in the river, from Reedlings to the
  legendary Star Sturgeon. A nightly quest pays a bonus at day end.
- **Log (L)** shows tonight's creel with each fish's weight and value;
  **H** is help, **M** mutes. Keyboard and mouse both play.

Everything is drawn in code on a canvas — sky, moon path, reeds, bridge,
twelve species with their own body plans and colours — and all sound
(water, plips, bite blip, reel clicks, catch chime) is synthesised with
WebAudio. No build step, no network requests, no external assets.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server.
Screenshot scenes: `?shot=cover|reel|log|shop&seed=7`.

## Package for make.fun

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` into the output directory and writes
`dossier.json` with the vendored make.fun library (Node 22, standard
library only, deterministic output).

## Layout

- `game/src/species.js` — the 12 fish: habitat, hour, depth, fight style, value
- `game/src/spots.js` — four spots and the evening clock
- `game/src/cast.js` — cast charging, float reading, nibbles and bites
- `game/src/reel.js` — the tension fight and fish moods
- `game/src/shop.js` — gear tiers, selling, day-end settlement
- `game/src/render-water.js` / `render-fish.js` / `hud.js` — all drawing
- `game/src/audio.js` — synthesised sound
- `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — make.fun packaging entry point

MIT licensed — see [LICENSE](LICENSE).
