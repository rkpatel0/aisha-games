/* ------------------------------------------------------------------
   Rainbow Ribbons 🎀
   Tie every button to its twin with a ribbon. Ribbons can't cross.
   Rules live in spec.md; "may a ribbon go here?" lives in rules.js,
   the levels in levels.js, and one known-good answer per level in
   hints.js (written by tools/solve.js — that is the proof each level
   can be solved, and what the 💡 button shows).
------------------------------------------------------------------ */

(() => {
  const { el } = AG.util;
  const R = window.RibbonRules;
  const LEVELS = window.RibbonLevels;
  // hints.js stores points as [x, y]; the game works in { x, y }.
  const HINTS = (window.RibbonHints || []).map((hint) => ({
    order: hint.order,
    paths: hint.paths.map((path) => path.map(([x, y]) => ({ x, y }))),
  }));

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VIEW = { x: -4, y: -4, w: 108, h: 108 };

  const COLORS = {
    pink:   { fill: '#ff5c9e', dark: '#d93a7c', name: 'pink' },
    blue:   { fill: '#3aa8ff', dark: '#1f82d6', name: 'blue' },
    green:  { fill: '#2fc98a', dark: '#1e9f6a', name: 'green' },
    yellow: { fill: '#ffc531', dark: '#dd9d0c', name: 'yellow' },
    purple: { fill: '#8b5cf6', dark: '#6a3fd0', name: 'purple' },
    orange: { fill: '#ff8a3d', dark: '#dc6a1f', name: 'orange' },
    red:    { fill: '#e02d2d', dark: '#b01c1c', name: 'red' },
  };

  const GRAB_BUTTON = 9;     // how near a finger must land to pick a button up
  const GRAB_TIP = 7.5;      // ...or the loose end of a ribbon
  const START_SLOP = 2;      // a tap that doesn't move never changes anything
  const STEP = 1;            // the ribbon grows in steps this long
  const TURNS = [0, 20, -20, 40, -40, 60, -60, 80, -80];   // sliding round things
  const SELF_SKIP = R.SEP * 2.2;   // a ribbon ignores its own newest bit
  const BACK_NEAR = 2.5;     // finger back on its own ribbon = rub that bit out

  const page = document.querySelector('.rr-page');
  const banner = document.querySelector('.rr-banner');
  const levelsView = document.querySelector('.rr-view--levels');
  const levelsGrid = document.querySelector('.rr-levels');
  const playView = document.querySelector('.rr-view--play');
  const stage = document.querySelector('.rr-stage');
  const undoButton = document.querySelector('.rr-undo');
  const hintButton = document.querySelector('.rr-hint');
  const clearButton = document.querySelector('.rr-clear');

  const progress = AG.store.get('rainbow-ribbons', { unlocked: 1, done: {} });
  if (!progress.done) progress.done = {};
  if (!progress.unlocked) progress.unlocked = 1;
  // Levels get added now and then: whoever finished the old last level
  // finds the next one already open.
  while (progress.unlocked < LEVELS.length && progress.done[progress.unlocked]) progress.unlocked++;

  const state = {
    level: 1,          // 1-based
    lv: null,          // the level with real coordinates
    ribbons: [],       // per pair: null | { pts, done, goal }
    history: [],       // snapshots for Undo
    drag: null,        // the ribbon under the finger right now
    guide: null,       // pair index the 💡 dotted line is showing
    won: false,
    playing: false,
    taught: false,     // has she drawn anything yet this visit?
    lastMiss: 0,
  };

  let svg = null;
  let parts = null;    // the SVG nodes of the current level

  /* ---------------- little helpers ---------------- */

  function say(html, { bump = false } = {}) {
    banner.innerHTML = html;
    if (bump) AG.fx.animate(banner, 'is-bumped', 500);
  }

  const node = (tag, attrs = {}, kids = []) => {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) n.setAttribute(key, value);
    for (const kid of kids) if (kid) n.append(kid);
    return n;
  };

  const round = (n) => Math.round(n * 100) / 100;
  const pointsAttr = (pts) => pts.map((p) => round(p.x) + ',' + round(p.y)).join(' ');
  const copyRibbons = (ribbons) => ribbons.map((r) => r && { pts: r.pts.map((p) => ({ x: p.x, y: p.y })), done: r.done, goal: r.goal });
  const tiedCount = () => state.ribbons.filter((r) => r && r.done).length;
  const pathsOnly = () => state.ribbons.map((r) => (r ? r.pts : null));

  /** Where on the table is this finger? */
  function boardPoint(event) {
    const rect = svg.getBoundingClientRect();
    const size = Math.min(rect.width, rect.height) || 1;
    const left = rect.left + (rect.width - size) / 2;
    const top = rect.top + (rect.height - size) / 2;
    return {
      x: VIEW.x + ((event.clientX - left) / size) * VIEW.w,
      y: VIEW.y + ((event.clientY - top) / size) * VIEW.h,
    };
  }

  /* ---------------- level select ---------------- */

  function saveProgress() { AG.store.set('rainbow-ribbons', progress); }

  function showLevels() {
    state.playing = false;
    state.drag = null;
    playView.hidden = true;
    levelsView.hidden = false;
    say('Pick a level!');

    levelsGrid.replaceChildren();
    LEVELS.forEach((level, index) => {
      const number = index + 1;
      const locked = number > progress.unlocked;
      const done = !!progress.done[number];

      const dots = el('span', { class: 'rr-level-dots' }, level.pairs.map(([color]) =>
        el('i', { style: { background: COLORS[color].fill } })));

      levelsGrid.append(el('button', {
        class: 'rr-level' + (done ? ' is-done' : ''),
        type: 'button',
        disabled: locked ? '' : null,
        'aria-label': locked ? `Level ${number}, locked` : `Level ${number}` + (done ? ', done' : ''),
        onClick: () => startLevel(number),
      }, [
        el('span', { class: 'rr-level-num', text: String(number) }),
        locked ? el('span', { class: 'rr-level-lock', text: '🔒' })
               : done ? el('span', { class: 'rr-level-bow', text: '🎀' })
                      : dots,
      ]));
    });
  }

  /* ---------------- building a level ---------------- */

  function startLevel(number) {
    state.level = Math.max(1, Math.min(LEVELS.length, number));
    state.lv = R.expand(LEVELS[state.level - 1]);
    state.ribbons = state.lv.pairs.map(() => null);
    state.history = [];
    state.drag = null;
    state.guide = null;
    state.won = false;
    state.playing = true;

    levelsView.hidden = true;
    playView.hidden = false;

    buildBoard();
    paintAll();
    sayLevel();
  }

  function sayLevel() {
    const total = state.lv.pairs.length;
    say(`Level <span class="rr-hl">${state.level}</span> <span class="rr-count">🎀 ${tiedCount()} / ${total}</span>`);
  }

  function buttonNode(spot, color, pair, end) {
    const c = COLORS[color];
    return node('g', {
      class: 'rr-button', transform: `translate(${round(spot.x)} ${round(spot.y)})`,
      'data-pair': pair, 'data-end': end, role: 'img', 'aria-label': c.name + ' button',
    }, [
      node('g', { class: 'rr-button-body' }, [
        node('circle', { r: R.DOT_R, fill: c.fill, stroke: c.dark, 'stroke-width': 0.7 }),
        node('circle', { r: R.DOT_R - 1.5, fill: 'none', stroke: '#fff', 'stroke-opacity': 0.45, 'stroke-width': 0.5 }),
        node('circle', { class: 'rr-eye', cx: -1.7, cy: -0.9, r: 0.62 }),
        node('circle', { class: 'rr-eye', cx: 1.7, cy: -0.9, r: 0.62 }),
        node('path', { class: 'rr-mouth rr-mouth--wait', d: 'M -1.2 1.7 Q 0 2.2 1.2 1.7' }),
        node('path', { class: 'rr-mouth rr-mouth--happy', d: 'M -2.1 1 Q 0 3.6 2.1 1' }),
      ]),
    ]);
  }

  function yarnNode(rock, index) {
    const r = rock.r;
    return node('g', { class: 'rr-yarn', transform: `translate(${rock.x} ${rock.y})`, 'data-rock': index }, [
      node('g', { class: 'rr-yarn-body' }, [
        node('circle', { r, fill: '#c9b6f2', stroke: '#9d85d6', 'stroke-width': 0.7 }),
        node('path', {
          d: `M ${-r * 0.8} ${-r * 0.3} Q 0 ${-r * 0.9} ${r * 0.8} ${-r * 0.2}` +
             ` M ${-r * 0.9} ${r * 0.15} Q 0 ${-r * 0.35} ${r * 0.92} ${r * 0.25}` +
             ` M ${-r * 0.7} ${r * 0.6} Q 0 ${r * 0.15} ${r * 0.72} ${r * 0.62}` +
             ` M ${-r * 0.3} ${-r * 0.85} Q ${r * 0.5} 0 ${-r * 0.1} ${r * 0.9}`,
          fill: 'none', stroke: '#9d85d6', 'stroke-width': 0.55, 'stroke-linecap': 'round',
        }),
      ]),
    ]);
  }

  function buildBoard() {
    const { cx, cy, r } = R.BOARD;
    const lv = state.lv;

    svg = node('svg', {
      class: 'rr-board', viewBox: `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`,
      role: 'group', 'aria-label': 'A round sewing hoop with coloured buttons to tie together',
    });

    const hoop = node('g', { class: 'rr-hoop' }, [
      node('circle', { class: 'rr-shadow', cx, cy: cy + 1.6, r: r + 3.4 }),
      node('circle', { cx, cy, r: r + 1.5, fill: 'none', stroke: '#b98a5a', 'stroke-width': 3.6 }),
      node('circle', { cx, cy, r: r + 1.5, fill: 'none', stroke: '#e2b98a', 'stroke-width': 1.6 }),
      node('circle', { class: 'rr-cloth', cx, cy, r }),
      node('circle', { cx, cy, r: r - 2.2, fill: 'none', stroke: '#eadff5', 'stroke-width': 0.4, 'stroke-dasharray': '1.4 1.6' }),
    ]);

    const guideLayer = node('g', { class: 'rr-guides' });
    const rocksLayer = node('g', {}, lv.rocks.map(yarnNode));
    const ribbonLayer = node('g', { class: 'rr-ribbons' });
    const buttonLayer = node('g', { class: 'rr-buttons' });
    const fingerLayer = node('g', { class: 'rr-fingers' });

    const ribbons = lv.pairs.map((pair, i) => {
      const c = COLORS[pair.color];
      const under = node('polyline', { class: 'rr-ribbon-under', stroke: c.dark });
      const main = node('polyline', { class: 'rr-ribbon-main', stroke: c.fill });
      const stitch = node('polyline', { class: 'rr-ribbon-stitch' });
      const tip = node('circle', { class: 'rr-tip', r: 2.6, fill: c.fill, stroke: c.dark, 'stroke-width': 0.6 });
      const group = node('g', { class: 'rr-ribbon', 'data-pair': i }, [under, main, stitch, tip]);
      ribbonLayer.append(group);
      return { group, under, main, stitch, tip };
    });

    const buttons = lv.pairs.map((pair, i) => {
      const a = buttonNode(pair.a, pair.color, i, 'a');
      const b = buttonNode(pair.b, pair.color, i, 'b');
      buttonLayer.append(a, b);
      return { a, b };
    });

    const guide = node('polyline', { class: 'rr-guide' });
    guideLayer.append(guide);

    svg.append(hoop, guideLayer, rocksLayer, ribbonLayer, buttonLayer, fingerLayer);
    stage.replaceChildren(svg);
    parts = { hoop, ribbons, buttons, guide, fingerLayer, rocks: [...rocksLayer.children] };

    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    svg.addEventListener('contextmenu', (event) => event.preventDefault());
    // Older tablets: make sure a finger on the hoop never scrolls the page.
    svg.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });

    // The very first level shows where a finger goes, until she has a go.
    if (state.level === 1 && !state.taught && !progress.done[1]) showFinger(lv.pairs[0].a, lv.pairs[0].b);
  }

  function showFinger(from, to) {
    parts.fingerLayer.replaceChildren(node('g', {
      class: 'rr-finger',
      style: `--rr-x1:${from.x}px; --rr-y1:${from.y}px; --rr-x2:${to.x}px; --rr-y2:${to.y}px`,
    }, [node('text', { 'font-size': 9, x: -3, y: 9 }, [document.createTextNode('👆')])]));
  }

  /* ---------------- painting ---------------- */

  function paintRibbon(i) {
    const ribbon = state.ribbons[i];
    const view = parts.ribbons[i];
    const pts = ribbon && ribbon.pts.length > 1 ? pointsAttr(ribbon.pts) : '';
    view.under.setAttribute('points', pts);
    view.main.setAttribute('points', pts);
    view.stitch.setAttribute('points', pts);
    view.group.classList.toggle('is-done', !!(ribbon && ribbon.done));

    const loose = ribbon && !ribbon.done && ribbon.pts.length > 1;
    view.tip.style.display = loose ? '' : 'none';
    if (loose) {
      const tip = ribbon.pts[ribbon.pts.length - 1];
      view.tip.setAttribute('cx', round(tip.x));
      view.tip.setAttribute('cy', round(tip.y));
    }

    const happy = !!(ribbon && ribbon.done);
    parts.buttons[i].a.classList.toggle('is-tied', happy);
    parts.buttons[i].b.classList.toggle('is-tied', happy);
  }

  function paintGuide() {
    const hint = HINTS[state.level - 1];
    const show = state.guide !== null && hint && hint.paths[state.guide];
    parts.guide.setAttribute('points', show ? pointsAttr(hint.paths[state.guide]) : '');
    if (show) parts.guide.setAttribute('stroke', COLORS[state.lv.pairs[state.guide].color].dark);
  }

  function paintAll() {
    state.ribbons.forEach((_, i) => paintRibbon(i));
    paintGuide();
    undoButton.disabled = state.history.length === 0;
    clearButton.disabled = !state.ribbons.some(Boolean);
  }

  /* ---------------- drawing a ribbon ---------------- */

  function remember() {
    state.history.push(copyRibbons(state.ribbons));
    if (state.history.length > 40) state.history.shift();
  }

  function onDown(event) {
    if (!state.playing || state.won || state.drag) return;
    if (event.button !== undefined && event.button > 0) return;
    const p = boardPoint(event);

    // The loose end of a ribbon she left half way?
    let best = null;
    state.ribbons.forEach((ribbon, i) => {
      if (!ribbon || ribbon.done) return;
      const d = R.dist(p, ribbon.pts[ribbon.pts.length - 1]);
      if (d <= GRAB_TIP && (!best || d < best.d)) best = { d, pair: i, carryOn: true };
    });

    // ...or a button.
    state.lv.pairs.forEach((pair, i) => {
      for (const end of ['a', 'b']) {
        const d = R.dist(p, pair[end]);
        if (d <= GRAB_BUTTON && (!best || d < best.d - (best.carryOn ? 2 : 0))) best = { d, pair: i, end, carryOn: false };
      }
    });
    if (!best) return;

    event.preventDefault();
    try { svg.setPointerCapture(event.pointerId); } catch { /* fine without it */ }

    state.drag = { pointerId: event.pointerId, pair: best.pair, end: best.end, down: p, live: false, blockedBy: '' };
    if (best.carryOn) beginDrag();
  }

  /** The finger has really started pulling: now the board may change. */
  function beginDrag() {
    const drag = state.drag;
    if (drag.live) return;
    drag.live = true;
    remember();

    if (drag.end) {
      const pair = state.lv.pairs[drag.pair];
      const from = pair[drag.end];
      const goal = pair[drag.end === 'a' ? 'b' : 'a'];
      state.ribbons[drag.pair] = { pts: [{ x: from.x, y: from.y }], done: false, goal: { x: goal.x, y: goal.y } };
    }
    if (!state.taught) { state.taught = true; parts.fingerLayer.replaceChildren(); }
    parts.ribbons[drag.pair].group.classList.add('is-live');
    AG.audio.play('flip');
    paintAll();
  }

  function onMove(event) {
    const drag = state.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    event.preventDefault();
    const p = boardPoint(event);

    if (!drag.live) {
      if (R.dist(p, drag.down) < START_SLOP) return;
      beginDrag();
    }
    pull(drag, p);
  }

  function onUp(event) {
    const drag = state.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    try { svg.releasePointerCapture(event.pointerId); } catch { /* fine */ }
    endDrag();
  }

  function endDrag() {
    const drag = state.drag;
    if (!drag) return;
    state.drag = null;
    parts.ribbons[drag.pair].group.classList.remove('is-live');
    if (!drag.live) return;

    const ribbon = state.ribbons[drag.pair];
    if (ribbon && !ribbon.done && ribbon.pts.length < 2) state.ribbons[drag.pair] = null;
    paintAll();
  }

  /** Is this little piece too close to an older part of the same ribbon? */
  function selfBlocked(pts, a, b) {
    let length = 0;
    let k = pts.length - 1;
    while (k > 0 && length < SELF_SKIP) { length += R.dist(pts[k], pts[k - 1]); k--; }
    for (let s = 1; s <= k; s++) {
      if (R.distSegSeg(a, b, pts[s - 1], pts[s]) < R.SEP) return true;
    }
    return false;
  }

  /** Grow (or rub out) the ribbon so its end follows the finger at `target`,
      sliding round anything in the way. */
  function pull(drag, target) {
    const i = drag.pair;
    const ribbon = state.ribbons[i];
    if (!ribbon || ribbon.done) return;
    const pts = ribbon.pts;
    const others = pathsOnly();

    // Finger back on its own ribbon → rub out back to there.
    if (pts.length > 2) {
      const near = R.nearestOnPath(target, pts);
      if (near.d < BACK_NEAR && near.index < pts.length - 1) {
        let left = 0;
        for (let k = pts.length - 1; k > near.index; k--) left += R.dist(pts[k], pts[k - 1]);
        if (left > 3) pts.length = Math.max(1, near.index);
      }
    }

    let stuck = null;
    for (let guard = 0; guard < 500; guard++) {
      const tip = pts[pts.length - 1];

      // Close enough to the twin: tie it!
      if (pts.length > 1 && R.dist(tip, ribbon.goal) <= R.HOME_R + 0.4) {
        pts.push({ x: ribbon.goal.x, y: ribbon.goal.y });
        ribbon.done = true;
        break;
      }

      const d = R.dist(tip, target);
      if (d < 0.6) break;
      const step = Math.min(STEP, d);
      const heading = Math.atan2(target.y - tip.y, target.x - tip.x);

      let moved = false;
      for (const turn of TURNS) {
        const angle = heading + (turn * Math.PI) / 180;
        const next = { x: tip.x + step * Math.cos(angle), y: tip.y + step * Math.sin(angle) };
        if (R.dist(next, target) > d - 0.04) continue;            // must get nearer the finger
        const why = R.stepBlocked(tip, next, state.lv, i, others);
        if (why) { if (turn === 0) stuck = why; continue; }
        if (selfBlocked(pts, tip, next)) { if (turn === 0) stuck = { kind: 'self' }; continue; }
        pts.push(next);
        moved = true;
        break;
      }
      if (!moved) break;
      stuck = null;
    }

    paintRibbon(i);

    if (ribbon.done) { tied(i); return; }
    if (stuck && R.dist(pts[pts.length - 1], target) > 4) bumped(drag, stuck);
    else drag.blockedBy = '';
  }

  /** The ribbon ran into something: a soft "nope" and a wiggle to show what. */
  function bumped(drag, why) {
    const key = why.kind + ':' + (why.pair ?? why.index ?? '');
    const now = Date.now();
    if (key === drag.blockedBy && now - state.lastMiss < 1600) return;
    drag.blockedBy = key;
    state.lastMiss = now;

    let target = null;
    if (why.kind === 'ribbon') target = parts.ribbons[why.pair].group;
    else if (why.kind === 'dot') target = parts.buttons[why.pair][why.end].firstChild;
    else if (why.kind === 'rock') target = parts.rocks[why.index].firstChild;
    else if (why.kind === 'edge') target = parts.hoop;
    if (target) AG.fx.animate(target, 'is-bumped', 450);
    AG.audio.play('miss');
  }

  function tied(i) {
    const drag = state.drag;
    if (drag) parts.ribbons[drag.pair].group.classList.remove('is-live');
    state.drag = null;
    if (state.guide === i) state.guide = null;

    AG.audio.play('match');
    AG.fx.animate(parts.buttons[i].a.firstChild, 'is-popped', 500);
    AG.fx.animate(parts.buttons[i].b.firstChild, 'is-popped', 500);
    paintAll();

    if (tiedCount() === state.lv.pairs.length) { finish(); return; }
    const total = state.lv.pairs.length;
    say(`Tied! <span class="rr-count">🎀 ${tiedCount()} / ${total}</span>`, { bump: true });
  }

  /* ---------------- undo, start over, hint ---------------- */

  function undo() {
    if (!state.playing || state.won || state.drag || !state.history.length) return;
    state.ribbons = state.history.pop();
    AG.audio.play('flip');
    paintAll();
    sayLevel();
  }

  function clearAll() {
    if (!state.playing || state.won || state.drag || !state.ribbons.some(Boolean)) return;
    remember();
    state.ribbons = state.lv.pairs.map(() => null);
    state.guide = null;
    AG.audio.play('flip');
    paintAll();
    sayLevel();
  }

  /** Show a dotted line for one ribbon that is not tied yet, and move any
      ribbon that is lying across it out of the way. */
  function hint() {
    if (!state.playing || state.won || state.drag) return;
    const answer = HINTS[state.level - 1];
    if (!answer) return;
    const next = answer.order.find((i) => !(state.ribbons[i] && state.ribbons[i].done));
    if (next === undefined) return;

    const path = R.subdivide(answer.paths[next], 0.5);
    const inTheWay = [];
    state.ribbons.forEach((ribbon, j) => {
      if (!ribbon || j === next) return;
      const only = state.ribbons.map((r, k) => (k === j ? r.pts : null));
      for (let k = 1; k < path.length; k++) {
        if (R.ribbonBlocked(path[k - 1], path[k], only, next)) { inTheWay.push(j); break; }
      }
    });

    if (inTheWay.length || (state.ribbons[next] && !state.ribbons[next].done)) {
      remember();
      inTheWay.forEach((j) => { state.ribbons[j] = null; });
      state.ribbons[next] = null;
    }

    state.guide = next;
    AG.audio.play('flip');
    paintAll();
    const color = COLORS[state.lv.pairs[next].color];
    say(`Follow the dots with <span class="rr-hl" style="color:${color.dark}">${color.name}</span>!`, { bump: true });
  }

  /* ---------------- finishing ---------------- */

  const CHEERS = ['All tied up!', 'Beautiful bows!', 'Ribbon star!', 'So neat!', 'You did it!', 'Wow, what a knot!'];

  function finish() {
    state.won = true;
    const number = state.level;
    const nextLevel = number + 1;
    const first = !progress.done[number];
    progress.done[number] = true;
    const opened = nextLevel <= LEVELS.length && progress.unlocked < nextLevel;
    if (opened) progress.unlocked = nextLevel;
    saveProgress();

    say(`Level <span class="rr-hl">${number}</span> done! 🎀`, { bump: true });
    svg.classList.add('is-won');

    setTimeout(() => {
      if (!state.won || state.level !== number || !state.playing) return;
      AG.audio.play('win');
      const stopConfetti = AG.fx.confetti();
      const last = nextLevel > LEVELS.length;
      const actions = [];
      if (!last) {
        actions.push({ label: `Level ${nextLevel} ▶`, variant: 'pink', onClick: () => { stopConfetti(); startLevel(nextLevel); } });
      } else {
        actions.push({ label: 'Play again 🎀', variant: 'pink', onClick: () => { stopConfetti(); startLevel(1); } });
      }
      actions.push({ label: 'All levels', variant: 'quiet', onClick: () => { stopConfetti(); showLevels(); } });

      AG.shell.overlay({
        title: last ? 'You tied them all! 🌈' : AG.util.pick(CHEERS) + ' 🎀',
        message: last
          ? 'Every single ribbon, on every level. Amazing!'
          : (opened ? `Level ${nextLevel} is unlocked!` : (first ? 'Nicely done!' : `Level ${number} tied again!`)),
        actions,
      });
    }, 650);
  }

  /* ---------------- how to play ---------------- */

  function showRules() {
    AG.shell.overlay({
      title: 'How to play 🎀',
      dismissable: true,
      body: el('ol', { class: 'ag-rules' }, [
        el('li', { text: 'Put your finger on a button and pull a ribbon to the button of the same colour.' }),
        el('li', { text: 'Ribbons can’t cross each other, so sometimes you have to go the long way round.' }),
        el('li', { text: 'Tie every pair to finish the level.' }),
        el('li', { text: 'Stuck? Pull a ribbon again to redo it, or tap 💡 for a dotted line to follow.' }),
      ]),
      actions: [{ label: "Let's play!", variant: 'green' }],
    });
  }

  /* ---------------- boot ---------------- */

  const tidyUp = () => {
    document.querySelector('.ag-overlay')?.remove();
    document.querySelector('.ag-confetti')?.remove();
  };

  const { node: headerNode } = AG.shell.header({
    mount: page,
    title: 'Rainbow Ribbons',
    emoji: '🎀',
    home: '../../index.html',
    buttons: [
      { icon: AG.shell.icons.help, label: 'How to play', color: 'var(--ag-purple)', onClick: showRules },
      { icon: AG.shell.icons.grid, label: 'All levels', color: 'var(--ag-green)', onClick: () => { tidyUp(); showLevels(); } },
    ],
  });
  page.prepend(headerNode);

  undoButton.addEventListener('click', undo);
  clearButton.addEventListener('click', clearAll);
  hintButton.addEventListener('click', hint);

  showLevels();

  // Debug seam — the Mac app sets __AISHA_DEV with AISHA_DEV=1; in a browser
  // add #dev to the URL.
  if (window.__AISHA_DEV || location.hash === '#dev') {
    window.__ribbonsProbe = {
      level: () => state.level,
      levels: () => LEVELS.length,
      playing: () => state.playing,
      won: () => state.won,
      tied: () => tiedCount(),
      pairs: () => (state.lv ? state.lv.pairs.length : 0),
      ribbons: () => copyRibbons(state.ribbons),
      guide: () => state.guide,
      progress: () => JSON.parse(JSON.stringify(progress)),
      start: (number) => { tidyUp(); startLevel(number); },
      answer: () => HINTS[state.level - 1],
    };
    // ...and ?level=32#dev opens a level straight away, to look at it
    // without playing up to it. It unlocks nothing.
    const wanted = Number(new URLSearchParams(location.search).get('level'));
    if (wanted >= 1 && wanted <= LEVELS.length) startLevel(wanted);
  }
})();
