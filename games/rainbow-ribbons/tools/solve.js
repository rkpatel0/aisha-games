#!/usr/bin/env node
/* ------------------------------------------------------------------
   Rainbow Ribbons 🎀 — level checker.

     node tools/solve.js            solve every level in levels.js with
                                    elbow room to spare and write hints.js
     node tools/solve.js --check    only re-check the saved hints.js
     node tools/solve.js --gen N S  print N random level ideas (seed S)

   A level only ships if this finds a real set of ribbons for it, using
   the very same rules.js the game plays by. The ribbons it finds are
   saved as the level's hints.
------------------------------------------------------------------ */
'use strict';
const fs = require('fs');
const path = require('path');
const R = require('../rules.js');

const HERE = path.join(__dirname, '..');
const GRID = 1.5;          // search grid, in board units
const ROOM = 1.2;          // extra elbow room the saved ribbons must keep

/* ---------------- seeded random ---------------- */

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- the grid ---------------- */

const N = Math.ceil(100 / GRID) + 1;
const cellPoint = (ix, iy) => ({ x: ix * GRID, y: iy * GRID });
const cellOf = (p) => ({ ix: Math.round(p.x / GRID), iy: Math.round(p.y / GRID) });
const idx = (ix, iy) => iy * N + ix;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

class Heap {
  constructor() { this.a = []; }
  push(item) {
    const a = this.a; a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]]; i = p;
    }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let s = i;
        if (l < a.length && a[l][0] < a[s][0]) s = l;
        if (r < a.length && a[r][0] < a[s][0]) s = r;
        if (s === i) break;
        [a[s], a[i]] = [a[i], a[s]]; i = s;
      }
    }
    return top;
  }
  get size() { return this.a.length; }
}

/** Which grid cells may the middle of ribbon `i` use, given the ribbons laid so far? */
function freeCells(lv, i, ribbons, room) {
  const free = new Uint8Array(N * N);
  for (let iy = 0; iy < N; iy++) {
    for (let ix = 0; ix < N; ix++) {
      const p = cellPoint(ix, iy);
      if (R.pointBlocked(p, lv, i, room)) continue;
      let ok = true;
      for (let j = 0; j < ribbons.length && ok; j++) {
        if (j === i || !ribbons[j]) continue;
        if (R.nearestOnPath(p, ribbons[j]).d < R.SEP + room) ok = false;
      }
      if (ok) free[idx(ix, iy)] = 1;
    }
  }
  return free;
}

/** Cheapest way across the free cells from button a to button b. */
function route(lv, i, free, noise, rand) {
  const pair = lv.pairs[i];
  const s = cellOf(pair.a), g = cellOf(pair.b);
  const start = idx(s.ix, s.iy), goal = idx(g.ix, g.iy);
  if (!free[start] || !free[goal]) return null;

  const weight = noise ? Float32Array.from({ length: N * N }, () => 1 + noise * rand()) : null;
  const cost = new Float64Array(N * N).fill(Infinity);
  const from = new Int32Array(N * N).fill(-1);
  const heap = new Heap();
  cost[start] = 0; heap.push([0, start]);

  while (heap.size) {
    const [c, at] = heap.pop();
    if (c > cost[at]) continue;
    if (at === goal) break;
    const ix = at % N, iy = (at - ix) / N;
    for (const [dx, dy] of STEPS) {
      const nx = ix + dx, ny = iy + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const next = idx(nx, ny);
      if (!free[next]) continue;
      // no squeezing diagonally between two blocked cells
      if (dx && dy && (!free[idx(ix + dx, iy)] || !free[idx(ix, iy + dy)])) continue;
      const step = (dx && dy ? Math.SQRT2 : 1) * GRID * (weight ? weight[next] : 1);
      if (c + step < cost[next]) { cost[next] = c + step; from[next] = at; heap.push([c + step, next]); }
    }
  }
  if (cost[goal] === Infinity) return null;

  const pts = [];
  for (let at = goal; at !== -1; at = from[at]) pts.push(cellPoint(at % N, Math.floor(at / N)));
  pts.reverse();
  return [{ x: pair.a.x, y: pair.a.y }, ...pts, { x: pair.b.x, y: pair.b.y }];
}

