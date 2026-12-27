/* ------------------------------------------------------------------
   Truck Town — art. Every picture is an inline SVG string drawn here:
   chunky flat shapes with thick outlines, like a board book.
------------------------------------------------------------------ */
window.AG = window.AG || {};
AG.tt = AG.tt || {};

AG.tt.art = (() => {
  const INK = '#2d2a3e';
  const line = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const O = line(4);
  const O3 = line(3);

  /* ---------------- trucks (all face right, 120 × 84) ---------------- */

  const TRUCKS = [
    {
      id: 'fire', name: 'fire truck', color: '#ef4444', pitch: 185,
      body:
        `<path d="M14 26v8M66 26v8" fill="none" ${O}/>` +
        `<path d="M8 26h64M8 19h64M18 19v7M30 19v7M42 19v7M54 19v7M66 19v7" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/>` +
        `<path d="M8 26h64M8 19h64M18 19v7M30 19v7M42 19v7M54 19v7M66 19v7" fill="none" stroke="#e6e8f0" stroke-width="2.5" stroke-linecap="round"/>` +
        `<rect x="6" y="33" width="74" height="24" rx="6" fill="#ef4444" ${O}/>` +
        `<path d="M9 45h68" stroke="#fff" stroke-width="5"/>` +
        `<rect x="91" y="18" width="11" height="9" rx="3.5" fill="#3aa8ff" ${O3}/>`,
    },
    {
      id: 'dump', name: 'dump truck', color: '#ffc531', cab: '#ffab1f', pitch: 208,
      body:
        `<path d="M16 25q8-13 20-8q9-10 20-2q11-1 14 10z" fill="#a8774d" ${O}/>` +
        `<path d="M6 24h74l-7 33H15z" fill="#ffc531" ${O}/>` +
        `<path d="M30 27l3 27M54 27l-3 27" fill="none" stroke="#e09a12" stroke-width="3.5" stroke-linecap="round"/>`,
    },
    {
      id: 'garbage', name: 'garbage truck', color: '#2fc98a', pitch: 233,
      body:
        `<rect x="6" y="17" width="74" height="40" rx="10" fill="#2fc98a" ${O}/>` +
        `<path d="M24 21v32M43 21v32M62 21v32" fill="none" stroke="#1f9d6b" stroke-width="3.5" stroke-linecap="round"/>`,
    },
    {
      id: 'cement', name: 'cement mixer', color: '#ff8a3d', pitch: 262,
      body:
        `<rect x="6" y="46" width="74" height="11" rx="4" fill="#ff8a3d" ${O}/>` +
        `<g transform="rotate(-10 41 32)"><ellipse cx="41" cy="32" rx="34" ry="19" fill="#eef0f5" ${O}/>` +
        `<path d="M25 16q9 16 2 32M47 13q9 19 2 38" fill="none" stroke="#ff8a3d" stroke-width="5" stroke-linecap="round"/></g>`,
    },
    {
      id: 'tow', name: 'tow truck', color: '#3aa8ff', pitch: 311,
      body:
        `<path d="M20 14v20" fill="none" ${O3}/>` +
        `<path d="M20 34q0 9-7 6" fill="none" ${line(3.5)}/>` +
        `<path d="M58 44L20 14" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>` +
        `<path d="M58 44L20 14" fill="none" stroke="#ffc531" stroke-width="4" stroke-linecap="round"/>` +
        `<rect x="50" y="34" width="18" height="13" rx="4" fill="#1f7fd1" ${O3}/>` +
        `<rect x="6" y="44" width="74" height="13" rx="5" fill="#3aa8ff" ${O}/>`,
    },
    {
      id: 'icecream', name: 'ice cream truck', color: '#ff7eb6', pitch: 415,
      body:
        `<circle cx="42" cy="4" r="3" fill="#ef4444" ${line(2)}/>` +
        `<circle cx="42" cy="11" r="7.5" fill="#fff6dd" ${O3}/>` +
        `<path d="M35 14h14l-7 10z" fill="#f2b866" ${O3}/>` +
        `<rect x="6" y="21" width="74" height="36" rx="8" fill="#ff7eb6" ${O}/>` +
        `<path d="M9 30h68" stroke="#fff6dd" stroke-width="5"/>` +
        `<rect x="18" y="35" width="36" height="14" rx="5" fill="#fff6dd" ${O3}/>`,
    },
  ];

  const byId = {};
  TRUCKS.forEach((t) => { byId[t.id] = t; });

  const wheel = (x) =>
    `<circle cx="${x}" cy="68" r="11" fill="#3b3d4d" ${line(3.5)}/><circle cx="${x}" cy="68" r="4.5" fill="#d9dbe3"/>`;

  function truck(id) {
    const t = byId[id];
    return `<svg class="tt-truck-svg" viewBox="0 0 120 84" aria-hidden="true">${t.body}` +
      `<path d="M78 58V33q0-7 7-7h14q7 0 10 7l5 12v13z" fill="${t.cab || t.color}" ${O}/>` +
      `<path d="M87 32h11q4 0 6 4l4 9H87z" fill="#e3f6ff" ${O3}/>` +
      `<g class="tt-eyes"><circle cx="93" cy="39.5" r="2.7" fill="${INK}"/><circle cx="101.5" cy="39.5" r="2.7" fill="${INK}"/></g>` +
      `<path d="M91 48.5q5.5 4 11 0" fill="none" ${line(2.6)}/>` +
      `<rect x="5" y="54" width="110" height="9" rx="4.5" fill="#4a4d5e" ${line(3.5)}/>` +
      `<circle cx="113" cy="51" r="3" fill="#fff3a0" ${line(2)}/>` +
      wheel(28) + wheel(94) + `</svg>`;
  }

  /* ---------------- animals (one face generator, 26 recipes) ---------------- */

  const ANIMALS = {
    A: { name: 'Alligator', say: 'Chomp chomp!', act: 'snap', c: '#5fbf5a', bumps: true, eyeY: 31, jaw: true },
    V: { name: 'Vulture', say: 'Whoosh!', act: 'flap', c: '#f4a9a0', wings: '#575b78', collar: true, beak: '#ffc531' },
    I: { name: 'Iguana', say: 'Blep!', act: 'tongue', c: '#a3d955', c2: '#d5f0a0', spikes: '#5fb844', tongue: true, nose: '#4a9a36' },
    R: { name: 'Rabbit', say: 'Boing boing!', act: 'hop', c: '#fbf1e6', ears: 'long', earIn: '#ffb3cf', nose: '#ff7eb6', teeth: true },
    C: { name: 'Cat', say: 'Meow!', c: '#ffb04d', ears: 'pointy', earIn: '#ffd9a8', nose: '#ff7eb6', whiskers: true },
    D: { name: 'Dog', say: 'Woof!', c: '#d39a63', ears: 'floppy', earIn: '#8a5a35', patch: '#8a5a35', tongue: true },
    B: { name: 'Bear', say: 'Roar!', c: '#a9744a', ears: 'round', c2: '#e6c9a4' },
    E: { name: 'Elephant', say: 'Toot toot!', c: '#aab4c8', ears: 'big', earIn: '#f7b9c8', trunk: true },
    F: { name: 'Fox', say: 'Yip yip!', c: '#ff8a3d', ears: 'pointy', earIn: '#3b3d4d', c2: '#ffffff' },
    G: { name: 'Giraffe', say: 'Munch munch!', c: '#ffd166', ears: 'round', spots: '#c98d3a' },
    H: { name: 'Hippo', say: 'Splash!', c: '#b9a5d6', ears: 'round', c2: '#d9cdec' },
    J: { name: 'Jaguar', say: 'Grr!', c: '#f5b942', ears: 'round', spots: '#6b4a2a', whiskers: true },
    K: { name: 'Koala', say: 'Yawn!', c: '#aeb4bf', ears: 'big', earIn: '#ffffff', c2: '#c9ced8' },
    L: { name: 'Lion', say: 'Roar!', c: '#ffc857', mane: '#d97b2b', whiskers: true },
    M: { name: 'Monkey', say: 'Ooh ooh, ah ah!', c: '#9a6a45', ears: 'big', earIn: '#f1cfa5', c2: '#f1cfa5' },
    N: { name: 'Newt', say: 'Wiggle wiggle!', c: '#ff9a5c', spots: '#ffd23f', c2: '#ffc79e' },
    O: { name: 'Owl', say: 'Hoo hoo!', c: '#a87c54', ears: 'pointy', earIn: '#d9b48a', bigEyes: true, beak: '#ffb020' },
    P: { name: 'Pig', say: 'Oink!', c: '#ffb3c7', ears: 'pointy', earIn: '#ff8fae', c2: '#ff8fae', pig: true },
    Q: { name: 'Quail', say: 'Chirp chirp!', c: '#b9a08a', tuft: true, beak: '#ffb020' },
    S: { name: 'Sheep', say: 'Baa!', c: '#f6e3cf', mane: '#ffffff', ears: 'floppy', earIn: '#e0c3a5' },
    T: { name: 'Tiger', say: 'Grr!', c: '#ff9a3d', ears: 'round', stripes: INK, c2: '#ffffff', whiskers: true },
    U: { name: 'Unicorn', say: 'Neigh!', c: '#ffffff', ears: 'pointy', earIn: '#ffb3cf', horn: true, c2: '#ffe3f0', nose: '#ff7eb6' },
    W: { name: 'Wolf', say: 'Awoo!', c: '#9aa3b5', ears: 'pointy', earIn: '#d9dbe3', c2: '#ffffff' },
    X: { name: 'X-ray fish', say: 'Blub blub!', c: '#bfe9ff', fins: '#7fcbff', c2: '#e8f8ff', nose: '#7fcbff' },
    Y: { name: 'Yak', say: 'Moo!', c: '#7a5a44', ears: 'horns', c2: '#d9c3a5' },
    Z: { name: 'Zebra', say: 'Neigh!', c: '#ffffff', ears: 'pointy', earIn: '#d9dbe3', stripes: INK, c2: '#d9dbe3' },
  };

  function face(o) {
    const c = o.c;
    const c2 = o.c2 || '#fff6dd';
    const inner = o.earIn || c2;
    const ey = o.eyeY || 47;
    const er = o.bigEyes ? 10 : 7;
    let s = '';

    // --- behind the head ---
    if (o.wings) {
      s += `<ellipse class="tt-wing tt-wing-l" cx="14" cy="62" rx="14" ry="28" fill="${o.wings}" ${O}/>` +
           `<ellipse class="tt-wing tt-wing-r" cx="86" cy="62" rx="14" ry="28" fill="${o.wings}" ${O}/>`;
    }
    if (o.fins) {
      s += `<path d="M20 55L3 42v26z" fill="${o.fins}" ${O}/><path d="M80 55l17-13v26z" fill="${o.fins}" ${O}/>` +
           `<path d="M40 28l10-20 10 20z" fill="${o.fins}" ${O}/>`;
    }
    if (o.mane) {
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6;
        s += `<circle cx="${(50 + 34 * Math.cos(a)).toFixed(1)}" cy="${(54 + 32 * Math.sin(a)).toFixed(1)}" r="12" fill="${o.mane}" ${O}/>`;
      }
    }
    if (o.collar) {
      [28, 39, 50, 61, 72].forEach((x) => { s += `<circle cx="${x}" cy="85" r="9" fill="#ffffff" ${O3}/>`; });
    }
    if (o.spikes) s += `<path d="M26 34l6-16 7 11 6-15 6 14 7-14 6 14 6-10 4 16z" fill="${o.spikes}" ${O}/>`;
    if (o.horn) s += `<path d="M43 28L50-6l7 34z" fill="#ffd23f" ${O}/>`;
    if (o.tuft) s += `<path d="M48 26q-3-18 11-20q-5 9-3 20z" fill="${INK}" ${O3}/>`;
    if (o.bumps) s += `<circle cx="36" cy="31" r="12" fill="${c}" ${O}/><circle cx="64" cy="31" r="12" fill="${c}" ${O}/>`;

    // --- ears ---
    if (o.ears === 'round') {
      [24, 76].forEach((x) => { s += `<circle cx="${x}" cy="30" r="13" fill="${c}" ${O}/><circle cx="${x}" cy="30" r="6" fill="${inner}"/>`; });
    } else if (o.ears === 'big') {
      [16, 84].forEach((x) => { s += `<circle cx="${x}" cy="42" r="19" fill="${c}" ${O}/><circle cx="${x}" cy="42" r="10" fill="${inner}"/>`; });
    } else if (o.ears === 'pointy') {
      s += `<path d="M20 42L24 8l24 18z" fill="${c}" ${O}/><path d="M80 42L76 8L52 26z" fill="${c}" ${O}/>` +
           `<path d="M27 30l1-13 11 9z" fill="${inner}"/><path d="M73 30l-1-13-11 9z" fill="${inner}"/>`;
    } else if (o.ears === 'long') {
      s += `<g transform="rotate(-8 36 16)"><ellipse cx="36" cy="16" rx="9.5" ry="23" fill="${c}" ${O}/><ellipse cx="36" cy="17" rx="4" ry="15" fill="${inner}"/></g>` +
           `<g transform="rotate(8 64 16)"><ellipse cx="64" cy="16" rx="9.5" ry="23" fill="${c}" ${O}/><ellipse cx="64" cy="17" rx="4" ry="15" fill="${inner}"/></g>`;
    } else if (o.ears === 'floppy') {
      s += `<ellipse cx="17" cy="54" rx="10" ry="20" fill="${inner}" ${O} transform="rotate(12 17 54)"/>` +
           `<ellipse cx="83" cy="54" rx="10" ry="20" fill="${inner}" ${O} transform="rotate(-12 83 54)"/>`;
    } else if (o.ears === 'horns') {
      s += `<path d="M32 32q-16-5-15-24q9 7 22 12z" fill="#f3ead2" ${O}/><path d="M68 32q16-5 15-24q-9 7-22 12z" fill="#f3ead2" ${O}/>`;
    }

    // --- head and markings ---
    s += `<ellipse cx="50" cy="55" rx="33" ry="31" fill="${c}" ${O}/>`;
    if (o.patch) s += `<ellipse cx="63" cy="46" rx="12" ry="13" fill="${o.patch}"/>`;
    if (o.stripes) s += `<path d="M20 46l10 3M19 57h10M80 46l-10 3M81 57H71M44 26l2 9M56 26l-2 9" fill="none" stroke="${o.stripes}" stroke-width="4" stroke-linecap="round"/>`;
    if (o.spots) [[29, 40], [71, 38], [25, 60], [75, 62], [50, 31]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="4" fill="${o.spots}"/>`; });

    // --- eyes ---
    [38, 62].forEach((x) => {
      s += `<circle cx="${x}" cy="${ey}" r="${er}" fill="#fff" ${O3}/><circle cx="${x + 1}" cy="${ey + 1}" r="${er * 0.5}" fill="${INK}"/>`;
    });

    // --- nose and mouth ---
    if (o.jaw) {
      s += `<g class="tt-jaw"><rect x="18" y="56" width="64" height="32" rx="15" fill="${c}" ${O}/>` +
           `<circle cx="40" cy="64" r="2.2" fill="${INK}"/><circle cx="60" cy="64" r="2.2" fill="${INK}"/>` +
           `<path d="M30 74l4 7 4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7 4-7z" fill="#fff" ${line(2.5)}/>` +
           `<path d="M26 74h48" fill="none" ${O3}/></g>`;
    } else if (o.beak) {
      s += `<path d="M41 58h18l-9 16z" fill="${o.beak}" ${O}/>`;
    } else if (o.trunk) {
      s += `<path d="M48 60q-6 24 6 30q9 2 9-7" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>` +
           `<path d="M48 60q-6 24 6 30q9 2 9-7" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`;
    } else if (o.pig) {
      s += `<ellipse cx="50" cy="66" rx="15" ry="11" fill="${c2}" ${O3}/>` +
           `<ellipse cx="45" cy="66" rx="2.5" ry="4" fill="${INK}"/><ellipse cx="55" cy="66" rx="2.5" ry="4" fill="${INK}"/>`;
    } else {
      if (o.tongue) s += `<path class="tt-tongue" d="M45.5 73h9v8q-4.500 7-9 0z" fill="#ff7eb6" ${O3}/>`;
      if (o.teeth) s += `<rect x="45.500" y="73" width="9" height="9" rx="2" fill="#fff" ${O3}/>`;
      s += `<ellipse cx="50" cy="68" rx="15" ry="11" fill="${c2}" ${O3}/>` +
           `<ellipse cx="50" cy="62.5" rx="5" ry="3.5" fill="${o.nose || INK}"/>` +
           `<path d="M44 70q6 5 12 0" fill="none" ${line(2.6)}/>`;
    }
    if (o.whiskers) s += `<path d="M33 66l-15-3M33 70l-15 3M67 66l15-3M67 70l15 3" fill="none" ${line(2.2)}/>`;

    return `<svg class="tt-animal-svg" viewBox="-6 -10 112 112" aria-hidden="true">${s}</svg>`;
  }

  const animal = (letter) => face(ANIMALS[letter]);

  /* ---------------- props ---------------- */

  const STAR = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l5 11 12 1.500-9 8.300 2.500 12L20 29.500 9.500 35.800 12 23.800 3 15.500 15 14z" ${line(3)}/></svg>`;

  const HOUSE = `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect x="18" y="44" width="64" height="50" rx="6" fill="#fff6dd" ${O}/>` +
    `<path d="M6 48L50 10l44 38z" fill="#ef6f6c" ${O}/>` +
    `<path d="M36 94V68q0-14 14-14t14 14v26z" fill="#4a3b4f" ${O}/></svg>`;

  const garageBody =
    `<rect x="12" y="20" width="76" height="68" rx="12" fill="#ff8a5c" ${O}/>` +
    `<rect x="24" y="36" width="52" height="52" rx="6" fill="#ffd65a" ${O3}/>` +
    `<path d="M26 49h48M26 62h48M26 75h48" fill="none" stroke="#f2b830" stroke-width="3.5"/>`;

  const GARAGE = `<svg viewBox="0 0 100 100" aria-hidden="true">${garageBody}</svg>`;

  const nextIcon = (replay) => `<svg viewBox="0 0 100 100" aria-hidden="true">${garageBody}` +
    `<circle cx="72" cy="72" r="23" fill="#2fc98a" ${O}/>` +
    (replay
      ? `<path d="M83 73a11 11 0 1 1-4-9M80 55v9h-9" fill="none" stroke="#fff" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M60 72h22M73 62l10 10-10 10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`) +
    `</svg>`;

  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    rays += `M${(50 + 32 * Math.cos(a)).toFixed(1)} ${(50 + 32 * Math.sin(a)).toFixed(1)}L${(50 + 43 * Math.cos(a)).toFixed(1)} ${(50 + 43 * Math.sin(a)).toFixed(1)}`;
  }
  const SUN = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${rays}" fill="none" stroke="#ffab1f" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="50" cy="50" r="25" fill="#ffd23f" ${O}/>` +
    `<circle cx="42" cy="46" r="3" fill="${INK}"/><circle cx="58" cy="46" r="3" fill="${INK}"/>` +
    `<path d="M41 55q9 8 18 0" fill="none" ${O3}/></svg>`;

  const MOON = `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<path d="M60 16a35 35 0 1 0 24 52a29 29 0 0 1-24-52z" fill="#ece7ff" ${O}/>` +
    `<path d="M36 52q4 4 8 0M52 60q4 4 8 0" fill="none" ${O3}/>` +
    `<path d="M70 20h11l-11 11h11" fill="none" ${O3}/></svg>`;

  return { INK, TRUCKS, truck, ANIMALS, animal, STAR, HOUSE, GARAGE, nextIcon, SUN, MOON };
})();
