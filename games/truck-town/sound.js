/* ------------------------------------------------------------------
   Truck Town — sound. Everything is generated: Web Audio for effects,
   speechSynthesis for the voice. No audio files.

   The one rule that matters: unlock() must be called synchronously from
   a tap handler. It is the only place the AudioContext is created or
   resumed, and the only place speech is primed.
------------------------------------------------------------------ */
window.AG = window.AG || {};
AG.tt = AG.tt || {};

AG.tt.sound = (() => {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;

  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let voice = null;
  let speechPrimed = false;
  let lastUtterance = null; // held so Chrome doesn't garbage-collect it mid-sentence
  let lastOops = 0;

  const muted = () => AG.audio.muted;

  /* ---------------- unlock (tap handlers only) ---------------- */

  function unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!ctx) {
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = muted() ? 0 : 1;
          master.connect(ctx.destination);
        }
        if (ctx.state !== 'running') ctx.resume();
        // A near-silent blip in the same gesture is what actually unlocks iOS.
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();
        amp.gain.value = 0.0005;
        osc.connect(amp).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.04);
      }
    } catch { /* no audio — the games still make sense without it */ }

    try {
      if (synth && !speechPrimed) {
        speechPrimed = true;
        synth.speak(new SpeechSynthesisUtterance(''));
      }
    } catch { /* no speech — voice is only a bonus layer */ }
  }

  // iOS suspends the context when the page is backgrounded. Any later tap
  // (still a user gesture) wakes it up again.
  function rewake() {
    try { if (ctx && ctx.state !== 'running') ctx.resume(); } catch { /* ignore */ }
  }
  document.addEventListener('touchend', rewake, true);
  document.addEventListener('click', rewake, true);

  /* ---------------- voice ---------------- */

  function chooseVoice() {
    let all = [];
    try { all = synth.getVoices(); } catch { return; }
    if (!all.length) return; // not loaded yet — voiceschanged will call us again
    const english = all.filter((v) => /^en([-_]|$)/i.test(v.lang));
    const wanted = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Karen', 'Moira', 'Daniel'];
    voice = null;
    for (const name of wanted) {
      voice = english.find((v) => v.name.indexOf(name) === 0);
      if (voice) break;
    }
    voice = voice || english.find((v) => /en[-_]US/i.test(v.lang)) || english[0] || null;
  }

  if (synth) {
    chooseVoice();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', chooseVoice);
    else synth.onvoiceschanged = chooseVoice;
  }

  function say(text) {
    if (!synth || !speechPrimed || muted()) return;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'en-US'; }
      u.rate = 0.8;
      u.pitch = 1.15;
      lastUtterance = u;
      // Chrome drops an utterance spoken in the same tick as cancel().
      setTimeout(() => { if (!muted() && lastUtterance === u) synth.speak(u); }, 70);
    } catch { /* ignore */ }
  }

  /* ---------------- building blocks ---------------- */

  function tone({ type = 'sine', f, f2, at = 0, dur = 0.2, gain = 0.1, lowpass }) {
    if (!ctx || muted()) return;
    try {
      const t = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t);
      if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let out = osc;
      if (lowpass) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = lowpass;
        osc.connect(lp);
        out = lp;
      }
      out.connect(amp).connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    } catch { /* ignore */ }
  }

  function noise({ at = 0, dur = 0.25, gain = 0.06, from = 500, to = 2000, q = 1.2 }) {
    if (!ctx || muted()) return;
    try {
      if (!noiseBuffer) {
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const t = ctx.currentTime + at;
      const src = ctx.createBufferSource();
      const band = ctx.createBiquadFilter();
      const amp = ctx.createGain();
      src.buffer = noiseBuffer;
      band.type = 'bandpass';
      band.Q.value = q;
      band.frequency.setValueAtTime(from, t);
      band.frequency.exponentialRampToValueAtTime(to, t + dur);
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(gain, t + dur * 0.3);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(band).connect(amp).connect(master);
      src.start(t, Math.random() * 0.5);
      src.stop(t + dur + 0.05);
    } catch { /* ignore */ }
  }

  /* ---------------- the sounds ---------------- */

  /** Two-tone "beep beep". Lower pitch = bigger truck. */
  function honk(pitch, { soft = false, at = 0, beeps = 2 } = {}) {
    const gain = soft ? 0.03 : 0.065;
    for (let i = 0; i < beeps; i++) {
      const when = at + i * 0.2;
      tone({ type: 'square', f: pitch, f2: pitch * 0.92, at: when, dur: 0.15, gain, lowpass: 1500 });
      tone({ type: 'square', f: pitch * 1.26, f2: pitch * 1.16, at: when, dur: 0.15, gain: gain * 0.55, lowpass: 1500 });
    }
  }

  const NOTES = [1047, 1175, 1319, 1568, 1760];

  const api = {
    unlock,
    say,
    honk,

    /** Soft whoosh — a door rolling back down. */
    flip() { noise({ dur: 0.3, gain: 0.05, from: 1600, to: 400 }); },

    /** A door rolling up with a clatter. */
    door() {
      noise({ dur: 0.4, gain: 0.07, from: 300, to: 1500 });
      for (let i = 0; i < 6; i++) noise({ at: 0.03 + i * 0.055, dur: 0.035, gain: 0.05, from: 1900, to: 1700, q: 4 });
    },

    star() {
      [784, 988, 1175, 1568].forEach((f, i) => {
        tone({ f, at: i * 0.07, dur: 0.24, gain: 0.08 });
        tone({ type: 'triangle', f: f * 2, at: i * 0.07, dur: 0.16, gain: 0.025 });
      });
    },

    fanfare() {
      [[392, 0, 0.14], [523, 0.15, 0.14], [659, 0.3, 0.14], [784, 0.45, 0.3], [659, 0.78, 0.12], [784, 0.92, 0.55]]
        .forEach(([f, at, dur]) => {
          tone({ type: 'triangle', f, at, dur, gain: 0.12 });
          tone({ type: 'square', f: f / 2, at, dur, gain: 0.03, lowpass: 1200 });
        });
    },

    /** Gentle descending boop, plus "Oops, try again!" at most every few seconds. */
    oops() {
      tone({ f: 392, f2: 277, dur: 0.28, gain: 0.08 });
      const now = Date.now();
      if (now - lastOops > 4500) {
        lastOops = now;
        say('Oops, try again!');
      }
    },

    chime() { tone({ f: AG.util.pick(NOTES), dur: 0.3, gain: 0.035 }); },

    boing() {
      tone({ f: 220, f2: 520, dur: 0.16, gain: 0.08 });
      tone({ f: 520, f2: 330, at: 0.16, dur: 0.14, gain: 0.06 });
    },

    /** Stops everything; the flag itself lives in AG.audio so every game shares it. */
    setMuted(value) {
      AG.audio.setMuted(value);
      try { if (master) master.gain.value = value ? 0 : 1; } catch { /* ignore */ }
      try { if (value && synth) synth.cancel(); } catch { /* ignore */ }
    },

    hush() { try { if (synth) synth.cancel(); } catch { /* ignore */ } lastUtterance = null; },

    get muted() { return muted(); },
    get state() { return { ctx: ctx ? ctx.state : 'none', speech: !!synth, primed: speechPrimed, voice: voice ? voice.name : null }; },
  };

  return api;
})();
