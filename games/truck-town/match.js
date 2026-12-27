/* ------------------------------------------------------------------
   Truck Town — Truck Match. A parking lot of little garages; roll two
   doors up to find the matching trucks. Rules live in spec.md.
------------------------------------------------------------------ */
window.AG = window.AG || {};
AG.tt = AG.tt || {};

AG.tt.match = (() => {
  const { el, delay, shuffle } = AG.util;
  const { art, sound } = AG.tt;

  const LEVELS = [
    { pairs: 2, cols: 2, rows: 2 },
    { pairs: 3, cols: 2, rows: 3 },
    { pairs: 4, cols: 2, rows: 4 },
    { pairs: 6, cols: 3, rows: 4 },
  ];

  const stars = el('div', { class: 'tt-stars' });
  const lot = el('div', { class: 'tt-lot' });
  const node = el('section', { class: 'tt-screen tt-match', hidden: '' }, [stars, lot]);

  let level = 0;          // every visit starts at level 1
  let epoch = 0;          // bumped whenever a round is thrown away
  let stopConfetti = null;
  let state = null;

  /* ---------------- a round ---------------- */

  function newGame() {
    epoch += 1;
    cleanUp();
    const lv = LEVELS[level];
    const trucks = shuffle(art.TRUCKS).slice(0, lv.pairs);

    state = { first: null, locked: false, found: [], garages: [], slots: [] };

    stars.replaceChildren();
    for (let i = 0; i < lv.pairs; i++) {
      const slot = el('div', { class: 'tt-slot' }, [
        el('span', { class: 'tt-star', html: art.STAR }),
        el('span', { class: 'tt-slot-truck' }),
      ]);
      state.slots.push(slot);
      stars.append(slot);
    }

    lot.replaceChildren();
    shuffle(trucks.concat(trucks)).forEach((truck) => {
      const g = { truck, open: false, matched: false };
      g.truckEl = el('span', { class: 'tt-garage-truck', html: art.truck(truck.id) });
      g.el = el('button', {
        class: 'tt-garage',
        type: 'button',
        'aria-label': 'garage',
        onPointerdown: (e) => { if (e.isPrimary) tap(g); },
      }, [
        el('span', { class: 'tt-garage-in' }, [g.truckEl, el('span', { class: 'tt-garage-door' })]),
      ]);
      state.garages.push(g);
      lot.append(g.el);
    });

    layout();
  }

  function cleanUp() {
    if (stopConfetti) { stopConfetti(); stopConfetti = null; }
    node.querySelectorAll('.tt-fly, .tt-parade, .tt-next').forEach((n) => n.remove());
  }

  function layout() {
    if (node.hidden || !state) return;
    const lv = LEVELS[level];
    const gap = 12;
    const w = lot.clientWidth - 28;
    const h = lot.clientHeight - 28;
    const cw = Math.min((w - gap * (lv.cols - 1)) / lv.cols, 180);
    const ch = Math.min((h - gap * (lv.rows - 1)) / lv.rows, cw * 0.95, 170);
    lot.style.gridTemplateColumns = 'repeat(' + lv.cols + ', ' + Math.floor(cw) + 'px)';
    lot.style.gridAutoRows = Math.floor(ch) + 'px';
  }

  /* ---------------- taps ---------------- */

  function tap(g) {
    // Ignore taps while two doors are open or trucks are driving, and a second
    // tap on the door that is already up.
    if (!state || state.locked || g.open || g.matched) return;

    g.open = true;
    g.el.classList.add('is-open');
    sound.door();
    sound.honk(g.truck.pitch, { soft: true, at: 0.3, beeps: 1 });

    if (!state.first) { state.first = g; return; }

    const a = state.first;
    state.first = null;
    state.locked = true;
    if (a.truck === g.truck) matched(a, g);
    else missed(a, g);
  }

  async function missed(a, b) {
    const my = epoch;
    await delay(1500);
    if (my !== epoch) return;
    [a, b].forEach((g) => { g.open = false; g.el.classList.remove('is-open'); });
    sound.flip();
    await delay(350);
    if (my !== epoch) return;
    state.locked = false;
  }

  async function matched(a, b) {
    const my = epoch;
    const truck = a.truck;
    a.matched = b.matched = true;

    await delay(500);
    if (my !== epoch) return;
    sound.honk(truck.pitch);
    [a, b].forEach((g) => AG.fx.animate(g.truckEl, 'is-honking', 500));

    await delay(600);
    if (my !== epoch) return;
    const slot = state.slots[state.found.length];
    await Promise.all([fly(a, slot, 0), fly(b, slot, 220)]);
    if (my !== epoch) return;

    slot.querySelector('.tt-slot-truck').innerHTML = art.truck(truck.id);
    slot.classList.add('is-on');
    sound.star();
    state.found.push(truck);

    if (state.found.length === LEVELS[level].pairs) parade();
    else state.locked = false;
  }

  /** Drive a truck out of its garage, once around the lot, up to its star. */
  function fly(g, slot, wait) {
    const base = node.getBoundingClientRect();
    const centre = (r) => ({ x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 });
    const from = g.truckEl.getBoundingClientRect();
    const lotBox = lot.getBoundingClientRect();
    const slotBox = slot.querySelector('.tt-slot-truck').getBoundingClientRect();

    const p0 = centre(from);
    const mid = centre(lotBox);
    const to = centre(slotBox);
    const radius = Math.min(lotBox.width, lotBox.height) * 0.3;
    const a0 = Math.atan2(p0.y - mid.y, p0.x - mid.x);
    const ring = (a) => ({ x: mid.x + radius * Math.cos(a), y: mid.y + radius * Math.sin(a) });
    const mix = (p, q, f) => ({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f });
    const endScale = slotBox.width / from.width;

    const at = (u) => {
      if (u < 0.2) return Object.assign(mix(p0, ring(a0), u / 0.2), { s: 1 });
      if (u < 0.75) return Object.assign(ring(a0 + (u - 0.2) / 0.55 * Math.PI * 2), { s: 1.15 });
      const f = (u - 0.75) / 0.25;
      return Object.assign(mix(ring(a0), to, f), { s: 1.15 + (endScale - 1.15) * f });
    };

    const frames = [];
    let dir = 1;
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const p = at(i / steps);
      const q = at(Math.min(1, (i + 1) / steps));
      if (q.x - p.x > 0.5) dir = 1; else if (q.x - p.x < -0.5) dir = -1;
      frames.push({
        transform: 'translate(' + (p.x - from.width / 2) + 'px,' + (p.y - from.height / 2) + 'px) scale(' + p.s * dir + ',' + p.s + ')',
      });
    }

    const clone = el('span', { class: 'tt-fly', style: { width: from.width + 'px', transform: frames[0].transform }, html: art.truck(g.truck.id) });
    node.append(clone);
    g.el.classList.add('is-empty'); // the garage stays open and empty, in place

    const total = 2300;
    let finished = delay(total + wait + 80);
    try {
      const anim = clone.animate(frames, { duration: total, delay: wait, easing: 'ease-in-out', fill: 'both' });
      if (anim.finished) finished = Promise.race([anim.finished.catch(() => {}), finished]);
    } catch { /* no Web Animations — the truck just pops up at its star */ }
    return finished.then(() => clone.remove());
  }

  /* ---------------- the Truck Parade ---------------- */

  async function parade() {
    const my = epoch;
    state.locked = true;
    await delay(500);
    if (my !== epoch) return;

    sound.fanfare();
    sound.say('You did it, Avir! You found all the trucks!');
    stopConfetti = AG.fx.confetti({ pieces: 90 });

    const trucks = state.found;
    node.append(el('div', { class: 'tt-parade' }, trucks.map((t, i) =>
      el('span', { class: 'tt-parade-truck', style: { animationDelay: (i * 0.15) + 's' }, html: art.truck(t.id) })
    )));

    // One beep each, on the beat, then a "beep beep" from the last truck.
    const beat = 0.34;
    trucks.forEach((t, i) => sound.honk(t.pitch, { at: 1.6 + i * beat, beeps: 1 }));
    sound.honk(trucks[trucks.length - 1].pitch, { at: 1.6 + trucks.length * beat + 0.1 });

    await delay(1600 + trucks.length * beat * 1000 + 900);
    if (my !== epoch) return;

    const last = level === LEVELS.length - 1;
    node.append(el('button', {
      class: 'tt-next',
      type: 'button',
      'aria-label': last ? 'play again' : 'next level',
      html: art.nextIcon(last),
      onClick: () => {
        sound.door();
        level = Math.min(level + 1, LEVELS.length - 1);
        newGame();
      },
    }));
  }

  /* ---------------- screen hooks ---------------- */

  const api = {
    node,
    layout,
    enter() { newGame(); },
    leave() { epoch += 1; cleanUp(); state = null; },
  };

  // Debug seam so tests can drive a round.
  api.probe = {
    state: () => state && {
      level: level + 1,
      locked: state.locked,
      found: state.found.length,
      trucks: state.garages.map((g) => g.truck.id),
      open: state.garages.map((g) => g.open),
    },
    tap: (i) => tap(state.garages[i]),
    setLevel: (n) => { level = n - 1; newGame(); },
  };

  return api;
})();
