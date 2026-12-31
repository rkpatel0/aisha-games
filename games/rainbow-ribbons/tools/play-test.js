/* Rainbow Ribbons 🎀 — plays the real game with pretend fingers.

   Loads index.html in jsdom (no browser needed), then for every level
   drags along the saved answer from hints.js with real pointer events
   and checks the level is won. Also checks: ribbons refuse to cross,
   a tap changes nothing, Undo, Start over, Hint, the win panel, the
   level list and the way home.

     npm install jsdom            (anywhere on NODE_PATH; not part of the site)
     node tools/play-test.js

   It never touches a real browser's saved progress. */
const path = require('path');
const { JSDOM } = require('jsdom');

const GAME = path.join(__dirname, '..', 'index.html');
const SIZE = 540;                       // pretend the hoop is 540 px wide
const VIEW = { x: -4, y: -4, w: 108, h: 108 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let failures = 0;
const check = (ok, what) => { if (!ok) { failures++; console.log('  ✗ ' + what); } return ok; };

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

async function open(hash = '#dev', saved = null) {
  const dom = await JSDOM.fromFile(GAME, {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    url: 'file://' + GAME + hash,
    beforeParse(window) {
      if (!saved) return;
      // a file:// page has no storage in jsdom, so give this one a pretend shelf
      const shelf = new Map([['aisha-games:rainbow-ribbons', JSON.stringify(saved)]]);
      Object.defineProperty(window, 'localStorage', { configurable: true, value: {
        getItem: (k) => (shelf.has(k) ? shelf.get(k) : null),
        setItem: (k, v) => { shelf.set(k, String(v)); },
        removeItem: (k) => { shelf.delete(k); },
        key: (i) => [...shelf.keys()][i] ?? null,
        get length() { return shelf.size; },
      } });
    },
  });
  await new Promise((r) => dom.window.addEventListener('load', r));
  const { window } = dom;
  window.SVGElement.prototype.getBoundingClientRect = function () {
    return { left: 0, top: 0, width: SIZE, height: SIZE, right: SIZE, bottom: SIZE, x: 0, y: 0 };
  };
  return window;
}

function finger(window) {
  const fire = (type, p) => {
    const svg = window.document.querySelector('.rr-board');
    const event = new window.MouseEvent(type, {
      bubbles: true, cancelable: true, button: 0,
      clientX: ((p.x - VIEW.x) / VIEW.w) * SIZE, clientY: ((p.y - VIEW.y) / VIEW.h) * SIZE,
    });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    svg.dispatchEvent(event);
  };
  return {
    down: (p) => fire('pointerdown', p), move: (p) => fire('pointermove', p), up: (p) => fire('pointerup', p),
    /** Drag along a list of points. `gap` = how far apart the finger is sampled,
        `wobble` = how shaky the finger is (board units). */
    drag(points, { gap = 1.5, wobble = 0, random = Math.random } = {}) {
      const R = window.RibbonRules;
      const fine = R.subdivide(points, gap);
      this.down(fine[0]);
      for (let k = 1; k < fine.length; k++) {
        const last = k === fine.length - 1;
        const w = last ? 0 : wobble;
        this.move({ x: fine[k].x + (random() * 2 - 1) * w, y: fine[k].y + (random() * 2 - 1) * w });
      }
      this.up(fine[fine.length - 1]);
    },
  };
}

async function playEveryLevel(label, options) {
  const window = await open();
  const probe = window.__ribbonsProbe;
  const f = finger(window);
  const total = probe.levels();
  let won = 0;
  for (let n = 1; n <= total; n++) {
    probe.start(n);
    const answer = probe.answer();
    for (const i of answer.order) f.drag(answer.paths[i], options);
    const ok = probe.won() && probe.tied() === probe.pairs();
    if (ok) won++;
    else {
      // a shaky finger may leave one loose end: do what a child would, pull that ribbon again, neatly
      for (const i of answer.order) if (!(probe.ribbons()[i] && probe.ribbons()[i].done)) f.drag(answer.paths[i], { gap: options.gap });
      if (probe.won()) won++;
      else check(false, `${label}: level ${n} not won (${probe.tied()} of ${probe.pairs()} tied)`);
    }
    // the rules agree that what is on the board is a real solution
    const paths = probe.ribbons().map((r) => r && r.pts);
    const problems = window.RibbonRules.checkSolution(window.RibbonRules.expand(window.RibbonLevels[n - 1]), paths);
    check(problems.length === 0, `${label}: level ${n} board breaks the rules: ${JSON.stringify(problems[0])}`);
  }
  console.log(`${label}: won ${won} of ${total} levels`);
  window.close();
  return won === total;
}

async function behaviours() {
  const window = await open();
  const { document } = window;
  const probe = window.__ribbonsProbe;
  const f = finger(window);
  const R = window.RibbonRules;
  const levels = window.RibbonLevels;

  // level list
  const tiles = [...document.querySelectorAll('.rr-level')];
  check(tiles.length === levels.length, `level list shows ${tiles.length} tiles, wanted ${levels.length}`);
  check(!tiles[0].disabled && tiles.slice(1).every((t) => t.disabled), 'only level 1 is open at the start');
  check(document.querySelector('.ag-header a').getAttribute('href') === '../../index.html', 'back button goes to ../../index.html');
  check(document.querySelectorAll('.ag-header .ag-icon-btn').length === 4, 'header has back, help, levels, sound');

  // start level 1 from its tile
  tiles[0].click();
  check(probe.playing() && probe.level() === 1, 'tapping tile 1 starts level 1');
  check(!!document.querySelector('.rr-finger'), 'level 1 shows the pointing finger first');
  check(document.querySelectorAll('.rr-button').length === 4, 'level 1 has four buttons');

  // a tap that does not move changes nothing
  const lv1 = R.expand(levels[0]);
  f.down(lv1.pairs[0].a); f.up(lv1.pairs[0].a);
  check(probe.ribbons().every((r) => r === null), 'a tap leaves the board alone');

  // a short pull leaves a loose end that can be picked up again
  f.drag([lv1.pairs[0].a, { x: 45, y: 36 }]);
  let ribbon = probe.ribbons()[0];
  check(ribbon && !ribbon.done && ribbon.pts.length > 5, 'a short pull leaves a loose ribbon');
  check(!document.querySelector('.rr-finger'), 'the pointing finger goes away once she pulls');
  f.drag([{ x: 45, y: 36 }, lv1.pairs[0].b]);
  check(probe.ribbons()[0].done, 'picking the loose end up again can finish the ribbon');
  check(document.querySelectorAll('.rr-button.is-tied').length === 2, 'tied buttons smile');

  // tapping a tied button without pulling keeps the ribbon
  f.down(lv1.pairs[0].a); f.up(lv1.pairs[0].a);
  check(probe.ribbons()[0].done, 'tapping a tied button keeps its ribbon');

  // undo and start over
  document.querySelector('.rr-undo').click();
  ribbon = probe.ribbons()[0];
  check(ribbon && !ribbon.done, 'Undo goes back one pull');
  document.querySelector('.rr-clear').click();
  check(probe.ribbons().every((r) => r === null), 'Start over clears the hoop');
  document.querySelector('.rr-undo').click();
  check(probe.ribbons()[0] !== null, 'Undo brings back what Start over cleared');
  document.querySelector('.rr-clear').click();

  // win level 1 → panel → next level
  f.drag([lv1.pairs[0].a, lv1.pairs[0].b]);
  f.drag([lv1.pairs[1].b, lv1.pairs[1].a]);           // backwards works too
  check(probe.won(), 'level 1 is won when both pairs are tied');
  await wait(900);
  const panel = document.querySelector('.ag-panel');
  check(!!panel, 'the win panel shows');
  const next = panel && [...panel.querySelectorAll('.ag-btn')].find((b) => /Level 2/.test(b.textContent));
  check(!!next, 'the win panel offers Level 2');
  check(probe.progress().unlocked === 2 && probe.progress().done[1] === true, 'level 2 unlocks and level 1 is remembered');
  next && next.click();
  check(probe.level() === 2 && !probe.won() && !document.querySelector('.ag-panel'), 'Level 2 ▶ starts level 2');
  document.querySelector('.ag-confetti')?.remove();

  // ribbons refuse to cross (level 3 is an X)
  probe.start(3);
  const lv3 = R.expand(levels[2]);
  f.drag([lv3.pairs[0].a, lv3.pairs[0].b]);
  check(probe.ribbons()[0].done, 'level 3: pink goes straight across');
  f.drag([lv3.pairs[1].a, lv3.pairs[1].b]);            // straight through pink: must not work
  const blue = probe.ribbons()[1];
  check(blue && !blue.done, 'level 3: blue cannot cut straight through pink');
  if (blue) {
    const gap = Math.min(...blue.pts.map((p) => R.nearestOnPath(p, probe.ribbons()[0].pts).d));
    check(gap >= R.SEP - 0.01, `level 3: blue stops short of pink (gap ${gap.toFixed(2)})`);
  }

  // hint: shows a dotted line, and moves a ribbon that is in its way
  document.querySelector('.rr-hint').click();
  const guided = probe.guide();
  check(guided !== null, 'Hint picks a ribbon to show');
  check(document.querySelector('.rr-guide').getAttribute('points').length > 10, 'Hint draws the dotted line');
  const answer = probe.answer();
  for (let step = 0; step < 4 && !probe.won(); step++) {
    document.querySelector('.rr-hint').click();
    const g = probe.guide();
    if (g === null) break;
    f.drag(answer.paths[g]);
  }
  check(probe.won(), 'following the hints wins level 3');
  await wait(900);
  document.querySelector('.ag-overlay')?.remove();
  document.querySelector('.ag-confetti')?.remove();

  // yarn ball blocks (level 6)
  probe.start(6);
  const lv6 = R.expand(levels[5]);
  check(document.querySelectorAll('.rr-yarn').length === 1, 'level 6 shows its ball of yarn');
  f.drag([lv6.pairs[0].a, { x: 50, y: 50 }]);
  const tip = probe.ribbons()[0].pts.slice(-1)[0];
  check(R.dist(tip, lv6.rocks[0]) >= lv6.rocks[0].r, 'a ribbon cannot go through the yarn');

  // the grid button goes back to the level list, with progress shown
  [...document.querySelectorAll('.ag-header .ag-icon-btn')].find((b) => b.getAttribute('aria-label') === 'All levels').click();
  check(!probe.playing() && !document.querySelector('.rr-view--levels').hidden, 'the grid button shows the level list');
  check(document.querySelectorAll('.rr-level.is-done').length === 2, 'finished levels are marked');

  // how to play
  [...document.querySelectorAll('.ag-header .ag-icon-btn')].find((b) => b.getAttribute('aria-label') === 'How to play').click();
  check(document.querySelectorAll('.ag-rules li').length === 4, 'How to play lists the rules');
  document.querySelector('.ag-panel .ag-btn').click();

  // last level's win panel
  probe.start(levels.length);
  const last = probe.answer();
  for (const i of last.order) f.drag(last.paths[i]);
  await wait(900);
  check(/tied them all/.test(document.querySelector('.ag-panel h2')?.textContent || ''), 'the last level has its own cheer');

  // only this game's saved key is written
  const keys = [];
  try { for (let k = 0; k < window.localStorage.length; k++) keys.push(window.localStorage.key(k)); } catch { /* no storage here */ }
  check(keys.every((k) => k === 'aisha-games:rainbow-ribbons' || k === 'aisha-games:muted'), 'writes only its own saved key: ' + keys.join(', '));

  console.log('behaviours: checked');
  window.close();
}

/** Someone who finished every level before more were added finds the next one open. */
async function olderSave() {
  const done = {};
  for (let n = 1; n <= 25; n++) done[n] = true;
  const window = await open('#dev', { unlocked: 25, done });
  await wait(50);
  const tiles = [...window.document.querySelectorAll('.rr-level')];
  check(tiles.length > 26 && tiles.slice(0, 25).every((t) => t.classList.contains('is-done')), 'the older save was read');
  check(tiles.length > 26 && !tiles[25].disabled, 'a save that ended at level 25 opens level 26');
  check(tiles.length > 26 && tiles[26].disabled, '...and level 27 stays locked');
  console.log('older save: checked');
  window.close();
}

(async () => {
  await olderSave();
  await playEveryLevel('neat finger', { gap: 1.5 });
  await playEveryLevel('fast finger (far-apart samples)', { gap: 6 });
  await playEveryLevel('shaky finger', { gap: 2, wobble: 0.9, random: rng(7) });
  await behaviours();
  console.log(failures ? `\n${failures} check(s) FAILED` : '\nall checks passed');
  process.exit(failures ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