function connected(lv, j, free) {
  const s = cellOf(lv.pairs[j].a), g = cellOf(lv.pairs[j].b);
  const start = idx(s.ix, s.iy), goal = idx(g.ix, g.iy);
  if (!free[start] || !free[goal]) return false;
  const seen = new Uint8Array(N * N);
  const queue = [start]; seen[start] = 1;
  while (queue.length) {
    const at = queue.pop();
    if (at === goal) return true;
    const ix = at % N, iy = (at - ix) / N;
    for (const [dx, dy] of STEPS.slice(0, 4)) {
      const nx = ix + dx, ny = iy + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const next = idx(nx, ny);
      if (free[next] && !seen[next]) { seen[next] = 1; queue.push(next); }
    }
  }
  return false;
}

/** Is the straight piece a→b fine for ribbon i? */
function clearLine(lv, i, a, b, ribbons, room) {
  const fine = R.subdivide([a, b], 0.5);
  for (let k = 1; k < fine.length; k++) {
    if (R.stepBlocked(fine[k - 1], fine[k], lv, i, ribbons, room)) return false;
  }
  return true;
}

/** Pull the zig-zag grid path tight, like a string. */
function tighten(lv, i, pts, ribbons, room) {
  const out = [pts[0]];
  let at = 0;
  while (at < pts.length - 1) {
    let far = at + 1;
    for (let k = pts.length - 1; k > at + 1; k--) {
      if (clearLine(lv, i, pts[at], pts[k], ribbons, room)) { far = k; break; }
    }
    out.push(pts[far]);
    at = far;
  }
  return out;
}

