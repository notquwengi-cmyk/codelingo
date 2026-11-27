// Codelingo effects. Sound is synthesized live with Web Audio (no files): one key
// (C major pentatonic), one family of voices (wood tick, marimba, FM bell), each play
// slightly different. Visuals are CSS one-shots plus a small canvas particle sim.
// Respects prefers-reduced-motion and the Sound switch.
(() => {
  "use strict";
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // One-shots that have a reduced-motion version in styles.css.
  const FADES = new Set(["fx-enter", "fx-enter-back", "fx-enter-pop"]);
  const rand = (a, b) => a + Math.random() * (b - a);
  const cents = (c) => Math.pow(2, rand(-c, c) / 1200);

  // ---------- audio graph ----------
  let ctx = null, bus = null, verb = null, noiseBuf = null;
  let muted = localStorage.getItem("codelingo-sound") === "off";

  function audio() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // bus -> highpass (phones can't play lows) -> dip at 3 kHz (where ears are harshest)
      //     -> gentle compressor -> out
      bus = ctx.createGain(); bus.gain.value = 0.55;
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 130;
      const dip = ctx.createBiquadFilter(); dip.type = "peaking"; dip.frequency.value = 3000; dip.Q.value = 1; dip.gain.value = -4;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = 0.003; comp.release.value = 0.1;
      bus.connect(hp).connect(dip).connect(comp).connect(ctx.destination);

      // One white-noise buffer, reused by every transient.
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

      // A small generated room: decaying stereo noise, darkened, with 15 ms pre-delay.
      const len = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      const conv = ctx.createConvolver(); conv.buffer = ir;
      const pre = ctx.createDelay(0.1); pre.delayTime.value = 0.015;
      const dark = ctx.createBiquadFilter(); dark.type = "lowpass"; dark.frequency.value = 5000;
      verb = ctx.createGain(); verb.gain.value = 1;
      verb.connect(pre).connect(conv).connect(dark).connect(bus);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // An output strip for one voice: gain -> pan -> bus, plus a reverb send.
  function strip(c, { pan = 0, wet = 0 } = {}) {
    const g = c.createGain();
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    if (p) { p.pan.value = pan; g.connect(p).connect(bus); } else g.connect(bus);
    if (wet > 0) { const s = c.createGain(); s.gain.value = wet; g.connect(s).connect(verb); }
    return g;
  }
  // Click-free envelope: never jump, never ramp exponentially to zero.
  function env(param, t, peak, attack, decay) {
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(peak, t + attack);
    param.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function osc(c, type, freq, t, stop) {
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    o.start(t); o.stop(stop + 0.03); return o;
  }

  // A few ms of filtered noise: the mallet, the finger, the knock.
  function transient(c, t, { vol = 0.1, dur = 0.006, freq = 2500, type = "bandpass", q = 1.2, out }) {
    const src = c.createBufferSource(); src.buffer = noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq * cents(150); f.Q.value = q;
    const g = c.createGain(); env(g.gain, t, vol, 0.001, dur);
    src.connect(f).connect(g).connect(out || bus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  // Wood tick: a fast pitch-dropping sine plus an untuned partial. For taps and toggles.
  function wood(freq, at = 0, { vol = 0.1, pan = 0 } = {}) {
    const c = audio(); if (!c) return;
    const t = c.currentTime + at + rand(0, 0.004), f = freq * cents(25), v = vol * rand(0.85, 1.1);
    const out = strip(c, { pan });
    const g = c.createGain(); g.connect(out); env(g.gain, t, v, 0.001, 0.045);
    const o = osc(c, "sine", f * 1.5, t, t + 0.06); o.frequency.exponentialRampToValueAtTime(f, t + 0.015); o.connect(g);
    const g2 = c.createGain(); g2.connect(out); env(g2.gain, t, v * 0.3, 0.001, 0.015);
    osc(c, "sine", f * 2.76, t, t + 0.03).connect(g2);
    transient(c, t, { vol: v * 0.8, dur: 0.007, freq: 2500, out });
  }

  // Marimba: three modal partials (1, 4, 10) whose high end dies first, plus a mallet.
  function marimba(freq, at = 0, { vol = 0.2, pan = 0, wet = 0.12, decay = 0.35 } = {}) {
    const c = audio(); if (!c) return;
    const t = c.currentTime + at + rand(0, 0.003), v = vol * rand(0.88, 1.08);
    const out = strip(c, { pan, wet });
    [[1, 1, decay], [4, 0.22, decay * 0.26], [10, 0.05, decay * 0.09]].forEach(([m, a, d]) => {
      if (freq * m > 14000) return;
      const g = c.createGain(); g.connect(out); env(g.gain, t, v * a, 0.002, d);
      osc(c, "sine", freq * m, t, t + d).connect(g);
    });
    transient(c, t, { vol: v * 0.35, dur: 0.004, freq: 3000, out });
  }

  // FM bell: brightness (modulation index) falls faster than loudness.
  function bell(freq, at = 0, { vol = 0.1, dur = 1.2, ratio = 1.4, index = 6, pan = 0, wet = 0.2 } = {}) {
    const c = audio(); if (!c) return;
    const t = c.currentTime + at, v = vol * rand(0.9, 1.05), idx = index * rand(0.85, 1.15);
    const out = strip(c, { pan, wet });
    const car = osc(c, "sine", freq, t, t + dur), mod = osc(c, "sine", freq * ratio, t, t + dur);
    const mg = c.createGain();
    mg.gain.setValueAtTime(freq * idx, t);
    mg.gain.exponentialRampToValueAtTime(freq * 0.3, t + dur * 0.6);
    mod.connect(mg).connect(car.frequency);
    const g = c.createGain(); env(g.gain, t, v, 0.003, dur);
    car.connect(g).connect(out);
  }

  // Soft rounded note through a lowpass, for the "no" sounds. Optional downward bend.
  function knock(freq, at = 0, { vol = 0.14, decay = 0.14, bend = 0, cutoff = 1400 } = {}) {
    const c = audio(); if (!c) return;
    const t = c.currentTime + at, v = vol * rand(0.9, 1.05);
    const out = strip(c, { wet: 0.04 });
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cutoff * cents(80); lp.Q.value = 0.7;
    const g = c.createGain(); env(g.gain, t, v, 0.004, decay); g.connect(lp).connect(out);
    const o = osc(c, "triangle", freq, t, t + decay + 0.01);
    if (bend) o.frequency.exponentialRampToValueAtTime(freq * Math.pow(2, -bend / 1200), t + decay);
    o.connect(g);
    const g2 = c.createGain(); env(g2.gain, t, v * 0.2, 0.004, decay * 0.6); g2.connect(lp);
    osc(c, "sine", freq * 2, t, t + decay).connect(g2);
    transient(c, t, { vol: v * 0.5, dur: 0.006, freq: 800, type: "lowpass", q: 0.7, out });
  }

  // Frequent sounds stay quiet and never stack: one of each per 40 ms at most.
  const lastPlay = {};
  const gate = (name, ms = 40) => {
    const now = performance.now();
    if (now - (lastPlay[name] || 0) < ms) return false;
    lastPlay[name] = now; return true;
  };

  // C major pentatonic, the only pitches anything here uses.
  const P = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
  const C4 = 0, E4 = 2, G4 = 3, A4 = 4, C5 = 5, D5 = 6, E5 = 7, G5 = 8, A5 = 9, C6 = 10, E6 = 12, G6 = 13;

  const sfx = {
    tap() { if (gate("tap")) wood(1500, 0, { vol: 0.07 }); },
    select() { if (!gate("sel")) return; wood(1700, 0, { vol: 0.08 }); wood(1700 * 1.12, 0.035, { vol: 0.06 }); },
    unselect() { if (!gate("sel")) return; wood(1700, 0, { vol: 0.07 }); wood(1700 * 0.89, 0.035, { vol: 0.05 }); },
    learn() { marimba(P[G5], 0, { vol: 0.13, wet: 0.08, decay: 0.28 }); },

    // One motif, the same every time. Streaks are counted in days, not answers.
    correct() {
      const b = E5;
      marimba(P[b], 0, { vol: 0.2, pan: -0.08 });
      marimba(P[b + 3], 0.07, { vol: 0.22, pan: 0.08, decay: 0.42 });
      bell(P[b + 3], 0.07, { vol: 0.035, dur: 0.35, ratio: 3.5, index: 2.5, wet: 0.12 });
    },
    // Falling minor third, dull and short. Says "no", doesn't scold. Never louder than correct.
    wrong() {
      knock(P[D5], 0, { vol: 0.15 });
      knock(493.88, 0.09, { vol: 0.13, decay: 0.16, bend: 25 });
    },
    // Rarer than a wrong answer, so a little longer: the heart deflates.
    heart() {
      const c = audio(); if (!c) return;
      const t = c.currentTime;
      const out = strip(c, { wet: 0.1 });
      const lp = c.createBiquadFilter(); lp.type = "lowpass";
      lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(600, t + 0.4);
      lp.connect(out);
      [0, -7].forEach((d, k) => {
        const g = c.createGain(); env(g.gain, t, k ? 0.06 : 0.11, 0.008, 0.45); g.connect(lp);
        const o = osc(c, "triangle", P[A4] * Math.pow(2, d / 1200), t, t + 0.5);
        o.frequency.exponentialRampToValueAtTime(P[E4] * Math.pow(2, d / 1200), t + 0.35); o.connect(g);
      });
      const tg = c.createGain(); env(tg.gain, t, 0.18, 0.002, 0.12); tg.connect(out);
      const th = osc(c, "sine", 160, t, t + 0.14); th.frequency.exponentialRampToValueAtTime(70, t + 0.06); th.connect(tg);
    },
    // Breath of air as a lesson opens. Quiet; it's a door, not an event.
    whoosh() {
      const c = audio(); if (!c) return;
      const t = c.currentTime, dur = rand(0.22, 0.28);
      const src = c.createBufferSource(); src.buffer = noiseBuf;
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.9;
      f.frequency.setValueAtTime(rand(380, 450), t); f.frequency.exponentialRampToValueAtTime(rand(2000, 2600), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.07, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + dur + 0.02);
    },
    tick(i = 0) { if (gate("tick", 45)) wood(1300 + Math.min(i, 30) * 12, 0, { vol: 0.035 }); },
    unlock() {
      [G5, C6, E6].forEach((n, k) => marimba(P[n], k * 0.065, { vol: 0.13, pan: -0.2 + k * 0.2, wet: 0.18 }));
      bell(P[C6], 0.2, { vol: 0.05, dur: 0.9 });
    },
    // The rarest, loudest sound: an arpeggio that lands on a ringing bell.
    complete(perfect = false) {
      [C5, E5, G5, C6].forEach((n, k) => marimba(P[n], k * rand(0.075, 0.085), { vol: 0.22, pan: [-0.3, -0.1, 0.1, 0.3][k], wet: 0.22 }));
      bell(P[C6], 0.3, { vol: 0.12, dur: 1.8, ratio: 1.4, index: 8, wet: 0.25 });
      [P[C5], P[G5]].forEach((f, k) => {
        const c = audio(); if (!c) return;
        const t = c.currentTime + 0.3, out = strip(c, { pan: k ? 0.25 : -0.25, wet: 0.3 });
        [6, -6].forEach((d) => {
          const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.025, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
          osc(c, "sine", f * Math.pow(2, d / 1200), t, t + 1.5).connect(g); g.connect(out);
        });
      });
      if (perfect) bell(P[E6], 0.62, { vol: 0.06, dur: 1.1, ratio: 3.5, index: 3, pan: 0.3 });
    },
    // The flame catching: a low breath of filtered noise swelling up, then three marimba
    // notes climbing to a bell. Longer streaks end one step higher (capped), so day 30 and
    // day 2 aren't identical, but nothing here gets loud.
    streak(days = 1) {
      const c = audio(); if (!c) return;
      const t = c.currentTime + 0.02;
      const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.9;
      f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.32);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      src.connect(f).connect(g).connect(strip(c, { wet: 0.15 }));
      src.start(t, Math.random() * 0.5); src.stop(t + 0.6);
      const top = days >= 30 ? C6 : days >= 7 ? A5 : G5;
      [C5, E5, top].forEach((n, k) => marimba(P[n], 0.28 + k * rand(0.085, 0.095), { vol: 0.18, pan: -0.2 + k * 0.2, wet: 0.2 }));
      bell(P[top], 0.5, { vol: 0.07, dur: 1.2, ratio: 1.4, index: 5, wet: 0.25 });
    },
    goal() { [G5, C6].forEach((n, k) => bell(P[n] * 2, k * 0.11, { vol: 0.06, dur: 1, pan: k ? 0.3 : -0.3 })); },
    fail() { [G4, E4, C4].forEach((n, k) => knock(P[n], k * 0.17, { vol: 0.12, decay: 0.24, cutoff: 1100, bend: k === 2 ? 30 : 0 })); },
  };

  // ---------- visuals ----------
  const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  // Three brand colours, not a rainbow.
  const palette = () => [css("--clover-500", "#58cc02"), css("--sky-500", "#1cb0f6"), css("--sun-500", "#ffc800")];
  // Confetti made of the thing you're learning.
  const GLYPHS = ["{ }", ";", "( )", "</>", "=", "[ ]", "=>", "#"];

  let canvas = null, c2d = null, parts = [], raf = 0, lastT = 0;
  function layer() {
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "fx-layer";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      c2d = canvas.getContext("2d");
      const size = () => {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
        c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      size(); addEventListener("resize", size);
    }
    return c2d;
  }
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  function loop(now) {
    const g = c2d, dt = Math.min(0.033, (now - lastT) / 1000 || 0.016);
    lastT = now;
    g.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => now - p.born < p.life);
    for (const p of parts) {
      if (now < p.born) continue;
      const age = (now - p.born) / p.life, k = Math.pow(p.drag, dt * 60);
      p.vy += p.g * dt; p.vx *= k; p.vy *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const fade = age > 0.6 ? 1 - easeOut((age - 0.6) / 0.4) : 1;
      g.save();
      g.globalAlpha = fade;
      g.translate(p.x, p.y); g.rotate(p.rot);
      g.fillStyle = p.color;
      if (p.glyph) {
        g.font = `800 ${p.s}px ui-monospace, "Cascadia Code", Consolas, monospace`;
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(p.glyph, 0, 0);
      } else {
        const r = p.s / 2 * (0.4 + 0.6 * fade);
        g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    raf = parts.length ? requestAnimationFrame(loop) : 0;
    if (!parts.length) g.clearRect(0, 0, innerWidth, innerHeight);
  }
  function spawn(list) {
    if (reduced()) return;
    layer();
    parts.push(...list);
    if (parts.length > 300) parts.splice(0, parts.length - 300);
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
  }
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  const vfx = {
    // Code glyphs thrown up from an element, then falling. For the rare, big moments only.
    confetti(el, n = 60) {
      const [cx, cy] = el ? center(el) : [innerWidth / 2, innerHeight * 0.35];
      const cols = palette(), now = performance.now(), out = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + rand(-1.1, 1.1), sp = rand(420, 900);
        out.push({
          x: cx + rand(-20, 20), y: cy + rand(-10, 10), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          g: rand(1000, 1400), drag: 0.965, rot: rand(-0.6, 0.6), vr: rand(-4, 4),
          s: rand(14, 24), color: cols[Math.floor(Math.random() * cols.length)],
          glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)], born: now + rand(0, 90), life: rand(1300, 2200),
        });
      }
      spawn(out);
    },
    // A handful of sparks, biased upward. Not a perfect ring.
    spark(el, color, n = 8) {
      if (!el) return;
      const [cx, cy] = center(el), cols = color ? [color] : palette(), now = performance.now(), out = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + rand(-1.4, 1.4), sp = rand(160, 380);
        out.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 900, drag: 0.9, rot: 0, vr: 0,
          s: rand(5, 9), color: cols[i % cols.length], born: now + rand(0, 40), life: rand(380, 650) });
      }
      spawn(out);
    },
    // Restartable CSS one-shot. Under reduced motion only the screen entrances still run,
    // because styles.css turns them into a plain fade. Every other one-shot is skipped.
    play(el, cls) {
      if (!el || (reduced() && !FADES.has(cls))) return;
      el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
      el.addEventListener("animationend", () => el.classList.remove(cls), { once: true });
    },
    // Trauma shake (Eiserloh): offset = max * trauma^2 * smooth noise, decaying linearly.
    shake(el, trauma = 0.5, max = 10) {
      if (!el || reduced()) return;
      const ph = [rand(0, 9), rand(0, 9), rand(0, 9)];
      const noise = (t) => (Math.sin(t * 37 + ph[0]) + Math.sin(t * 53 + ph[1]) * 0.6 + Math.sin(t * 91 + ph[2]) * 0.3) / 1.9;
      const start = performance.now();
      const step = (now) => {
        const t = (now - start) / 1000, tr = Math.max(0, trauma - t * 2.2);
        el.style.transform = tr > 0 ? `translateX(${(max * tr * tr * noise(t)).toFixed(2)}px)` : "";
        if (tr > 0) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    countUp(el, to, { dur = 650, sound = true } = {}) {
      if (!el) return;
      if (reduced() || to <= 0) { el.textContent = to; return; }
      const start = performance.now(); let last = -1;
      const step = (now) => {
        const t = Math.min(1, (now - start) / dur), v = Math.round(to * easeOut(t));
        if (v !== last) { el.textContent = v; if (sound) sfx.tick(v); last = v; }
        if (t < 1) requestAnimationFrame(step);
        else vfx.play(el, "fx-settle");
      };
      requestAnimationFrame(step);
    },
  };

  window.FX = {
    sfx, vfx,
    get muted() { return muted; },
    setMuted(m) { muted = m; localStorage.setItem("codelingo-sound", m ? "off" : "on"); if (m && ctx) ctx.suspend(); },
  };
})();
