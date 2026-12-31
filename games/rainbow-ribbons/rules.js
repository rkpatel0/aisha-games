/* ------------------------------------------------------------------
   Rainbow Ribbons 🎀 — the board and the "may a ribbon go here?" rules.

   No DOM in this file: the game loads it with a <script> tag and the
   node tools in tools/ require() it, so both agree on what is allowed.

   The board is a round table, 100 × 100 units, centre (50, 50). Buttons
   sit either inside it or right on the rim. A rim button blocks the way
   round behind it — that is what makes the puzzles puzzles.
------------------------------------------------------------------ */
(function (root) {
  'use strict';

  const BOARD = { cx: 50, cy: 50, r: 44 };
  const DOT_R = 5.5;                 // a button
  const RIBBON_W = 3.6;              // a ribbon, edge to edge
  const SEP = 4.0;                   // closest two ribbons' middles may come
  const DOT_CLEAR = DOT_R + RIBBON_W / 2 + 0.3;   // ribbon middle ↔ someone else's button
  const EDGE_R = BOARD.r - RIBBON_W / 2 - 1.2;    // ribbon middle ↔ centre of the table
  const HOME_R = DOT_R + 0.6;        // a ribbon may be anywhere this near its own buttons
  const ROCK_PAD = RIBBON_W / 2 + 0.3;

  /* ---------------- little geometry ---------------- */

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function distPointSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    let t = len2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  function segsCross(a, b, c, d) {
    const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }

  function distSegSeg(a, b, c, d) {
    if (segsCross(a, b, c, d)) return 0;
    return Math.min(distPointSeg(a, c, d), distPointSeg(b, c, d), distPointSeg(c, a, b), distPointSeg(d, a, b));
  }

  /** Nearest distance from a point to a polyline, and where along it. */
  function nearestOnPath(p, pts) {
    let best = { d: Infinity, index: -1 };
    if (pts.length === 1) return { d: dist(p, pts[0]), index: 0 };
    for (let i = 1; i < pts.length; i++) {
      const d = distPointSeg(p, pts[i - 1], pts[i]);
      if (d < best.d) best = { d, index: i };
    }
    return best;
  }

  function pathLength(pts) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
    return total;
  }

  /* ---------------- levels ---------------- */

  /** A place on the rim, in degrees clockwise from the top. */
  function rim(deg) {
    const t = (deg * Math.PI) / 180;
    return { x: BOARD.cx + BOARD.r * Math.sin(t), y: BOARD.cy - BOARD.r * Math.cos(t), rim: true };
  }

  const spot = (s) => (typeof s === 'number' ? rim(s) : { x: s[0], y: s[1], rim: false });

  /** Turn a compact level ({ pairs: [[colour, a, b]], rocks: [[x, y, r]] })
      into one with real coordinates. A number is a rim angle; [x, y] is inside. */
  function expand(level) {
    return {
      pairs: level.pairs.map(([color, a, b]) => ({ color, a: spot(a), b: spot(b) })),
      rocks: (level.rocks || []).map(([x, y, r]) => ({ x, y, r })),
    };
  }

  /* ---------------- the rules ---------------- */

  /** Why ribbon `i` may not have its middle at `p` — or null if it may.
      `m` asks for extra elbow room (the tools use it; the game passes 0). */
  function pointBlocked(p, lv, i, m = 0) {
    const mine = lv.pairs[i];
    const home = dist(p, mine.a) <= HOME_R || dist(p, mine.b) <= HOME_R;
    if (!home && Math.hypot(p.x - BOARD.cx, p.y - BOARD.cy) > EDGE_R - m) return { kind: 'edge' };

    for (let j = 0; j < lv.pairs.length; j++) {
      if (j === i) continue;
      if (dist(p, lv.pairs[j].a) < DOT_CLEAR + m) return { kind: 'dot', pair: j, end: 'a' };
      if (dist(p, lv.pairs[j].b) < DOT_CLEAR + m) return { kind: 'dot', pair: j, end: 'b' };
    }
    for (let k = 0; k < lv.rocks.length; k++) {
      const rock = lv.rocks[k];
      if (dist(p, rock) < rock.r + ROCK_PAD + m) return { kind: 'rock', index: k };
    }
    return null;
  }

  /** Would the little piece a→b of ribbon `i` touch another ribbon?
      `ribbons[j]` is a list of points (or missing). */
  function ribbonBlocked(a, b, ribbons, i, m = 0) {
    for (let j = 0; j < ribbons.length; j++) {
      const pts = ribbons[j];
      if (j === i || !pts || !pts.length) continue;
      if (pts.length === 1) {
        if (distPointSeg(pts[0], a, b) < SEP + m) return { kind: 'ribbon', pair: j };
        continue;
      }
      for (let k = 1; k < pts.length; k++) {
        // cheap reject before the real distance
        const c = pts[k - 1], d = pts[k];
        const reach = SEP + m + 0.01;
        if (Math.min(c.x, d.x) - reach > Math.max(a.x, b.x) || Math.max(c.x, d.x) + reach < Math.min(a.x, b.x) ||
            Math.min(c.y, d.y) - reach > Math.max(a.y, b.y) || Math.max(c.y, d.y) + reach < Math.min(a.y, b.y)) continue;
        if (distSegSeg(a, b, c, d) < SEP + m) return { kind: 'ribbon', pair: j };
      }
    }
    return null;
  }

  /** One small step a→b of ribbon `i`. Null means "go ahead". */
  function stepBlocked(a, b, lv, i, ribbons, m = 0) {
    return pointBlocked(b, lv, i, m) || ribbonBlocked(a, b, ribbons, i, m);
  }

  /** Cut a polyline into pieces no longer than `step`. */
  function subdivide(pts, step = 0.5) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const n = Math.max(1, Math.ceil(dist(a, b) / step));
      for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
    }
    return out;
  }

  /** Check a whole set of ribbons against the rules. Returns a list of
      problems (empty = it is a real solution). */
  function checkSolution(lv, paths, m = 0) {
    const problems = [];
    lv.pairs.forEach((pair, i) => {
      const pts = paths[i];
      if (!pts || pts.length < 2) { problems.push({ pair: i, why: 'missing' }); return; }
      if (pts.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) { problems.push({ pair: i, why: 'not a number' }); return; }
      const first = pts[0], last = pts[pts.length - 1];
      const joins = (dist(first, pair.a) < 0.2 && dist(last, pair.b) < 0.2) ||
                    (dist(first, pair.b) < 0.2 && dist(last, pair.a) < 0.2);
      if (!joins) problems.push({ pair: i, why: 'ends' });
      const fine = subdivide(pts, 0.5);
      for (let k = 1; k < fine.length; k++) {
        const bad = stepBlocked(fine[k - 1], fine[k], lv, i, paths, m);
        if (bad) { problems.push({ pair: i, why: bad, at: fine[k] }); break; }
      }
    });
    return problems;
  }

  const api = {
    BOARD, DOT_R, RIBBON_W, SEP, DOT_CLEAR, EDGE_R, HOME_R,
    dist, distPointSeg, distSegSeg, nearestOnPath, pathLength,
    rim, expand, pointBlocked, ribbonBlocked, stepBlocked, subdivide, checkSolution,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RibbonRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
