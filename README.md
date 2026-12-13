# Noctilume

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![make.fun rank](https://make.fun/badge/best-maze-game-20261212-1200/lixiang040608/noctilume/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![make.fun reward](https://make.fun/badge/best-maze-game-20261212-1200/lixiang040608/noctilume/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Guide a lantern bird through an underwater maze. The turquoise arrow points toward the beacon, while the radar shows its position and the passages you have mapped. Find a way around the walls to reach each beacon. Gold stardust is optional.

## Play offline

Open `game/index.html` in a browser with `game/maze.js` beside it. Both files run locally. The game starts in Trench.

- Move with WASD, the arrow keys or a swipe. Hold a movement key to keep swimming.
- Click or tap a mapped tile to follow the shortest known route. Steer manually to cancel it.
- Press 1, 2 or 3 to start Shallow, Trench or Abyss. Press R to restart and M to toggle audio.
- Append `?seed=reef` to the page URL to replay the same layouts at a given difficulty. Without a seed, each restart generates a fresh dive.

| Difficulty | Maze | Layers | Stars per layer | Par time |
| --- | --- | --- | --- | --- |
| Shallow | 15 × 15 | 2 | 4 | 95 s |
| Trench | 21 × 21 | 3 | 5 | 185 s |
| Abyss | 27 × 27 | 3 | 8 | 270 s |

Each star earns 100 points. Descending earns 250 points and reaching the final beacon earns 500, plus 8 points per second under par. Collect at least 80% of the stars and finish within par for an S rank.

## Verify

Run `node --test tests/maze.test.mjs` from the repository root. The tests load the same scripts as the offline page. They check 96 generated maps for connected passages, reciprocal walls, loop counts, farthest exits, distinct rewards and fog-aware routing. Movement tests replay each difficulty through the last beacon.

To build the make.fun submission with Node.js 24, set `MAKEFUN_OUTPUT_DIR` to an empty output directory and run `node main.ts`. The entry point copies `game/` and `screenshots/` and generates `dossier.json`.

## Offline files

Sizes and SHA-256 hashes use the committed UTF-8 files with LF line endings.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `game/index.html` | 26,594 | `ae407e8b9e5c23375e03e54724107e9faf0735ee4c44fba11c0890fc9204cc40` |
| `game/maze.js` | 4,545 | `f85a490801a6600e178095d638632f721a0a0a837507c21f41179f6a9e14c293` |
