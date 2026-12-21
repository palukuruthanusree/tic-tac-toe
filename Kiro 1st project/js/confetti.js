/* =========================================================
   confetti.js — lightweight canvas confetti + particle bursts
   Usage:
     Confetti.rain(durationMs)   -> celebration rain
     Confetti.burst(x, y)        -> small burst at a point
   Runs its own full-screen canvas (#confettiCanvas / #fxCanvas).
   ========================================================= */

const Confetti = (() => {
  "use strict";

  const COLORS = ["#ec4899", "#f59e0b", "#10b981", "#0ea5e9", "#7c3aed", "#f43f5e", "#facc15"];
  const EMOJIS = ["🎉", "🏆", "⭐", "🎊", "✨"];

  function makeCanvas(id) {
    const cv = document.getElementById(id);
    if (!cv) return null;
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
    return cv;
  }

  const rainCanvas = () => makeCanvas("confettiCanvas");
  const fxCanvas = () => makeCanvas("fxCanvas");

  const particles = [];   // confetti rectangles & emojis
  const sparks = [];      // short-lived click bursts
  let rainUntil = 0;
  let raf = null;

  function resizeAll() {
    ["confettiCanvas", "fxCanvas"].forEach((id) => {
      const cv = document.getElementById(id);
      if (cv) { cv.width = window.innerWidth; cv.height = window.innerHeight; }
    });
  }
  window.addEventListener("resize", resizeAll);

  function spawnConfetti(count, fromTop) {
    for (let i = 0; i < count; i++) {
      const useEmoji = Math.random() < 0.18;
      particles.push({
        kind: useEmoji ? "emoji" : "rect",
        text: EMOJIS[(Math.random() * EMOJIS.length) | 0],
        color: COLORS[(Math.random() * COLORS.length) | 0],
        x: Math.random() * window.innerWidth,
        y: fromTop ? -30 - Math.random() * window.innerHeight * 0.3 : Math.random() * window.innerHeight * 0.4,
        w: 6 + Math.random() * 8,
        h: 10 + Math.random() * 10,
        vx: -1.6 + Math.random() * 3.2,
        vy: 2 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vr: -0.14 + Math.random() * 0.28,
        life: 1
      });
    }
  }

  function burst(x, y) {
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
      const speed = 2.4 + Math.random() * 3.2;
      sparks.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        size: 2.5 + Math.random() * 3,
        life: 1
      });
    }
    loop();
  }

  function loop() {
    if (raf) return;
    const step = () => {
      const raining = performance.now() < rainUntil;

      // Top-up the rain while celebrating.
      if (raining) spawnConfetti(7, true);

      const rc = rainCanvas();
      const fc = fxCanvas();
      const rctx = rc && rc.getContext("2d");
      const fctx = fc && fc.getContext("2d");
      if (rctx) rctx.clearRect(0, 0, rc.width, rc.height);
      if (fctx) fctx.clearRect(0, 0, fc.width, fc.height);

      // Confetti particles -> rain canvas
      if (rctx) {
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.03;
          p.rot += p.vr;
          rctx.save();
          rctx.translate(p.x, p.y);
          rctx.rotate(p.rot);
          if (p.kind === "emoji") {
            rctx.font = "22px serif";
            rctx.fillText(p.text, -11, 8);
          } else {
            rctx.fillStyle = p.color;
            rctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.6 + 0.4 * Math.abs(Math.sin(p.rot * 2))));
          }
          rctx.restore();
          if (p.y > window.innerHeight + 60) particles.splice(i, 1);
        }
      }

      // Sparks -> fx canvas
      if (fctx) {
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.12;
          s.life -= 0.035;
          fctx.globalAlpha = Math.max(0, s.life);
          fctx.fillStyle = s.color;
          fctx.beginPath();
          fctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
          fctx.fill();
          if (s.life <= 0) sparks.splice(i, 1);
        }
        fctx.globalAlpha = 1;
      }

      const busy = particles.length > 0 || sparks.length > 0 || raining;
      raf = busy ? requestAnimationFrame(step) : null;
    };
    raf = requestAnimationFrame(step);
  }

  return {
    /** Celebrate for the given duration in milliseconds. */
    rain(durationMs = 3500) {
      resizeAll();
      spawnConfetti(140, true);
      rainUntil = performance.now() + durationMs;
      loop();
    },
    burst(x, y) {
      resizeAll();
      burst(x, y);
    },
    stop() {
      rainUntil = 0;
      particles.length = 0;
      const rc = rainCanvas();
      if (rc) rc.getContext("2d").clearRect(0, 0, rc.width, rc.height);
    }
  };
})();