/** Round the corners so the hint reads as a ribbon, not a ruler line. */
function roundCorners(all, radius = 5) {
  // the same spot twice in a row has no corner to round (and would divide by zero)
  const pts = all.filter((p, i) => i === 0 || R.dist(p, all[i - 1]) > 1e-6);
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    const la = R.dist(p, a), lb = R.dist(p, b);
    const ra = Math.min(radius, la / 2), rb = Math.min(radius, lb / 2);
    const A = { x: p.x + ((a.x - p.x) * ra) / la, y: p.y + ((a.y - p.y) * ra) / la };
    const B = { x: p.x + ((b.x - p.x) * rb) / lb, y: p.y + ((b.y - p.y) * rb) / lb };
    for (let k = 0; k <= 4; k++) {
      const t = k / 4, u = 1 - t;
      out.push({ x: u * u * A.x + 2 * u * t * p.x + t * t * B.x, y: u * u * A.y + 2 * u * t * p.y + t * t * B.y });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function shuffled(items, rand) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Try to lay every ribbon. Returns { paths, order } or null. */
function solve(lv, { room = ROOM, tries = 60, seed = 1 } = {}) {
  const rand = rng(seed);
  const n = lv.pairs.length;
  const NOISE = [0, 0, 0.4, 0.8, 1.5, 2.5, 4];

  for (let attempt = 0; attempt < tries; attempt++) {
    const order = attempt === 0 ? [...Array(n).keys()] : shuffled([...Array(n).keys()], rand);
    const ribbons = new Array(n).fill(null);
    let ok = true;

    for (let step = 0; step < n && ok; step++) {
      const i = order[step];
      const rest = order.slice(step + 1);
      const free = freeCells(lv, i, ribbons, room);
      let laid = null;

      for (let t = 0; t < NOISE.length && !laid; t++) {
        const raw = route(lv, i, free, NOISE[t], rand);
        if (!raw) break;
        for (const cand of [tighten(lv, i, raw, ribbons, room), raw]) {
          const trial = ribbons.slice(); trial[i] = cand;
          if (rest.every((j) => connected(lv, j, freeCells(lv, j, trial, room)))) { laid = cand; break; }
        }
      }
      if (laid) ribbons[i] = laid; else ok = false;
    }

    if (!ok) continue;
    if (R.checkSolution(lv, ribbons, room * 0.6).length) continue;

    // nicer corners where they still keep their distance
    const pretty = ribbons.map((pts) => roundCorners(pts));
    const paths = R.checkSolution(lv, pretty, room * 0.6).length ? ribbons : pretty;
    return { paths, order };
  }
  return null;
}

/** How many pairs cannot simply be joined with a straight ribbon? */
function straightTrouble(lv) {
  const straight = lv.pairs.map((p) => [{ x: p.a.x, y: p.a.y }, { x: p.b.x, y: p.b.y }]);
  return new Set(R.checkSolution(lv, straight, 0).map((p) => p.pair)).size;
}

const round1 = (v) => Math.round(v * 10) / 10;

/* ---------------- random level ideas ---------------- */

const COLOURS = ['pink', 'blue', 'green', 'yellow', 'purple', 'orange', 'red'];

function randomLevel(rand, pairs, rimShare, rocks) {
  for (let guard = 0; guard < 400; guard++) {
    const spots = [];
    const rockList = [];
    let fail = false;

    for (let k = 0; k < rocks && !fail; k++) {
      let placed = false;
      for (let t = 0; t < 60 && !placed; t++) {
        const r = 6 + Math.floor(rand() * 4);
        const ang = rand() * Math.PI * 2, rad = rand() * 24;
        const rock = [Math.round(50 + rad * Math.cos(ang)), Math.round(50 + rad * Math.sin(ang)), r];
        if (rockList.every((o) => Math.hypot(o[0] - rock[0], o[1] - rock[1]) > o[2] + r + 11)) { rockList.push(rock); placed = true; }
      }
      if (!placed) fail = true;
    }

    for (let k = 0; k < pairs * 2 && !fail; k++) {
      let placed = false;
      for (let t = 0; t < 80 && !placed; t++) {
        let s;
        if (rand() < rimShare) s = Math.round(rand() * 72) * 5;
        else {
          const ang = rand() * Math.PI * 2, rad = Math.sqrt(rand()) * 29;
          s = [Math.round(50 + rad * Math.cos(ang)), Math.round(50 + rad * Math.sin(ang))];
        }
        const p = typeof s === 'number' ? R.rim(s) : { x: s[0], y: s[1] };
        const gap = (q) => (typeof s === 'number' && q.rim ? 13 : 17.5);
        if (spots.some((q) => R.dist(p, q.p) < gap(q.p))) continue;
        if (rockList.some((o) => Math.hypot(o[0] - p.x, o[1] - p.y) < o[2] + R.DOT_R + (typeof s === 'number' ? 2 : 9))) continue;
        spots.push({ s, p }); placed = true;
      }
      if (!placed) fail = true;
    }
    if (fail) continue;

    const mixed = shuffled(spots, rand);
    const level = { pairs: [], rocks: rockList };
    for (let k = 0; k < pairs; k++) level.pairs.push([COLOURS[k], mixed[2 * k].s, mixed[2 * k + 1].s]);
    return level;
  }
  return null;
}

/* ---------------- main ---------------- */

function compact(level) {
  const s = (v) => (typeof v === 'number' ? String(v) : `[${v[0]}, ${v[1]}]`);
  const pairs = level.pairs.map(([c, a, b]) => `['${c}', ${s(a)}, ${s(b)}]`).join(', ');
  const rocks = level.rocks && level.rocks.length ? `, rocks: [${level.rocks.map((r) => `[${r.join(', ')}]`).join(', ')}]` : '';
  return `{ pairs: [${pairs}]${rocks} }`;
}

function report(level, solved) {
  const lv = R.expand(level);
  const straight = lv.pairs.reduce((sum, p) => sum + R.dist(p.a, p.b), 0);
  const drawn = solved.paths.reduce((sum, pts) => sum + R.pathLength(pts), 0);
  return { pairs: lv.pairs.length, trouble: straightTrouble(lv), wind: drawn / straight };
}

function main(args) {
if (args[0] === '--gen') {
  const count = Number(args[1] || 20), seed = Number(args[2] || 1);
  const pairs = Number(args[3] || 4), rimShare = Number(args[4] || 0.5), rocks = Number(args[5] || 0);
  const rand = rng(seed);
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const level = randomLevel(rand, pairs, rimShare, rocks);
    if (!level) continue;
    const solved = solve(R.expand(level), { tries: 25, seed: guard });
    if (!solved) continue;
    const info = report(level, solved);
    if (info.trouble < 2) continue;
    out.push({ level, info });
  }
  out.sort((a, b) => a.info.wind - b.info.wind);
  for (const { level, info } of out) {
    console.log(`  ${compact(level)}, // trouble ${info.trouble}/${info.pairs}, wind ${info.wind.toFixed(2)}`);
  }
} else if (args[0] === '--check') {
  const LEVELS = require('../levels.js');
  const HINTS = require('../hints.js');
  let bad = 0;
  LEVELS.forEach((level, n) => {
    const lv = R.expand(level);
    const paths = HINTS[n].paths.map((pts) => pts.map(([x, y]) => ({ x, y })));
    const problems = R.checkSolution(lv, paths, 0);
    if (problems.length) { bad++; console.log(`level ${n + 1}: NOT a solution`, JSON.stringify(problems)); }
  });
  console.log(bad ? `${bad} level(s) failed` : `all ${LEVELS.length} saved solutions obey the rules`);
  process.exit(bad ? 1 : 0);
} else {
  const LEVELS = require('../levels.js');
  const hints = [];
  let bad = 0;
  LEVELS.forEach((level, n) => {
    const lv = R.expand(level);
    const names = level.pairs.map((pair) => pair[0]);
    if (names.some((c) => !COLOURS.includes(c)) || new Set(names).size !== names.length) {
      bad++; console.log(`level ${n + 1}: a colour is unknown or used twice (${names.join(', ')})`); hints.push(null); return;
    }
    // the search is part luck: a hard board gets a few more goes before it counts as stuck
    let solved = null;
    for (let go = 0; go < 6 && !solved; go++) solved = solve(lv, { tries: 80, seed: 100 + n + go * 1000 });
    if (!solved) { bad++; console.log(`level ${String(n + 1).padStart(2)}: NO SOLUTION FOUND`); hints.push(null); return; }
    const paths = solved.paths.map((pts, i) => {
      const out = pts.map((p) => [round1(p.x), round1(p.y)]);
      // keep the exact button centres at both ends
      out[0] = [lv.pairs[i].a.x, lv.pairs[i].a.y];
      out[out.length - 1] = [lv.pairs[i].b.x, lv.pairs[i].b.y];
      return out;
    });
    const again = R.checkSolution(lv, paths.map((pts) => pts.map(([x, y]) => ({ x, y }))), 0);
    if (again.length) { bad++; console.log(`level ${n + 1}: rounding broke it`, JSON.stringify(again)); }
    const info = report(level, solved);
    console.log(`level ${String(n + 1).padStart(2)}: ${info.pairs} pairs, ${level.rocks ? level.rocks.length : 0} rocks, ` +
      `${info.trouble} can't go straight, winds ${info.wind.toFixed(2)}×`);
    hints.push({ order: solved.order, paths });
  });
  if (bad) { console.log(`\n${bad} level(s) need fixing — hints.js not written`); process.exit(1); }

  const body = hints.map((h) => '  { order: ' + JSON.stringify(h.order) + ', paths: [\n' +
    h.paths.map((p) => '    ' + JSON.stringify(p)).join(',\n') + '\n  ] }').join(',\n');
  fs.writeFileSync(path.join(HERE, 'hints.js'),
    `/* Rainbow Ribbons 🎀 — one real solution per level, found by tools/solve.js.\n` +
    `   GENERATED: change levels.js, then run  node tools/solve.js  again.\n` +
    `   The game draws these as the dotted hints; the tests play them. */\n` +
    `(function (root) {\n  const HINTS = [\n${body}\n  ];\n` +
    `  if (typeof module !== 'undefined' && module.exports) module.exports = HINTS;\n` +
    `  else root.RibbonHints = HINTS;\n})(typeof window !== 'undefined' ? window : globalThis);\n`);
  console.log(`\nwrote hints.js for ${hints.length} levels`);
}
}

module.exports = { solve, straightTrouble, randomLevel, compact, report, rng };
if (require.main === module) main(process.argv.slice(2));
