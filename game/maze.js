const Maze = (() => {
  'use strict';

  const directions = [
    { dx: 0, dy: -1, bit: 1, opp: 4 },
    { dx: 1, dy: 0, bit: 2, opp: 8 },
    { dx: 0, dy: 1, bit: 4, opp: 1 },
    { dx: -1, dy: 0, bit: 8, opp: 2 }
  ];

  // Keep the layout sequence independent of audio, particles and frame timing.
  function randomFor(seed) {
    let state = 2166136261;
    for (const ch of seed) state = Math.imul(state ^ ch.codePointAt(0), 16777619);
    return () => {
      state = (state + 0x9e3779b9) >>> 0;
      let z = Math.imul(state ^ (state >>> 16), 0x85ebca6b);
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
      return ((z ^ (z >>> 16)) >>> 0) / 4294967296;
    };
  }

  function carve(size, random) {
    const area = size * size;
    const walls = Array.from({ length: size }, () => new Uint8Array(size).fill(15));
    const edges = [];
    for (let id = 0; id < area; id++) {
      if (id % size < size - 1) edges.push([id, id + 1, directions[1]]);
      if (id + size < area) edges.push([id, id + size, directions[2]]);
    }
    for (let i = edges.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [edges[i], edges[j]] = [edges[j], edges[i]];
    }

    // Randomized Kruskal. Save rejected edges for loops once the tree is complete.
    const parent = Int32Array.from({ length: area }, (_, i) => i);
    function root(i) {
      while (parent[i] !== i) {
        parent[i] = parent[parent[i]];
        i = parent[i];
      }
      return i;
    }
    function open([a, b, dir]) {
      walls[Math.floor(a / size)][a % size] &= ~dir.bit;
      walls[Math.floor(b / size)][b % size] &= ~dir.opp;
    }
    const spare = [];
    for (const edge of edges) {
      const a = root(edge[0]);
      const b = root(edge[1]);
      if (a === b) spare.push(edge);
      else {
        parent[b] = a;
        open(edge);
      }
    }
    const loops = Math.floor(area * 0.065);
    for (let i = 0; i < loops; i++) {
      const j = Math.floor(random() * spare.length);
      open(spare[j]);
      spare[j] = spare[spare.length - 1];
      spare.pop();
    }
    return walls;
  }

  function cell(size, id) {
    return { x: id % size, y: Math.floor(id / size) };
  }

  // A distance of -1 marks a cell outside the reachable part of the chart.
  function survey(walls, origin, chart) {
    const size = walls.length;
    const distance = new Int32Array(size * size).fill(-1);
    const previous = new Int32Array(size * size);
    const queue = [origin];
    distance[origin] = 0;
    for (let head = 0; head < queue.length; head++) {
      const id = queue[head];
      const { x, y } = cell(size, id);
      for (const { dx, dy, bit } of directions) {
        if (walls[y][x] & bit) continue;
        const next = id + dx + dy * size;
        if (distance[next] >= 0 || (chart && !chart[y + dy][x + dx])) continue;
        distance[next] = distance[id] + 1;
        previous[next] = id;
        queue.push(next);
      }
    }
    return { distance, previous, farthest: queue[queue.length - 1] };
  }

  function generate(size, count, seed) {
    const random = randomFor(seed);
    const walls = carve(size, random);
    const { distance, farthest } = survey(walls, 0);
    const exit = cell(size, farthest);
    const stardust = [];
    // Spread rewards by walking distance from both gates and earlier pickups.
    const nearest = survey(walls, farthest).distance;
    for (let i = 0; i < nearest.length; i++) nearest[i] = Math.min(nearest[i], distance[i]);
    while (stardust.length < count) {
      let best = 0;
      for (let i = 1; i < nearest.length; i++) {
        if (nearest[i] > nearest[best]) best = i;
      }
      if (!nearest[best]) throw new RangeError('Too many pickups for this maze');
      stardust.push({ ...cell(size, best), collected: false, phase: random() * 2 * Math.PI });
      const fromStar = survey(walls, best).distance;
      for (let i = 0; i < nearest.length; i++) nearest[i] = Math.min(nearest[i], fromStar[i]);
    }
    return { size, walls, start: { x: 0, y: 0 }, exit, stardust };
  }

  function route({ walls, size }, chart, sx, sy, tx, ty) {
    if (!chart[sy]?.[sx] || !chart[ty]?.[tx]) return null;
    const source = sy * size + sx;
    const target = ty * size + tx;
    const { distance, previous } = survey(walls, source, chart);
    if (distance[target] < 0) return null;
    const steps = [];
    for (let i = target; i !== source; i = previous[i]) steps.push(cell(size, i));
    return steps.reverse();
  }

  return { directions, generate, route };
})();
