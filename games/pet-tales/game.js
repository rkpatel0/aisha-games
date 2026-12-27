/* ------------------------------------------------------------------
   Pet Tales 🐠
   A picture appears; spell its word. Every word finishes a sentence of
   a story about Aisha and her pet, and the finished story plays as a
   little cartoon. Rules live in spec.md; the story is in story.js.
------------------------------------------------------------------ */

(() => {
  const { el, delay } = AG.util;
  const { STORY, picture, scene, STAR_PATH } = AG.petTales;

  const page = document.querySelector('.pt-page');
  const stage = document.querySelector('.pt-stage');

  const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

  /* ---------------- the page ---------------- */

  const dots = el('div', { class: 'pt-dots', 'aria-hidden': 'true' });
  const card = el('div', { class: 'pt-card' });
  const sentence = el('p', { class: 'pt-sentence', role: 'status', 'aria-live': 'polite' });
  const hearButton = el('button', {
    class: 'ag-icon-btn pt-hear', type: 'button', title: 'Hear it again', 'aria-label': 'Hear it again',
    html: AG.shell.icons.sound,
    onClick: () => readPage(),
  });
  const slots = el('div', { class: 'pt-slots' });
  const keyboard = el('div', { class: 'pt-keys' });
  const bookText = el('p', { class: 'pt-book-text' });
  const movieButton = el('button', {
    class: 'ag-btn ag-btn--pink pt-movie-btn', type: 'button', text: 'Watch the story 🎬', hidden: '',
    onClick: () => playMovie(),
  });
  const book = el('div', { class: 'pt-book', hidden: '' }, [
    el('h2', { class: 'pt-book-title', text: STORY.title }),
    bookText,
  ]);

  stage.append(
    dots,
    el('div', { class: 'pt-top' }, [card, el('div', { class: 'pt-say' }, [sentence, hearButton])]),
    slots, keyboard, movieButton, book,
  );

  const keys = {};
  for (const row of KEY_ROWS) {
    keyboard.append(el('div', { class: 'pt-key-row' }, row.split('').map((letter) => {
      keys[letter] = el('button', {
        class: 'pt-key', type: 'button', text: letter,
        onClick: () => type(letter),
      });
      return keys[letter];
    })));
  }

  const state = { i: 0, pos: 0, misses: 0, locked: false, round: 0 };
  let finishedOnce = !!(AG.store.get('pet-tales', {}) || {}).finished;

  /* ---------------- sound and voice ---------------- */

  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  hearButton.hidden = !canSpeak;

  function hush() {
    try { speechSynthesis.cancel(); } catch { /* fine */ }
  }

  /** Read aloud. Resolves when the voice has finished (or after a pause if there is no voice). */
  function speak(text, quietMs = 0) {
    if (!canSpeak || AG.audio.muted) return delay(quietMs);
    return new Promise((resolve) => {
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      try {
        speechSynthesis.cancel();
        const say = new SpeechSynthesisUtterance(text);
        say.rate = 0.85;
        say.pitch = 1.1;
        say.onend = finish;
        say.onerror = finish;
        speechSynthesis.speak(say);
      } catch { /* no voice — the words are still on screen */ }
      // Never wait on a voice that does not answer.
      setTimeout(finish, Math.max(quietMs, 2500 + text.length * 110));
    });
  }

  const tidy = (text) => text.replace(/[A-Z]{2,}/g, (w) => w.toLowerCase());

  function readPage() {
    const p = STORY.pages[state.i];
    speak(tidy(p.text) + ' Spell ' + p.word.toLowerCase() + '.');
  }

  /** The "glowing" sound: a soft chord that swells and shimmers. */
  let audio = null;
  function glow() {
    if (AG.audio.muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const now = audio.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, k) => {
        [1, 1.006].forEach((detune) => { // two slightly different notes shimmer together
          const osc = audio.createOscillator();
          const amp = audio.createGain();
          const start = now + k * 0.08;
          osc.type = 'sine';
          osc.frequency.value = freq * detune;
          amp.gain.setValueAtTime(0.0001, start);
          amp.gain.exponentialRampToValueAtTime(0.045, start + 0.3);
          amp.gain.exponentialRampToValueAtTime(0.0001, start + 1.7);
          osc.connect(amp).connect(audio.destination);
          osc.start(start);
          osc.stop(start + 1.8);
        });
      });
    } catch { /* audio unavailable — the stars still show */ }
  }

  /* ---------------- stars from the middle ---------------- */

  function starBurst() {
    const layer = el('div', { class: 'pt-burst', 'aria-hidden': 'true' });
    const colors = ['#ffd23f', '#ffab1f', '#ff7eb6', '#ffffff', '#8b5cf6'];
    for (let k = 0; k < 26; k++) {
      const angle = (k / 26) * Math.PI * 2 + Math.random() * 0.3;
      const far = AG.util.randomBetween(22, 48);
      layer.append(el('i', {
        style: {
          '--pt-x': (Math.cos(angle) * far).toFixed(1) + 'vmin',
          '--pt-y': (Math.sin(angle) * far).toFixed(1) + 'vmin',
          '--pt-size': Math.round(AG.util.randomBetween(22, 54)) + 'px',
          animationDelay: (Math.random() * 0.15).toFixed(2) + 's',
        },
        html: '<svg viewBox="0 0 120 120"><path d="' + STAR_PATH + '" fill="' + AG.util.pick(colors) + '"/></svg>',
      }));
    }
    document.body.append(layer);
    setTimeout(() => layer.remove(), 1900);
  }

  /* ---------------- a page of the story ---------------- */

  /** The sentence with its word shown as a gap, or filled in once spelled. */
  function sentenceHTML(p, filled) {
    const word = filled
      ? '<b class="pt-word">' + p.word.toLowerCase() + '</b>'
      : '<span class="pt-gap">' + '_'.repeat(p.word.length) + '</span>';
    return p.text.replace(p.word, word);
  }

  function renderDots() {
    dots.replaceChildren(...STORY.pages.map((p, k) =>
      el('span', {
        class: 'pt-dot' + (k < state.i ? ' is-done' : '') + (k === state.i ? ' is-now' : ''),
        html: '<svg viewBox="0 0 120 120"><path d="' + STAR_PATH + '"/></svg>',
      })
    ));
  }

  function renderBook() {
    const done = STORY.pages.slice(0, state.i);
    book.hidden = !done.length;
    bookText.innerHTML = done.map((p) => sentenceHTML(p, true)).join(' ');
  }

  function showPage() {
    const p = STORY.pages[state.i];
    state.pos = 0;
    state.misses = 0;
    state.locked = false;

    card.innerHTML = picture(p.word.toLowerCase());
    AG.fx.animate(card, 'is-in', 500);
    sentence.innerHTML = sentenceHTML(p, false);
    slots.replaceChildren(...p.word.split('').map(() => el('span', { class: 'pt-slot' })));
    slots.children[0].classList.add('is-next');
    clearHint();
    renderDots();
    renderBook();
    readPage();
  }

  function newGame() {
    state.round += 1;
    state.i = 0;
    hush();
    movieButton.hidden = !finishedOnce;
    showPage();
  }

  function clearHint() {
    for (const letter of Object.keys(keys)) keys[letter].classList.remove('is-hint');
  }

  /* ---------------- writing the word ---------------- */

  function type(letter) {
    if (state.locked || document.querySelector('.ag-overlay, .pt-movie')) return;
    const p = STORY.pages[state.i];
    const slot = slots.children[state.pos];

    if (letter !== p.word[state.pos]) {
      // Not this one — a gentle wobble, and nothing is lost.
      AG.audio.play('miss');
      AG.fx.animate(slot, 'is-wobble', 450);
      AG.fx.animate(keys[letter], 'is-wobble', 450);
      state.misses += 1;
      if (state.misses >= 2) keys[p.word[state.pos]].classList.add('is-hint');
      return;
    }

    AG.audio.play('flip');
    slot.textContent = letter;
    slot.classList.remove('is-next');
    slot.classList.add('is-filled');
    AG.fx.animate(keys[letter], 'is-pressed', 300);
    clearHint();
    state.pos += 1;
    state.misses = 0;

    if (state.pos < p.word.length) slots.children[state.pos].classList.add('is-next');
    else wordDone();
  }

  async function wordDone() {
    const round = state.round;
    const p = STORY.pages[state.i];
    state.locked = true;

    starBurst();
    glow();
    slots.classList.add('is-glowing');
    sentence.innerHTML = sentenceHTML(p, true);
    AG.fx.animate(sentence, 'is-bumped', 500);

    await Promise.all([speak(tidy(p.text), 1800), delay(2000)]);
    if (round !== state.round) return;
    slots.classList.remove('is-glowing');

    state.i += 1;
    if (state.i < STORY.pages.length) { showPage(); return; }

    // The whole story is written.
    renderDots();
    renderBook();
    finishedOnce = true;
    AG.store.set('pet-tales', { finished: true });
    movieButton.hidden = false;
    AG.audio.play('win');
    AG.shell.overlay({
      title: 'You wrote a story! 📖',
      message: 'Now you can watch it.',
      actions: [{ label: 'Watch the story 🎬', variant: 'pink', onClick: () => playMovie() }],
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const letter = e.key.toUpperCase();
    if (letter.length === 1 && letter >= 'A' && letter <= 'Z') type(letter);
  });

  /* ---------------- the cartoon ---------------- */

  let movieRun = 0;

  function closeMovie() {
    movieRun += 1;
    hush();
    document.querySelector('.pt-movie')?.remove();
    document.querySelector('.ag-confetti')?.remove();
  }

  async function playMovie() {
    closeMovie();
    document.querySelector('.ag-overlay')?.remove();
    const run = movieRun;

    const screen = el('div', { class: 'pt-movie-screen', html: scene() });
    const caption = el('p', { class: 'pt-movie-caption' });
    const buttons = el('div', { class: 'pt-movie-buttons' });
    const layer = el('div', { class: 'pt-movie' }, [
      el('button', { class: 'ag-icon-btn pt-movie-close', type: 'button', title: 'Close', 'aria-label': 'Close', text: '✕', onClick: closeMovie }),
      screen, caption, buttons,
    ]);
    document.body.append(layer);

    const show = (flags, html) => {
      screen.className = 'pt-movie-screen ' + flags.map((f) => 'has-' + f).join(' ');
      caption.innerHTML = html;
      AG.fx.animate(caption, 'is-bumped', 500);
    };

    show([], '<b class="pt-word">' + STORY.title + '</b>');
    await Promise.all([speak(STORY.title, 1500), delay(2200)]);

    for (const p of STORY.pages) {
      if (run !== movieRun) return;
      show(p.flags, sentenceHTML(p, true));
      await Promise.all([speak(tidy(p.text), 3200), delay(4200)]);
      await delay(500);
    }
    if (run !== movieRun) return;

    caption.innerHTML = '<b class="pt-word">The End ⭐</b>';
    AG.audio.play('win');
    AG.fx.confetti();
    buttons.append(
      el('button', { class: 'ag-btn ag-btn--pink', type: 'button', text: 'Watch again 🎬', onClick: () => playMovie() }),
      el('button', { class: 'ag-btn ag-btn--green', type: 'button', text: 'Play again 🐠', onClick: () => { closeMovie(); newGame(); } }),
    );
  }

  /* ---------------- how to play ---------------- */

  function showRules() {
    hush();
    AG.shell.overlay({
      title: 'How to play 🐠',
      dismissable: true,
      body: el('ol', { class: 'ag-rules' }, [
        el('li', { text: 'Look at the picture and listen to the sentence.' }),
        el('li', { text: 'Write the word, one letter at a time. Tap the letters or use the keyboard.' }),
        el('li', { text: 'Every word adds a sentence to your story.' }),
        el('li', { text: 'Finish the story and watch it as a little movie!' }),
      ]),
      actions: [{ label: "Let's play!", variant: 'green' }],
    });
  }

  /* ---------------- boot ---------------- */

  const { node: headerNode } = AG.shell.header({
    mount: page,
    title: 'Pet Tales',
    emoji: '🐠',
    home: '../../index.html',
    buttons: [
      { icon: AG.shell.icons.help, label: 'How to play', color: 'var(--ag-purple)', onClick: showRules },
      {
        icon: AG.shell.icons.restart,
        label: 'New game',
        color: 'var(--ag-green)',
        onClick: () => {
          document.querySelector('.ag-overlay')?.remove();
          closeMovie();
          newGame();
        },
      },
    ],
  });

  page.prepend(headerNode);
  newGame();

  if (window.__AISHA_DEV || location.hash === '#dev') {
    window.__petTalesProbe = {
      state: () => Object.assign({ word: STORY.pages[Math.min(state.i, STORY.pages.length - 1)].word, pages: STORY.pages.length }, state),
      type,
      playMovie,
      movie: () => document.querySelector('.pt-movie-screen')?.className || null,
    };
  }
})();
