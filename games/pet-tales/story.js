/* ------------------------------------------------------------------
   Pet Tales — the story, its pictures, and the cartoon at the end.
   All art is original inline SVG. Each picture is drawn in a 120 × 120
   box so it can be shown on its own or placed into the cartoon scene.
------------------------------------------------------------------ */
window.AG = window.AG || {};

AG.petTales = (() => {
  const INK = '#3b2c4a';
  const O = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const O3 = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

  const STAR_PATH = 'M60 10l15 31 34 5-25 24 6 34-30-16-30 16 6-34L11 46l34-5z';

  const PARTS = {
    fish:
      `<path d="M84 60l28-24q-9 24 0 48z" fill="#ff8a3d" ${O}/>` +
      `<path d="M42 39q14-22 30-1z" fill="#ff8a3d" ${O}/>` +
      `<ellipse cx="54" cy="60" rx="36" ry="25" fill="#ffab3d" ${O}/>` +
      `<path d="M58 48q8 12 0 24M72 50q7 10 0 20" fill="none" stroke="#ff7a1f" stroke-width="3.500" stroke-linecap="round"/>` +
      `<circle cx="38" cy="53" r="7.500" fill="#fff" ${O3}/><circle cx="36.500" cy="54" r="3.500" fill="${INK}"/>` +
      `<path d="M26 67q6 6 13 1" fill="none" ${O3}/>`,

    sun:
      `<path d="M60 8v14M60 98v14M8 60h14M98 60h14M23 23l10 10M87 87l10 10M97 23L87 33M33 87L23 97" fill="none" stroke="#ffab1f" stroke-width="8" stroke-linecap="round"/>` +
      `<circle cx="60" cy="60" r="30" fill="#ffd23f" ${O}/>` +
      `<circle cx="50" cy="55" r="3.500" fill="${INK}"/><circle cx="70" cy="55" r="3.500" fill="${INK}"/>` +
      `<path d="M48 67q12 11 24 0" fill="none" ${O3}/>`,

    bowl:
      `<path d="M32 32Q8 60 26 92q34 22 68 0q18-32-6-60z" fill="#eaf7ff" ${O}/>` +
      `<path d="M19 58q20-8 41 0t41 0q2 20-7 34q-34 22-68 0q-9-14-7-34z" fill="#7fcbff"/>` +
      `<path d="M44 100q-6-18 2-30q4 10 0 30zM52 100q8-12 4-24q-8 8-4 24z" fill="#2fc98a" ${O3}/>` +
      `<circle cx="72" cy="98" r="5" fill="#b9a5d6" ${O3}/><circle cx="83" cy="95" r="4" fill="#ffb3c7" ${O3}/>` +
      `<path d="M32 32Q8 60 26 92q34 22 68 0q18-32-6-60" fill="none" ${O}/>` +
      `<ellipse cx="60" cy="32" rx="28" ry="6" fill="#f6fcff" ${O}/>` +
      `<path d="M28 52q-4 12 0 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,

    cat:
      `<path d="M84 96q26 2 22-24" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>` +
      `<path d="M84 96q26 2 22-24" fill="none" stroke="#9aa3b5" stroke-width="6" stroke-linecap="round"/>` +
      `<ellipse cx="60" cy="84" rx="27" ry="26" fill="#9aa3b5" ${O}/>` +
      `<ellipse cx="60" cy="92" rx="13" ry="15" fill="#fff"/>` +
      `<path d="M36 34l2-26 20 14zM84 34l-2-26-20 14z" fill="#9aa3b5" ${O}/>` +
      `<circle cx="60" cy="44" r="25" fill="#9aa3b5" ${O}/>` +
      `<circle cx="50" cy="41" r="4" fill="${INK}"/><circle cx="70" cy="41" r="4" fill="${INK}"/>` +
      `<path d="M56 50h8l-4 5z" fill="#ff7eb6" ${O3}/>` +
      `<path d="M54 58q6 5 12 0M44 50l-14-3M44 54l-14 3M76 50l14-3M76 54l14 3" fill="none" ${O3}/>`,

    bed:
      `<rect x="10" y="28" width="14" height="72" rx="6" fill="#b07a45" ${O}/>` +
      `<rect x="100" y="56" width="12" height="44" rx="5" fill="#b07a45" ${O}/>` +
      `<rect x="18" y="64" width="88" height="24" rx="6" fill="#fff" ${O}/>` +
      `<ellipse cx="38" cy="60" rx="15" ry="9" fill="#fff" ${O}/>` +
      `<path d="M50 56h52q6 0 6 6v22q0 6-6 6H50z" fill="#b98cf5" ${O}/>` +
      `<path d="M62 66l3 6 6 1-4.500 4 1 6-5.500-3-5.500 3 1-6-4.500-4 6-1z" fill="#ffd23f"/>` +
      `<path d="M84 62l2 4 4 .5-3 3 .7 4-3.700-2-3.700 2 .7-4-3-3 4-.5z" fill="#fff"/>`,

    moon:
      `<path d="M74 14a46 46 0 1 0 32 62a36 36 0 0 1-32-62z" fill="#ffe680" ${O}/>` +
      `<path d="M50 62q5 5 10 0" fill="none" ${O3}/><circle cx="46" cy="50" r="3" fill="${INK}"/>` +
      `<path d="M96 22l2.500 6 6 1-4.500 4 1 6-5-3-5 3 1-6-4.500-4 6-1z" fill="#fff" ${O3}/>`,

    bubble:
      `<circle cx="56" cy="62" r="40" fill="#bfe9ff" fill-opacity="0.55" stroke="#3aa8ff" stroke-width="4"/>` +
      `<path d="M32 50q6-16 22-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` +
      `<circle cx="78" cy="82" r="4" fill="#fff"/>` +
      `<circle cx="102" cy="26" r="10" fill="#bfe9ff" fill-opacity="0.55" stroke="#3aa8ff" stroke-width="3"/>` +
      `<circle cx="100" cy="100" r="6" fill="#bfe9ff" fill-opacity="0.55" stroke="#3aa8ff" stroke-width="3"/>`,

    star:
      `<path d="${STAR_PATH}" fill="#ffd23f" ${O}/>` +
      `<path d="M44 52q4-10 14-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  };

  const picture = (name) => `<svg viewBox="0 0 120 120" aria-hidden="true">${PARTS[name]}</svg>`;

  /* ---------------- the story ---------------- */

  // `text` is the whole sentence; the word to spell appears in it once, in capitals.
  const STORY = {
    title: 'Aisha and Sunny',
    pages: [
      { word: 'FISH', text: 'Aisha has a pet FISH.', flags: [] },
      { word: 'SUN', text: 'His name is Sunny, because he is gold like the SUN.', flags: ['sun'] },
      { word: 'BOWL', text: 'Sunny lives in a round glass BOWL.', flags: ['bowl'] },
      { word: 'CAT', text: 'Pepper the CAT loves to watch him swim.', flags: ['cat'] },
      { word: 'BED', text: 'One night, Aisha cannot sleep in her BED.', flags: ['cat', 'night'] },
      { word: 'MOON', text: 'Sunny jumps up high to show her the MOON.', flags: ['cat', 'night', 'jump', 'moon'] },
      { word: 'BUBBLE', text: 'Then he blows a shiny BUBBLE, just for her.', flags: ['cat', 'night', 'bubble'] },
      { word: 'STAR', text: 'Aisha gives Sunny a gold STAR, and they both fall asleep.', flags: ['cat', 'night', 'star', 'sleep'] },
    ],
  };

  /* ---------------- the cartoon scene (400 × 260) ---------------- */

  // Animated things are an outer <g class> (moved by CSS) around an inner <g transform>
  // (placed by SVG) — a CSS transform would replace an SVG transform on the same node.
  const put = (cls, transform, inner) => `<g class="${cls}"><g transform="${transform}">${inner}</g></g>`;

  const GIRL =
    `<path d="M22 86v20M38 86v20" fill="none" ${O}/>` +
    `<path d="M14 50L2 68M46 50l12 18" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M14 50L2 68M46 50l12 18" fill="none" stroke="#c98d5a" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M18 42h24l12 46H6z" fill="#b06cf0" ${O}/>` +
    `<circle cx="12" cy="14" r="9" fill="${INK}"/><circle cx="48" cy="14" r="9" fill="${INK}"/>` +
    `<circle cx="30" cy="24" r="20" fill="${INK}"/>` +
    `<circle cx="30" cy="27" r="16" fill="#c98d5a" ${O3}/>` +
    `<circle cx="24" cy="26" r="2.500" fill="${INK}"/><circle cx="36" cy="26" r="2.500" fill="${INK}"/>` +
    `<path d="M24 33q6 5 12 0" fill="none" ${O3}/>`;

  const SLEEPER =
    `<circle cx="0" cy="-3" r="15" fill="${INK}"/>` +
    `<circle cx="1" cy="0" r="12" fill="#c98d5a" ${O3}/>` +
    `<g class="pt-m-awake"><circle cx="-3" cy="-1" r="2.200" fill="${INK}"/><circle cx="6" cy="-1" r="2.200" fill="${INK}"/></g>` +
    `<g class="pt-m-asleep"><path d="M-6-1q3 3 6 0M3-1q3 3 6 0" fill="none" ${O3}/>` +
    `<text x="16" y="-16" font-size="15" font-weight="900" fill="#fff">z</text><text x="27" y="-27" font-size="11" font-weight="900" fill="#fff">z</text></g>` +
    `<path d="M-3 5q4 3 8 0" fill="none" ${O3}/>`;

  const scene = () =>
    `<svg class="pt-m-svg" viewBox="0 0 400 260" aria-hidden="true">` +
    `<rect class="pt-m-wall" width="400" height="260"/>` +
    `<rect class="pt-m-floor" y="216" width="400" height="44"/>` +
    // window
    `<rect class="pt-m-sky" x="26" y="22" width="100" height="88" rx="12"/>` +
    put('pt-m-sun', 'translate(42,32) scale(0.56)', PARTS.sun) +
    put('pt-m-moon', 'translate(44,34) scale(0.54)', PARTS.moon) +
    `<path d="M76 22v88M26 66h100" fill="none" stroke="#fff" stroke-width="5"/>` +
    `<rect x="26" y="22" width="100" height="88" rx="12" fill="none" stroke="#fff" stroke-width="8"/>` +
    `<rect x="26" y="22" width="100" height="88" rx="12" fill="none" ${O3}/>` +
    // bed, with Aisha in it at night
    `<g transform="translate(2,134)">${PARTS.bed}</g>` +
    put('pt-m-sleeper', 'translate(40,190)', SLEEPER) +
    // table, bowl and Sunny
    `<path d="M196 180v38M300 180v38" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>` +
    `<path d="M196 180v38M300 180v38" fill="none" stroke="#b07a45" stroke-width="5" stroke-linecap="round"/>` +
    `<rect x="178" y="170" width="140" height="12" rx="6" fill="#c98d5a" ${O}/>` +
    put('pt-m-bowl', 'translate(188,66)', PARTS.bowl) +
    `<g class="pt-m-jump">` + put('pt-m-swim', 'translate(228,122) scale(0.36)', PARTS.fish) + `</g>` +
    put('pt-m-star', 'translate(266,140) scale(0.2)', PARTS.star) +
    put('pt-m-bubble', 'translate(236,84) scale(0.26)', PARTS.bubble) +
    // Aisha by day, and Pepper the cat
    put('pt-m-girl', 'translate(122,112)', GIRL) +
    put('pt-m-cat', 'translate(306,134) scale(0.74)', PARTS.cat) +
    `</svg>`;

  return { STORY, picture, scene, STAR_PATH };
})();
