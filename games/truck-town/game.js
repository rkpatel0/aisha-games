/* ------------------------------------------------------------------
   Truck Town 🚚 — the Garage (home screen) and the screen switcher.
   Rules live in spec.md. The two games are match.js and roads.js; all
   three screens share this one page so the audio unlocked by the first
   garage-door tap keeps working.
------------------------------------------------------------------ */

(() => {
  const { el } = AG.util;
  const { art, sound, match, roads } = AG.tt;

  const stage = document.querySelector('.tt-stage');

  /* ---------------- the Garage ---------------- */

  const bigDoor = (name, label, picture) => {
    const door = el('button', { class: 'tt-bigdoor', type: 'button', 'aria-label': label }, [
      el('span', { class: 'tt-bigdoor-pic tt-pic-' + name, html: picture }),
      el('span', { class: 'tt-rolldoor' }),
    ]);
    door.addEventListener('click', () => openDoor(door, name));
    return door;
  };

  const peek = (id) => '<span class="tt-peek">' + art.truck(id) + '</span>';

  const roadPicture =
    '<svg class="tt-pic-road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M70 -6C20 6 14 34 50 46S92 86 34 108" fill="none" stroke="' + art.INK + '" stroke-width="27" stroke-linecap="round"/>' +
    '<path d="M70 -6C20 6 14 34 50 46S92 86 34 108" fill="none" stroke="#6f7486" stroke-width="22" stroke-linecap="round"/>' +
    '<path d="M70 -6C20 6 14 34 50 46S92 86 34 108" fill="none" stroke="#ffe27a" stroke-width="2.500" stroke-dasharray="7 6"/>' +
    '</svg>' + peek('tow');

  const home = el('section', { class: 'tt-screen tt-home' }, [
    el('div', { class: 'tt-grass' }),
    el('div', { class: 'tt-depot' }, [
      el('div', { class: 'tt-sign', text: 'Truck Town' }),
      el('div', { class: 'tt-doors' }, [
        bigDoor('match', 'Truck Match', peek('dump') + peek('fire')),
        bigDoor('roads', 'Letter Roads', roadPicture),
      ]),
    ]),
  ]);

  let opening = false;

  function openDoor(door, name) {
    // This tap is the audio unlock: it must happen right here, in the handler.
    sound.unlock();
    if (opening) return;
    opening = true;
    door.classList.add('is-open');
    sound.door();
    sound.honk(name === 'match' ? 208 : 311, { at: 0.4 });
    setTimeout(() => {
      show(name);
      opening = false;
      door.classList.remove('is-open');
    }, 1150);
  }

  /* ---------------- the bar: home + the sun ---------------- */

  const homeBtn = el('button', {
    class: 'tt-btn', type: 'button', 'aria-label': 'garage', html: art.GARAGE, hidden: '',
    onClick: () => { sound.door(); show('home'); },
  });

  const sunBtn = el('button', {
    class: 'tt-btn tt-sun', type: 'button',
    onClick: () => {
      sound.unlock();
      sound.setMuted(!sound.muted);
      paintSun();
      if (!sound.muted) sound.star();
    },
  });

  function paintSun() {
    sunBtn.innerHTML = sound.muted ? art.MOON : art.SUN;
    sunBtn.classList.toggle('is-asleep', sound.muted);
    sunBtn.setAttribute('aria-label', sound.muted ? 'sound is off' : 'sound is on');
    sunBtn.setAttribute('aria-pressed', String(sound.muted));
  }

  /* ---------------- screens ---------------- */

  const screens = { home: { node: home }, match, roads };
  let current = 'home';

  function show(name) {
    const old = screens[current];
    if (old.leave) old.leave();
    sound.hush();
    document.querySelector('.ag-confetti')?.remove();
    current = name;
    for (const key of Object.keys(screens)) screens[key].node.hidden = key !== name;
    stage.dataset.screen = name;
    homeBtn.hidden = name === 'home';
    if (screens[name].enter) screens[name].enter();
  }

  function resize() {
    stage.style.setProperty('--tt-w', stage.clientWidth + 'px');
    match.layout();
    roads.layout();
  }

  /* ---------------- no scroll, no zoom, no text selection ---------------- */

  const stop = (e) => e.preventDefault();
  document.addEventListener('touchmove', stop, { passive: false });
  ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']
    .forEach((type) => document.addEventListener(type, stop));

  /* ---------------- boot ---------------- */

  stage.append(
    el('div', { class: 'tt-sky', 'aria-hidden': 'true' }, [el('i', { class: 'tt-cloud' }), el('i', { class: 'tt-cloud is-two' })]),
    home, match.node, roads.node,
    el('div', { class: 'tt-bar' }, [sunBtn, homeBtn]),
  );
  stage.dataset.screen = 'home';
  paintSun();
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 250));

  if (window.__AISHA_DEV || location.hash === '#dev') {
    window.__truckTownProbe = {
      show,
      screen: () => current,
      sound: () => sound.state,
      match: match.probe,
      roads: roads.probe,
    };
  }
})();
