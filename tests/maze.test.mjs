import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import test from 'node:test';

// Exercise the same classic scripts that the offline page loads, without a renderer.
const noop = () => {};
const element = () => ({
  classList: { add: noop, remove: noop, toggle: noop },
  addEventListener: noop, getContext: () => ({ setTransform: noop })
});
const context = createContext({
  document: { getElementById: element, createElement: element, querySelectorAll: () => [] },
  window: { location: { search: '?seed=reef' }, addEventListener: noop, innerWidth: 1280, innerHeight: 720 },
  requestAnimationFrame: noop, setTimeout: noop, clearTimeout: noop, performance, URLSearchParams
});
const read = name => readFileSync(new URL(`../game/${name}`, import.meta.url), 'utf8');
for (const [, src, inline] of read('index.html').matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)) {
  runInContext(src ? read(src) : inline, context);
}
const Maze = runInContext('Maze', context);
const game = context.window.__noctilume;

function checkMap(map, count) {
  const { walls, size, exit, stardust } = map;
  const id = ({ x, y }) => y * size + x;
  const distance = new Map([[0, 0]]);
  const queue = [map.start];
  let openings = 0;
  for (const pos of queue) {
    const { x, y } = pos;
    for (const { dx, dy, bit, opp } of Maze.directions) {
      const next = { x: x + dx, y: y + dy };
      const mask = walls[next.y]?.[next.x];
      const blocked = Boolean(walls[y][x] & bit);
      assert.equal(blocked, mask === undefined || Boolean(mask & opp));
      if (blocked) continue;
      openings++;
      if (distance.has(id(next))) continue;
      distance.set(id(next), distance.get(id(pos)) + 1);
      queue.push(next);
    }
  }
  assert.equal(distance.size, size * size);
  assert.equal(openings / 2, size * size - 1 + Math.floor(size * size * 0.065));
  assert.equal(distance.get(id(exit)), Math.max(...distance.values()));
  assert.equal(stardust.length, count);
  assert.equal(new Set([0, id(exit), ...stardust.map(id)]).size, count + 2);
  assert.ok(stardust.every(star => distance.has(id(star)) && !star.collected));

  const chart = Array.from({ length: size }, () => new Uint8Array(size).fill(1));
  const route = () => Maze.route(map, chart, 0, 0, exit.x, exit.y);
  assert.equal(route().length, distance.get(id(exit)));
  assert.equal(Maze.route(map, chart, 0, 0, 0, 0).length, 0);
  chart[0][1] = chart[1][0] = 0;
  assert.equal(route(), null);
}

for (const [key, size, count, layers] of [['shallow', 15, 4, 2], ['trench', 21, 5, 3], ['abyss', 27, 8, 3]]) {
  test(`${key}: connectivity, loops, exits, rewards and fog on 32 maps`, () => {
    for (let i = 0; i < 32; i++) checkMap(Maze.generate(size, count, `seed-${i}`), count);
  });

  test(`${key}: replay and finish every layer through movement updates`, () => {
    game.startNewRun(key);
    const first = game.layers;
    game.startNewRun(key);
    assert.deepEqual(game.layers, first);
    assert.equal(game.layers.length, layers);
    assert.notDeepEqual(game.layers[0].walls, game.layers[1].walls);
    for (let i = 0; i < layers; i++) {
      assert.equal(game.layerIndex, i);
      const map = game.currentMaze;
      assert.equal(map.stardust.length, count);
      const { x, y } = map.exit;
      assert.equal(Maze.route(map, game.explored, 0, 0, x, y), null);
      for (const row of game.explored) row.fill(1);
      game.autoPath = Maze.route(map, game.explored, 0, 0, x, y);
      const limit = 5 * game.autoPath.length + 1;
      for (let frame = 0; frame < limit && !game.won && game.layerIndex === i; frame++) {
        game.update(0.05, frame / 20);
      }
    }
    assert.ok(game.won);
    assert.ok(game.score >= 500 + (layers - 1) * 250);
  });
}
