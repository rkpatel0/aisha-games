/* ------------------------------------------------------------------
   Truck Town — Letter Roads. Each letter is a road; drive the truck
   along it with one finger. Rules live in spec.md.

   Letters are drawn on a 100 × 100 grid, (0,0) top left. A letter is a
   list of strokes; a stroke is a list of pieces (lines and arcs) that
   join end to end.
------------------------------------------------------------------ */
window.AG = window.AG || {};
AG.tt = AG.tt || {};

AG.tt.roads = (() => {
  const { el, delay } = AG.util;
  const { art, sound } = AG.tt;

  /* ---------------- letter shapes ---------------- */

  const line = (...n) => {
    const p = [];
    for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1]]);
    return p;
  };

  /** Part of an ellipse; angles in degrees, 0 = right, 90 = down. */
  const arc = (cx, cy, rx, ry, a0, a1) => {
    const p = [];
    const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 6));
    for (let i = 0; i <= steps; i++) {
      const a = (a0 + (a1 - a0) * i / steps) * Math.PI / 180;
      p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return p;
  };

  const LETTERS = {
    A: [[line(50, 10, 15, 90)], [line(50, 10, 85, 90)], [line(28, 60, 72, 60)]],
    B: [[line(25, 10, 25, 90)], [arc(25, 30, 45, 20, -90, 90)], [arc(25, 70, 50, 20, -90, 90)]],
    C: [[arc(51.5, 50, 36.5, 40, -38.7, -321.3)]],
    D: [[line(25, 10, 25, 90)], [arc(25, 50, 60, 40, -90, 90)]],
    E: [[line(25, 10, 25, 90)], [line(25, 10, 75, 10)], [line(25, 50, 65, 50)], [line(25, 90, 75, 90)]],
    F: [[line(25, 10, 25, 90)], [line(25, 10, 75, 10)], [line(25, 50, 65, 50)]],
    G: [[arc(51.5, 50, 36.5, 40, -38.7, -360)], [line(88, 50, 56, 50)]],
    H: [[line(20, 10, 20, 90)], [line(80, 10, 80, 90)], [line(20, 50, 80, 50)]],
    I: [[line(50, 10, 50, 90)], [line(30, 10, 70, 10)], [line(30, 90, 70, 90)]],
    J: [[line(65, 10, 65, 65), arc(42.5, 65, 22.5, 25, 0, 180)]],
    K: [[line(25, 10, 25, 90)], [line(78, 10, 25, 50)], [line(25, 50, 80, 90)]],
    L: [[line(25, 10, 25, 90, 78, 90)]],
    M: [[line(15, 10, 15, 90)], [line(15, 10, 50, 65, 85, 10)], [line(85, 10, 85, 90)]],
    N: [[line(20, 10, 20, 90)], [line(20, 10, 80, 90)], [line(80, 10, 80, 90)]],
    O: [[arc(50, 50, 36, 40, -90, -450)]],
    P: [[line(25, 10, 25, 90)], [arc(25, 30, 50, 20, -90, 90)]],
    Q: [[arc(50, 50, 36, 40, -90, -450)], [line(60, 66, 88, 92)]],
    R: [[line(25, 10, 25, 90)], [arc(25, 30, 50, 20, -90, 90)], [line(25, 50, 80, 90)]],
    S: [[arc(50, 30, 27, 20, -35, -270), arc(50, 70, 27, 20, -90, 145)]],
    T: [[line(50, 10, 50, 90)], [line(15, 10, 85, 10)]],
    U: [[line(20, 10, 20, 60), arc(50, 60, 30, 30, 180, 0), line(80, 60, 80, 10)]],
    V: [[line(15, 10, 50, 90, 85, 10)]],
    W: [[line(10, 10, 30, 90, 50, 30, 70, 90, 90, 10)]],
    X: [[line(20, 10, 80, 90)], [line(80, 10, 20, 90)]],
    Y: [[line(20, 10, 50, 50)], [line(80, 10, 50, 50, 50, 90)]],
    Z: [[line(20, 10, 80, 10, 20, 90, 80, 90)]],
  };

  // His name first, then C and D, then everything else.
  const ORDER = 'AVIRCDBEFGHJKLMNOPQSTUWXYZ'.split('');

  /** Turn a stroke's pieces into evenly spaced points we can measure along. */
  function build(pieces) {
    const raw = [].concat(...pieces);
    const cum = [0];
    for (let i = 1; i < raw.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    }
    const len = cum[cum.length - 1];
    const n = Math.max(1, Math.round(len));
    const sp = len / n;
    const pts = [];
    let j = 1;
    for (let i = 0; i <= n; i++) {
      const s = i * sp;
      while (j < raw.length - 1 && cum[j] < s) j++;
      const a = raw[j - 1];
      const b = raw[j];
      const f = Math.min(1, Math.max(0, (s - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1)));
      pts.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f });
    }
    const d = 'M' + raw.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    return { pts, n, sp, len, d };
  }

  function at(st, s) {
    const i = Math.min(st.n, Math.max(0, s / st.sp));
    const i0 = Math.min(st.n - 1, Math.floor(i));
    const f = i - i0;
    const a = st.pts[i0];
    const b = st.pts[i0 + 1];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }

  function roadSVG(strokes, rw, color, filled) {
    const layer = (cls, attrs) => strokes.map((s) => `<path class="${cls}" d="${s.d}" ${attrs(s)}/>`).join('');
    return `<svg class="tt-road-svg" viewBox="0 0 100 100" aria-hidden="true">` +
      layer('tt-road-edge', () => `stroke-width="${rw + 3.5}"`) +
      layer('tt-road-top', () => `stroke-width="${rw}"`) +
      layer('tt-road-dash', () => '') +
      layer('tt-road-fill', (s) => `stroke="${color}" stroke-dasharray="${s.len.toFixed(2)} ${(s.len + 20).toFixed(2)}"` +
        (filled ? '' : ` stroke-dashoffset="${s.len.toFixed(2)}" style="opacity:0"`)) +
      (filled ? '' :
        `<g class="tt-flag tt-flag-end"><path d="M0 0V-15" fill="none" stroke="${art.INK}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<rect x="0" y="-15" width="10" height="7" fill="#fff" stroke="${art.INK}" stroke-width="1.2"/>` +
        `<path d="M0-15h2.500v3.500H0zM5-15h2.500v3.500H5zM2.500-11.500H5V-8H2.500zM7.500-11.500H10V-8H7.500z" fill="${art.INK}"/></g>` +
        `<g class="tt-flag tt-flag-start"><path d="M0 0V-15" fill="none" stroke="${art.INK}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M0-15l10 3.500-10 3.500z" fill="#2fc98a" stroke="${art.INK}" stroke-width="1.2" stroke-linejoin="round"/></g>`) +
      `</svg>`;
  }

  /* ---------------- the screen ---------------- */

  const wrap = el('div', { class: 'tt-road-wrap' });
  const area = el('div', { class: 'tt-roads-area' }, [wrap]);
  const animal = el('span', { class: 'tt-animal' });
  const yard = el('div', { class: 'tt-yard' }, [el('span', { class: 'tt-house', html: art.HOUSE }), animal]);
  const strip = el('div', { class: 'tt-strip' });

  const makeTruck = (extra) => {
    const bob = el('span', { class: 'tt-truck-bob' });
    const node = el('div', { class: 'tt-truck ' + extra }, [el('span', { class: 'tt-truck-turn' }, [bob])]);
    node._bob = bob;
    node._dir = 1;
    return node;
  };
  const truck = makeTruck('is-mine');
  const ghost = makeTruck('is-ghost');
  ghost.hidden = true;

  const node = el('section', { class: 'tt-screen tt-roads', hidden: '' }, [
    el('div', { class: 'tt-roads-ground' }), area, yard, strip, ghost, truck,
  ]);

  const LEAD = 9;    // the truck is drawn this far (grid units) ahead of the finger
  const LOOK = 15;   // how far ahead on the road a finger may land — "just ahead" only

  let saved = AG.store.get('truck-town', null) || { idx: 0, lap: 0 };
  if (!(saved.idx >= 0 && saved.idx < ORDER.length)) saved = { idx: 0, lap: 0 };

  let active = false;
  let epoch = 0;
  let demoRun = 0;
  let idleTimer = null;
  let stopConfetti = null;
  let lastTouch = 0;
  let lastNudge = 0;
  let geom = { left: 0, top: 0, k: 1, rw: 18, tw: 92 };
  let cur = null;     // { L, truck, strokes }
  let state = null;   // { si, t, pid, busy, off, sparkAt, sparks }

  /* ---------------- layout and drawing ---------------- */

  function layout() {
    if (node.hidden) return;
    const size = Math.floor(Math.min(area.clientWidth - 8, area.clientHeight - 4));
    wrap.style.width = wrap.style.height = size + 'px';
    const nr = node.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    geom = {
      left: wr.left - nr.left,
      top: wr.top - nr.top,
      k: size / 100,
      // The road is at least 70 px wide however small the screen.
      rw: Math.ceil(Math.max(18, 7000 / size) * 10) / 10,
      tw: Math.max(80, Math.min(112, size * 0.25)),
    };
    truck.style.width = ghost.style.width = geom.tw + 'px';
    if (cur) draw();
  }

  function draw() {
    wrap.innerHTML = roadSVG(cur.strokes, geom.rw, cur.truck.color, false);
    const lastStroke = cur.strokes[cur.strokes.length - 1];
    const end = lastStroke.pts[lastStroke.n];
    wrap.querySelector('.tt-flag-end').setAttribute('transform', 'translate(' + (end.x + geom.rw * 0.3) + ' ' + end.y + ')');
    placeStartFlag();
    render(true);
  }

  function placeStartFlag() {
    const first = cur.strokes[state.si].pts[0];
    wrap.querySelector('.tt-flag-start').setAttribute('transform', 'translate(' + (first.x - geom.rw * 0.42) + ' ' + first.y + ')');
  }

  const truckS = () => {
    const st = cur.strokes[state.si];
    return Math.min(st.len, state.t + Math.min(LEAD, state.t));
  };

  function render(instant) {
    const fills = wrap.querySelectorAll('.tt-road-fill');
    cur.strokes.forEach((st, i) => {
      const t = i < state.si ? st.len : i === state.si ? state.t : 0;
      fills[i].style.opacity = t > 0 ? 1 : 0;
      fills[i].setAttribute('stroke-dashoffset', (st.len - t).toFixed(2));
    });
    if (state.parked) return;
    if (instant) jump(truck, () => place(truck, cur.strokes[state.si], truckS()));
    else place(truck, cur.strokes[state.si], truckS());
  }

  function moveTo(elm, x, y) {
    elm._x = x;
    elm._y = y;
    elm.style.transform = 'translate(' + (x - geom.tw / 2) + 'px,' + (y - geom.tw * 0.49) + 'px)';
  }

  function place(elm, st, s) {
    const p = at(st, s);
    const a = at(st, s - 1.5);
    const b = at(st, s + 1.5);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (dx > 0.4) elm._dir = 1; else if (dx < -0.4) elm._dir = -1;
    const tilt = Math.max(-26, Math.min(26, Math.atan2(dy, Math.abs(dx)) * 57.3));
    elm.style.setProperty('--tt-dir', elm._dir);
    elm.style.setProperty('--tt-tilt', tilt.toFixed(1) + 'deg');
    moveTo(elm, geom.left + p.x * geom.k, geom.top + p.y * geom.k);
  }

  /** Run a move with the truck's glide switched off. */
  function jump(elm, fn) {
    elm.style.transition = 'none';
    fn();
    void elm.offsetWidth;
    elm.style.transition = '';
  }

  function renderStrip() {
    const done = (i) => i !== saved.idx && (saved.lap > 0 || i < saved.idx);
    const from = Math.max(0, Math.min(saved.idx - 3, ORDER.length - 7));
    strip.replaceChildren(...ORDER.slice(from, from + 7).map((L, k) => {
      const i = from + k;
      return el('span', {
        class: 'tt-pip' + (done(i) ? ' is-done' : '') + (i === saved.idx ? ' is-now' : ''),
        html: done(i) ? art.animal(L) : '<b>' + L + '</b>',
      });
    }));
  }

  /* ---------------- a letter ---------------- */

  function loadLetter() {
    const my = ++epoch;
    cancelDemo();
    const L = ORDER[saved.idx];
    cur = { L, truck: art.TRUCKS[saved.idx % art.TRUCKS.length], strokes: LETTERS[L].map(build) };
    state = { si: 0, t: 0, pid: null, busy: false, off: false, parked: false, sparkAt: null, sparks: 0 };

    truck._bob.innerHTML = ghost._bob.innerHTML = art.truck(cur.truck.id);
    truck._dir = 1;
    animal.className = 'tt-animal';
    animal.dataset.act = art.ANIMALS[L].act || 'wiggle';
    animal.innerHTML = art.animal(L);

    renderStrip();
    layout();
    lastTouch = Date.now();
    setTimeout(() => { if (my === epoch && active) demo(); }, 700);
  }

  /* ---------------- the ghost truck demo ---------------- */

  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  function cancelDemo() {
    demoRun += 1;
    ghost.hidden = true;
  }

  async function demo() {
    if (!active || !state || state.busy || state.pid !== null) return;
    const my = ++demoRun;
    ghost.hidden = false;
    for (const st of cur.strokes) {
      let s = 0;
      let last = performance.now();
      place(ghost, st, 0);
      while (s < st.len) {
        const now = await frame();
        if (my !== demoRun) return;
        s = Math.min(st.len, s + Math.min(0.05, (now - last) / 1000) * 48);
        last = now;
        place(ghost, st, s);
      }
      await delay(260);
      if (my !== demoRun) return;
    }
    ghost.hidden = true;
    lastTouch = Date.now();
  }

  /* ---------------- driving ---------------- */

  const local = (e) => {
    const r = node.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function onDown(e) {
    // One finger only: a second touch (or a resting palm) is ignored.
    if (!e.isPrimary || !state || state.pid !== null) return;
    lastTouch = Date.now();
    cancelDemo();
    if (state.busy) return;
    const p = local(e);
    if (Math.hypot(p.x - truck._x, p.y - truck._y) > 90) { nudge(); return; }
    state.pid = e.pointerId;
    state.off = false;
    try { node.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    drive(p);
  }

  function onMove(e) {
    if (!state || e.pointerId !== state.pid) return;
    lastTouch = Date.now();
    if (!state.busy) drive(local(e));
  }

  function onUp(e) {
    // Lifting the finger keeps all progress — the truck just waits.
    if (state && e.pointerId === state.pid) state.pid = null;
  }

  /** A tap that isn't on the truck: it wiggles and toots so he can find it. */
  function nudge() {
    const now = Date.now();
    if (now - lastNudge < 1500) return;
    lastNudge = now;
    AG.fx.animate(truck._bob, 'is-honking', 500);
    sound.honk(cur.truck.pitch, { soft: true, beeps: 1 });
  }

  function drive(p) {
    const st = cur.strokes[state.si];
    const gx = (p.x - geom.left) / geom.k;
    const gy = (p.y - geom.top) / geom.k;

    // Nearest point on THIS stroke, between the truck and a little way ahead.
    // Never further, and never another stroke, so crossings can't steal him.
    const i0 = Math.floor(state.t / st.sp);
    const i1 = Math.min(st.n, Math.ceil((state.t + LOOK) / st.sp));
    let best = Infinity;
    let bi = i0;
    for (let i = i0; i <= i1; i++) {
      const d = (st.pts[i].x - gx) * (st.pts[i].x - gx) + (st.pts[i].y - gy) * (st.pts[i].y - gy);
      if (d < best) { best = d; bi = i; }
    }

    if (Math.sqrt(best) * geom.k > 55) { // ~50 px from the centre line, and a bit
      if (!state.off) slip();
      return;
    }
    state.off = false;

    const s = bi * st.sp;
    if (s <= state.t) return; // progress only ever goes forward
    state.t = s;
    render();
    trail();
    if (state.t >= st.len * 0.9) strokeDone();
  }

  function slip() {
    state.off = true;
    sound.oops();
    AG.fx.animate(truck._bob, 'is-looking', 900);
  }

  function trail() {
    const last = state.sparkAt;
    if (last && Math.hypot(truck._x - last.x, truck._y - last.y) < 16) return;
    state.sparkAt = { x: truck._x, y: truck._y };
    const spark = el('i', {
      class: 'tt-spark',
      style: {
        left: (truck._x + (Math.random() - 0.5) * 26) + 'px',
        top: (truck._y + 6 + (Math.random() - 0.5) * 22) + 'px',
        background: AG.util.pick(['#ffd23f', '#ffffff', '#ff7eb6', '#7fe3ff']),
      },
    });
    node.append(spark);
    setTimeout(() => spark.remove(), 750);
    state.sparks += 1;
    if (state.sparks % 4 === 0) sound.chime();
  }

  async function strokeDone() {
    const my = epoch;
    state.busy = true;
    state.t = cur.strokes[state.si].len;
    render();

    if (state.si === cur.strokes.length - 1) { letterDone(my); return; }

    await delay(280);
    if (my !== epoch) return;
    state.si += 1;
    state.t = 0;
    state.sparkAt = null;
    // His finger is probably still down, far from the new start: no "oops" for that.
    state.off = true;
    sound.boing();
    AG.fx.animate(truck._bob, 'is-hopping', 520);
    truck.style.transitionDuration = '0.48s';
    placeStartFlag();
    render();
    await delay(540);
    if (my !== epoch) return;
    truck.style.transitionDuration = '';
    state.busy = false;
    lastTouch = Date.now();
  }

  async function letterDone(my) {
    const info = art.ANIMALS[cur.L];
    state.pid = null;
    sound.honk(cur.truck.pitch);
    AG.fx.animate(truck._bob, 'is-honking', 500);
    await delay(650);
    if (my !== epoch) return;

    // Drive to the animal's house.
    const nr = node.getBoundingClientRect();
    const yr = yard.getBoundingClientRect();
    const tx = yr.left - nr.left - geom.tw * 0.3;
    const ty = yr.bottom - nr.top - geom.tw * 0.28;
    state.parked = true;
    truck._dir = tx >= truck._x ? 1 : -1;
    truck.style.setProperty('--tt-dir', truck._dir);
    truck.style.setProperty('--tt-tilt', '0deg');
    truck.style.transitionDuration = '1.1s';
    moveTo(truck, tx, ty);
    await delay(1150);
    if (my !== epoch) return;
    truck.style.transitionDuration = '';
    truck._dir = 1;
    truck.style.setProperty('--tt-dir', 1);

    // The animal pops out and does its thing.
    animal.classList.add('is-out');
    sound.star();
    sound.say(cur.L + '! ' + info.name + '! ' + info.say);
    await delay(450);
    if (my !== epoch) return;
    animal.classList.add('is-acting');
    await delay(2900);
    if (my !== epoch) return;

    const finished = cur.L;
    saved.idx += 1;
    if (saved.idx >= ORDER.length) { saved.idx = 0; saved.lap += 1; }
    AG.store.set('truck-town', saved);

    if (finished === 'R') {
      await nameParty(my);
      if (my !== epoch) return;
    }
    loadLetter();
  }

  /** A, V, I, R all together: "Avir! That's your name!" */
  async function nameParty(my) {
    const letters = 'AVIR'.split('');
    const box = el('div', { class: 'tt-name' }, letters.map((L, i) =>
      el('span', {
        class: 'tt-name-letter',
        style: { animationDelay: (i * 0.4) + 's' },
        html: roadSVG(LETTERS[L].map(build), 21, art.TRUCKS[i].color, true),
      })
    ));
    node.append(box);
    letters.forEach((L, i) => setTimeout(() => { if (my === epoch) sound.chime(); }, i * 400 + 150));
    await delay(1800);
    if (my !== epoch) return;
    sound.fanfare();
    sound.say("Avir! That's your name!");
    stopConfetti = AG.fx.confetti({ pieces: 110 });
    await delay(4600);
    if (my !== epoch) return;
    box.remove();
  }

  node.addEventListener('pointerdown', onDown);
  node.addEventListener('pointermove', onMove);
  node.addEventListener('pointerup', onUp);
  node.addEventListener('pointercancel', onUp);

  /* ---------------- screen hooks ---------------- */

  const api = {
    node,
    layout,

    enter() {
      active = true;
      loadLetter();
      // The demo replays when he hasn't touched anything for ~8 seconds.
      idleTimer = setInterval(() => {
        if (state && !state.busy && state.pid === null && ghost.hidden && Date.now() - lastTouch > 8000) demo();
      }, 1000);
    },

    leave() {
      active = false;
      epoch += 1;
      cancelDemo();
      clearInterval(idleTimer);
      if (stopConfetti) { stopConfetti(); stopConfetti = null; }
      node.querySelectorAll('.tt-name, .tt-spark').forEach((n) => n.remove());
      if (state) state.pid = null;
    },
  };

  // Debug seam so tests can drive a letter.
  api.probe = {
    state: () => state && { letter: cur.L, stroke: state.si, strokes: cur.strokes.length, t: state.t, busy: state.busy, off: state.off, saved: Object.assign({}, saved), demo: !ghost.hidden },
    /** Screen (client) coordinates of a point `s` units along stroke `si`. */
    point: (si, s) => {
      const p = at(cur.strokes[si], s);
      const r = node.getBoundingClientRect();
      return { x: r.left + geom.left + p.x * geom.k, y: r.top + geom.top + p.y * geom.k, len: cur.strokes[si].len };
    },
    geom: () => Object.assign({}, geom),
    letters: () => ORDER.map((L) => ({ L, strokes: LETTERS[L].map(build).map((s) => Math.round(s.len)) })),
    goto: (i) => { saved.idx = i; loadLetter(); },
  };

  return api;
})();
