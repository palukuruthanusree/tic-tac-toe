/* =========================================================
   sound.js — synthesized sound effects (no audio files needed)
   Used by the game for clicks, wins, draws and UI feedback.
   ========================================================= */

const SoundFX = (() => {
  "use strict";

  const KEY = "tictactoe-sound";
  let ctx = null;
  let enabled = localStorage.getItem(KEY) !== "off";

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  /** One short musical beep. */
  function tone({ freq = 440, start = 0, dur = 0.18, type = "sine", gain = 0.16, slideTo = null }) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + start;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** Tiny noise burst used inside the win fanfare. */
  function sparkle(start) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + start;
    const len = Math.floor(c.sampleRate * 0.25);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = 0.12;
    src.buffer = buf;
    src.connect(g).connect(c.destination);
    src.start(t0);
  }

  const library = {
    // Navigation / start buttons
    start() {
      [523.25, 659.25, 783.99].forEach((f, i) => tone({ freq: f, start: i * 0.09, dur: 0.16, type: "triangle", gain: 0.2 }));
    },
    // Placing a mark
    place(player) {
      const base = player === 1 ? 660 : 440;
      tone({ freq: base, slideTo: base * 1.5, dur: 0.14, type: "triangle", gain: 0.22 });
      tone({ freq: base * 2, start: 0.02, dur: 0.1, type: "sine", gain: 0.08 });
    },
    // Hover feedback (very quiet)
    hover() {
      tone({ freq: 880, dur: 0.05, type: "sine", gain: 0.05 });
    },
    // Victory fanfare followed by a crystal-glass chime toast
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => tone({ freq: f, start: i * 0.12, dur: 0.26, type: "triangle", gain: 0.2 }));
      sparkle(0.55);
      sparkle(0.75);
      tone({ freq: 523.25, start: 0.6, dur: 0.5, type: "sawtooth", gain: 0.05 });
      library.glass(0.85);
    },

    // Ringing crystal-glass clinks (used right after a win).
    // High, thin sines with a quick downward slide read as glass.
    glass(startAt = 0) {
      const clinks = [
        { freq: 4186, at: 0    },
        { freq: 3136, at: 0.10 },
        { freq: 2093, at: 0.20 },
        { freq: 4699, at: 0.30 },
        { freq: 3136, at: 0.45 }
      ];
      clinks.forEach(({ freq, at }) => {
        tone({ freq, start: startAt + at, dur: 0.45, type: "sine", gain: 0.14, slideTo: freq * 0.985 });
        tone({ freq: freq * 1.5, start: startAt + at + 0.01, dur: 0.22, type: "sine", gain: 0.05 });
      });
    },
    // Draw game
    draw() {
      tone({ freq: 440, dur: 0.22, type: "sine", gain: 0.18 });
      tone({ freq: 349.23, start: 0.2, dur: 0.3, type: "sine", gain: 0.18 });
    },
    // Error / invalid action
    error() {
      tone({ freq: 220, slideTo: 140, dur: 0.2, type: "square", gain: 0.1 });
    },
    // Reset / whoosh
    whoosh() {
      tone({ freq: 900, slideTo: 200, dur: 0.28, type: "sine", gain: 0.14 });
    }
  };

  return {
    play(name, ...args) {
      if (!enabled) return;
      const fn = library[name];
      if (fn) { try { fn(...args); } catch (_) { /* audio not ready */ } }
    },
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      localStorage.setItem(KEY, enabled ? "on" : "off");
      if (enabled) this.play("hover");
      return enabled;
    }
  };
})();
