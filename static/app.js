// Codelingo UI. Vanilla JS on Gumdrop components; the Rust server owns all state.
(() => {
  "use strict";
  const root = document.getElementById("app");
  const MAX_HEARTS = 5;

  // ---------- helpers ----------
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  async function api(path, body) {
    const sep = path.includes("?") ? "&" : "?";
    const opts = body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, date: today() }) } : {};
    const res = await fetch(body ? path : `${path}${sep}date=${today()}`, opts);
    const data = await res.json().catch(() => ({ error: "The server sent something unexpected." }));
    if (!res.ok || data.error) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  const S = "fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round'";
  const ICONS = {
    star: `<path d="M12 2.6l2.85 5.95 6.55.85-4.8 4.55 1.25 6.5L12 17.3l-5.85 3.15 1.25-6.5-4.8-4.55 6.55-.85z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>`,
    check: `<path d="M5 12.5l4.5 4.5L19 7.5" ${S} stroke-width="3.4"/>`,
    x: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" ${S} stroke-width="3.4"/>`,
    globe: `<circle cx="12" cy="12" r="8.6" ${S} stroke-width="2.2"/><path d="M3.6 12h16.8M12 3.4c2.6 2.6 3.6 5.5 3.6 8.6s-1 6-3.6 8.6c-2.6-2.6-3.6-5.5-3.6-8.6s1-6 3.6-8.6z" ${S} stroke-width="2.2"/>`,
    lock: `<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" ${S} stroke-width="2.6"/>`,
    flame: `<path d="M12 2.5c.8 3.2 4.8 5.6 4.8 10.6A4.8 4.8 0 0 1 12 21.5a4.8 4.8 0 0 1-4.8-4.8c0-2.4 1.3-3.9 2.3-5 .2 1.5.9 2.4 1.9 2.8-.6-3.6.1-6.5.6-9z" fill="currentColor"/>`,
    gem: `<path d="M7 4h10l4 5-9 11L3 9z" fill="currentColor"/><path d="M3 9h18M9 4l3 16 3-16" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-linejoin="round"/>`,
    heart: `<path d="M12 20.5s-8-4.9-8-10.6A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 8 2.7c0 5.7-8 10.6-8 10.6z" fill="currentColor"/>`,
    bolt: `<path d="M13.5 2.5L5 13.5h6l-1.5 8 8.5-11h-6z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>`,
    book: `<path d="M4 5.5c2.8-1.2 5.5-1.2 8 .8 2.5-2 5.2-2 8-.8v13c-2.8-1.2-5.5-1.2-8 .8-2.5-2-5.2-2-8-.8z" fill="currentColor"/><path d="M12 6.3v13" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/>`,
  };
  const icon = (name, size = 24, cls = "") =>
    `<svg class="gd-icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  const btn = (label, action, { variant = "", block = true, lg = false, disabled = false, primary = false, data = "" } = {}) =>
    `<button type="button" class="gd-btn ${variant ? "gd-btn--" + variant : ""} ${block ? "gd-btn--block" : ""} ${lg ? "gd-btn--lg" : ""}"
      data-action="${action}" ${primary ? "data-primary" : ""} ${disabled ? "disabled" : ""} ${data}><span class="gd-btn__label">${esc(label)}</span></button>`;

  const CHIP_ICON = { streak: "flame", xp: "bolt", gems: "gem", hearts: "heart" };
  const chip = (kind, value, label = "") =>
    `<span class="gd-chip gd-chip--${kind}" title="${esc(label || kind)}">${icon(CHIP_ICON[kind], 26)}<span>${esc(value)}</span>${label ? `<span class="gd-chip__label">${esc(label)}</span>` : ""}</span>`;

  const tile = (key, text, { selected = false, state = "", action = "pick", data = "", mono = false, sub = "" } = {}) =>
    `<button type="button" class="gd-tile ${selected ? "gd-tile--selected" : ""} ${state ? "gd-tile--" + state : ""}" aria-pressed="${selected}"
      data-action="${action}" ${data}><span class="gd-tile__key">${esc(key)}</span><span class="gd-tile__text ${mono ? "mono" : ""}">${esc(text)}${sub ? `<span class="tile-sub">${esc(sub)}</span>` : ""}</span></button>`;

  const progress = (frac, gold = false) =>
    `<div class="gd-progress ${gold ? "gd-progress--gold" : ""}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(frac * 100)}"><div class="gd-progress__fill" style="width:${Math.max(0, Math.min(1, frac)) * 100}%"></div></div>`;

  const C = 2 * Math.PI * 44;
  const node = (state, caption, action, data, frac = 0, nodeIcon = "star") => {
    const ic = state === "done" ? "check" : state === "locked" ? "lock" : nodeIcon;
    const ring = state === "active"
      ? `<div class="gd-node-ring"><svg viewBox="0 0 100 100" width="100" height="100" aria-hidden="true"><circle class="gd-node-ring__track" cx="50" cy="50" r="44"/><circle class="gd-node-ring__value" cx="50" cy="50" r="44" stroke-dasharray="${C * frac} ${C}" transform="rotate(-90 50 50)"/></svg>`
      : "";
    const cls = state === "active" ? "" : `gd-node--${state}`;
    const b = `<button type="button" class="gd-node ${cls}" data-action="${action}" ${data} ${state === "locked" ? "disabled" : ""} aria-label="${esc(caption)}">${icon(ic, 34)}</button>`;
    return `<div class="gd-node-wrap">${ring ? ring + b + "</div>" : b}<span class="gd-node__caption">${esc(caption)}</span></div>`;
  };

  const card = (title, body, leather = false) =>
    `<section class="gd-card ${leather ? "gd-card--leather" : ""}">${title ? `<h3 class="gd-card__title">${esc(title)}</h3>` : ""}<div class="gd-card__body">${body}</div></section>`;

  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // ---------- Tab, the mascot ----------
  // A code window with a tab on its corner, wrapped in braces like a block of code.
  // Its eyes are the same green text caret the app uses everywhere else.
  // Moods: idle, typing, right, wrong, party. Only the face and braces change.
  // `like this` in a prompt or hint marks exact code or output, so "prints I can code" can't be misread.
  const inlineCode = (s) => esc(s).replace(/`([^`]+)`/g, '<code class="ic">$1</code>');
  // In lessons, words from the glossary are underlined once per screen; tap for a meaning.
  let screenTerms = null;
  const say = (s) => (window.Learn && screenTerms ? Learn.mark(s, screenTerms) : inlineCode(s));

  const mascot = (mood = "idle", size = 72) => `
    <svg class="tab tab--${mood}" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="Tab, the Codelingo mascot">
      <rect class="tab__shadow" x="30" y="109" width="60" height="7" rx="3.5"/>
      <g class="tab__body">
        <path class="tab__arm tab__arm--l" d="M15 49q-6 0-6 6v6q0 6-6 7q6 1 6 7v6q0 6 6 6"/>
        <path class="tab__arm tab__arm--r" d="M105 49q6 0 6 6v6q0 6 6 7q-6 1-6 7v6q0 6-6 6"/>
        <rect class="tab__edge" x="18" y="34" width="84" height="72" rx="18"/>
        <rect class="tab__shell" x="24" y="16" width="36" height="28" rx="9"/>
        <rect class="tab__shell" x="18" y="28" width="84" height="72" rx="18"/>
        <rect class="tab__screen" x="28" y="40" width="64" height="50" rx="11"/>
        <g class="tab__eyes">
          <rect class="tab__eye" x="44" y="52" width="9" height="16" rx="2"/>
          <rect class="tab__eye" x="67" y="52" width="9" height="16" rx="2"/>
          <path class="tab__happy" d="M42 63l6.5-6.5 6.5 6.5M65 63l6.5-6.5 6.5 6.5"/>
        </g>
        <path class="tab__mouth tab__mouth--idle" d="M54 77q6 5 12 0"/>
        <path class="tab__mouth tab__mouth--typing" d="M56 79h8"/>
        <path class="tab__mouth tab__mouth--right" d="M50 75q10 10 20 0"/>
        <path class="tab__mouth tab__mouth--wrong" d="M57 80q6-3 11-1"/>
        <path class="tab__mouth tab__mouth--party" d="M50 74h20q0 11-10 11q-10 0-10-11z"/>
      </g>
    </svg>`;
  // Change the mood of the mascot already on screen, and give it a reaction to play.
  function tabMood(mood, move) {
    const el = root.querySelector(".tab");
    if (!el) return;
    el.setAttribute("class", `tab tab--${mood}`);
    if (move) vfx.play(el, move);
  }

  // ---------- checking typed answers ----------
  // Code is compared token by token, so spacing never matters. Nothing is run: the
  // answer has to match one of the versions the course knows is right, and the usual
  // near misses (quotes, capitals, a missing ;) get a sentence of their own.
  const TOK = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_]\w*|\d+(?:\.\d+)?|==|!=|<=|>=|=>|->|\+\+|--|\+=|-=|::|\.\.=?|&&|\|\||\S/g;
  const toks = (src) => {
    const out = [];
    for (const m of String(src).matchAll(TOK)) out.push({ t: m[0], at: m.index });
    return out;
  };
  // i += 1, i = i + 1 and ++i are all the same step as i++. Each token keeps where it
  // started in the source and how long it was, so a mistake can be pointed at.
  function canon(ts) {
    const t = ts.map((x) => x.t), out = [];
    const span = (a, b, ...toks) => toks.forEach((tk) => out.push({ t: tk, at: ts[a].at, len: ts[b].at + ts[b].t.length - ts[a].at }));
    const isId = (s) => /^[A-Za-z_]\w*$/.test(s || "");
    for (let k = 0; k < t.length; k++) {
      if (isId(t[k]) && t[k + 1] === "+=" && t[k + 2] === "1") { span(k, k + 2, t[k], "++"); k += 2; }
      else if (isId(t[k]) && t[k + 1] === "=" && t[k + 2] === t[k] && t[k + 3] === "+" && t[k + 4] === "1") { span(k, k + 4, t[k], "++"); k += 4; }
      else if (t[k] === "++" && isId(t[k + 1])) { span(k, k + 1, t[k + 1], "++"); k += 1; }
      else out.push({ t: t[k], at: ts[k].at, len: t[k].length });
    }
    return out;
  }
  const same = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
  const dq = (t) => (t.length > 1 && t[0] === "'" ? `"${t.slice(1, -1)}"` : t);
  // Languages where 'text' is a string just like "text".
  const SINGLE_OK = ["python", "javascript", "ruby", "lua"];
  const ASI = ["javascript"];

  // A comment the learner adds (# like this) shouldn't make right code wrong. Quotes are
  // respected, so "a # b" stays one string.
  function stripComments(src) {
    const c = A.course?.lang?.comment;
    if (!c) return src;
    return String(src).split("\n").map((line) => {
      let q = "";
      for (let k = 0; k < line.length; k++) {
        const ch = line[k];
        if (q) { if (ch === "\\") k++; else if (ch === q) q = ""; continue; }
        if (ch === '"' || ch === "'") { q = ch; continue; }
        if (line.startsWith(c, k)) return line.slice(0, k).replace(/\s+$/, "");
      }
      return line;
    }).join("\n");
  }

  function gradeWrite(e, input) {
    const lang = A.course?.lang?.id || "", name = langName();
    // Formula questions are worked out at random inputs instead of compared as text.
    if (e.formula) return window.Learn ? Learn.checkFormula(e.formula, input) : { ok: false, note: "The formula checker didn't load. Reload the app." };
    input = stripComments(input);
    const mine = canon(toks(input)), you = mine.map((x) => x.t);
    if (!you.length) return { ok: false };
    let best = null, bestAt = -1;
    for (const a of e.answers) {
      const want = canon(toks(a)).map((x) => x.t);
      if (same(you, want)) return { ok: true };
      let k = 0;
      while (k < you.length && k < want.length && you[k] === want[k]) k++;
      if (k > bestAt) { best = want; bestAt = k; }
    }
    const want = best;
    // Where it first goes wrong, as a character offset into what they typed.
    const at = bestAt < mine.length ? mine[bestAt].at : input.trimEnd().length;
    const len = bestAt < mine.length ? mine[bestAt].len : 0;
    const miss = { at, len, wanted: want[bestAt] || null };
    if (same(you.map(dq), want)) {
      return SINGLE_OK.includes(lang) || !A.langs.find((l) => l.id === lang)?.builtin
        ? { ok: true, note: `Single quotes work in ${name} too. This course writes text in double quotes.` }
        : { ok: false, near: true, miss, note: `In ${name}, text goes between double quotes: "like this".` };
    }
    if (same(you.map((t) => t.toLowerCase()), want.map((t) => t.toLowerCase()))) {
      return { ok: false, near: true, miss, note: `Capitals matter in code: ${want[bestAt]}, not ${you[bestAt]}.` };
    }
    if (want[want.length - 1] === ";" && same(you, want.slice(0, -1))) {
      return ASI.includes(lang)
        ? { ok: true, note: `${name} runs it without the ;, but most code you'll read ends the line with one.` }
        : { ok: false, near: true, miss, note: `Lines like this end with ; in ${name}.` };
    }
    if (you[you.length - 1] === ";" && same(you.slice(0, -1), want) && !/[{:]$|^(do|then)$/.test(want[want.length - 1])) {
      return { ok: true, note: `${name} doesn't need the ; at the end. It still runs with one.` };
    }
    const str = want.find((t) => t[0] === '"');
    if (str && !you.some((t) => t[0] === '"' || t[0] === "'") && input.includes(str.slice(1, -1).split(" ")[0])) {
      return { ok: false, near: true, miss, note: "Text needs quotes around it. Without them, the computer reads the words as names of variables." };
    }
    return { ok: false, miss };
  }

  function gradeType(e, input) {
    // Track questions: a number within a tolerance (the unit is optional), or G-code
    // compared word by word, so spacing, order and leading zeros don't matter.
    if (e.num != null) {
      const m = String(input).replace(/,/g, "").replace(/−/g, "-").match(/[+-]?(\d+\.?\d*|\.\d+)/);
      if (!m) return { ok: false };
      const v = Number(m[0]);
      if (Math.abs(v - e.num) <= (e.tol || 0) + 1e-9) return { ok: true };
      if (Math.abs(Math.abs(v) - Math.abs(e.num)) <= (e.tol || 0) + 1e-9) return { ok: false, near: true, note: "Right size, wrong sign." };
      return { ok: false };
    }
    if (e.gcode) {
      const nc = window.Engine?.kits?.cnc?.normCode;
      return { ok: !!nc && e.answers.some((a) => nc(a) === nc(input)) };
    }
    const norm = (s) => String(s).trim().replace(/\s+/g, " ");
    const want = norm(e.answers[0]), got = norm(input);
    if (got === want) return { ok: true };
    if (got.replace(/^["'](.*)["']$/, "$1") === want) {
      return { ok: false, near: true, note: "Right words, but leave the quotes off." };
    }
    if (got.toLowerCase().replace(/[.!]$/, "") === want.toLowerCase()) {
      return { ok: true, note: `Counted. The exact output is ${want}: capitals and punctuation are part of what gets printed.` };
    }
    return { ok: false };
  }

  // The learner's code with the first token that differs highlighted, or a gap where
  // something is missing.
  function markMiss(src, m) {
    src = String(src).replace(/\s+$/, "");
    if (!m) return esc(src);
    const a = esc(src.slice(0, m.at));
    if (m.len) return `${a}<mark class="miss">${esc(src.slice(m.at, m.at + m.len))}</mark>${esc(src.slice(m.at + m.len))}`;
    return `${a}<mark class="miss miss--gap" title="Something is missing here"></mark>${esc(src.slice(m.at))}`;
  }

  // ---------- app state ----------
  const A = {
    st: null,         // server progress
    langs: [],        // [{id,name,short,builtin}]
    course: null,     // {lang, units, done}
    view: "loading",
    ob: {},           // onboarding answers
    obStep: 0,
    lesson: null,     // the running exercise session
    err: "",
    building: false,
    catalog: null,    // {categories:[{id,name,short,roles}]}
    eng: null,        // {cat, role, project} for the open engine
  };

  const theme = localStorage.getItem("codelingo-theme");
  const sysDark = matchMedia("(prefers-color-scheme: dark)");
  document.documentElement.dataset.theme = theme || (sysDark.matches ? "dark" : "light");
  sysDark.addEventListener?.("change", (ev) => {
    if (localStorage.getItem("codelingo-theme")) return;
    document.documentElement.dataset.theme = ev.matches ? "dark" : "light";
    const t = root.querySelector('[data-action="theme"]'); if (t) t.checked = ev.matches;
  });

  // Effects live in fx.js; this stub keeps the app working if it fails to load.
  const FX = window.FX || { sfx: new Proxy({}, { get: () => () => {} }), vfx: new Proxy({}, { get: () => () => {} }), muted: true, setMuted() {} };
  const { sfx, vfx } = FX;
  let lastKey = "";
  const RESULT_VIEWS = ["done", "streak", "hearts", "placed", "error"];

  function render() {
    const v = VIEWS[A.view] || VIEWS.loading;
    closeDefinition();
    screenTerms = null;
    root.innerHTML = v();
    root.classList.toggle("app--wide", A.view === "engine");
    // The engine owns everything inside #eng, so a canvas and caret survive its own updates.
    if (A.view === "engine") mountEngine();
    // A new screen enters from where it came from: forward from the right, back (and home)
    // from the left, results grow in place. Re-renders of the same screen don't move.
    const key = A.view === "onboard" ? `ob${A.obStep}` : A.view === "track" ? `tr${A.trackStep}` : A.view === "lesson" ? `l${A.lesson?.step}` : A.view;
    if (key !== lastKey) {
      const cls = A.dir === "reveal" ? "fx-enter-rise" : A.dir === "back" || A.view === "path" ? "fx-enter-back" : RESULT_VIEWS.includes(A.view) ? "fx-enter-pop" : "fx-enter";
      root.querySelectorAll(".screen").forEach((s) => vfx.play(s, cls));
    }
    A.dir = "";
    lastKey = key;
    const focus = root.querySelector("[data-autofocus]");
    if (focus) {
      focus.focus();
      // Coming back to a half-typed answer puts the caret at the end, not the start.
      if (focus.setSelectionRange && focus.value) focus.setSelectionRange(focus.value.length, focus.value.length);
    }
    window.scrollTo({ top: A.view === "path" ? window.scrollY : 0 });
    presence();
  }

  // Discord status: two short lines for the screen you're on. The server merges
  // quick changes and does nothing when Discord isn't running or it's switched off.
  let lastPresence = "";
  function presence() {
    if (!A.st?.discord_ready || !A.st.discord) return;
    let learning = `Learning ${langName()}`;
    const L = A.lesson;
    let p;
    if (A.view === "lesson" && L) {
      const unit = L.track ? L.track.title : L.mode === "lesson" ? A.course?.units?.[L.unit]?.title : "";
      if (L.track) learning = `Role track: ${A.st.role}`;
      p = L.mode === "review" ? ["Practising", learning]
        : L.mode === "placement" ? ["Taking a placement check", learning]
        : [unit ? `Lesson: ${unit}` : "In a lesson", learning];
    } else if (A.view === "engine" && A.eng) {
      p = [`${catById(A.eng.cat)?.name || "Engine"}`, A.eng.project.role ? `Working as ${A.eng.project.role}` : "Picking a role"];
    } else if (A.view === "engines" || A.view === "roles") {
      p = ["Choosing an engine", learning];
    } else if (A.view === "onboard" || A.view === "track" || A.view === "loading") {
      p = ["Getting set up", "Codelingo"];
    } else {
      const s = A.st.streak;
      p = [learning, s ? `${s}-day streak` : `${A.st.xp} XP`];
    }
    const key = p.join("|");
    if (key === lastPresence) return;
    lastPresence = key;
    api("/api/presence", { details: p[0], state: p[1] }).catch(() => {});
  }
  const go = (view) => { A.view = view; A.err = ""; render(); };

  async function loadCourse(id) {
    A.course = await api(`/api/course?lang=${encodeURIComponent(id)}`);
  }

  // ---------- onboarding ----------
  const MOTIVES = [
    ["career", "For work"],
    ["switch", "To change careers"],
    ["school", "For school"],
    ["build", "To build something of my own"],
    ["fun", "Because it's fun"],
    ["think", "To get better at problem solving"],
  ];
  // A lesson is 10 XP and takes about five minutes, so the goal is stated in minutes.
  const GOALS = [10, 20, 30, 50];
  const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const lessonsFor = (xp) => { const n = Math.max(1, Math.round(xp / 10)); return n === 1 ? "one lesson" : `${WORDS[n] || n} lessons`; };
  const langName = () => A.course?.lang?.name || A.langs.find((l) => l.id === A.ob.lang)?.name || "your language";
  const FIELD_LEVELS = [
    ["none", "I'm new to it", "No work or study in it yet"],
    ["study", "I'm studying it", "At school, college or in an apprenticeship"],
    ["work", "I work in it", "To learn another role or fill gaps"],
  ];
  // The shape of every role track. No role lessons are written yet, so each unit is a
  // placeholder until its field's research stage fills it in.
  const TRACK = [
    ["Field basics", "What the field does and the words it uses"],
    ["Tools of the role", "The machines, software and documents you'll use"],
    ["Everyday tasks", "The work the role does most days"],
    ["Safety and quality", "The rules, standards and checks"],
    ["Role project", "One realistic job from start to finish"],
  ];
  // Fields with a kit (CNC, mechanical) have graded lessons for each role, inside the engine.
  const kitOf = (field) => (field && window.Engine?.kits?.[field]?.trackUnits ? Engine.kits[field] : null);
  const kitUnits = (field, role) => (role && kitOf(field)?.unitsFor ? kitOf(field).unitsFor(role).length : 0);
  // The playable track for the current role, or null for fields whose lessons aren't written yet.
  // Built once per role, so option order stays put between renders.
  let trackCache = null;
  function roleTrack(field = A.st?.field, role = A.st?.role) {
    const kit = kitOf(field);
    if (!kit || !role) return null;
    if (trackCache?.role !== role || trackCache?.field !== field) trackCache = { field, role, t: kit.trackUnits(role) };
    return trackCache.t;
  }

  async function loadCatalog() {
    if (A.catalog) return;
    const res = await fetch("/catalog.json");
    if (!res.ok) throw new Error("Couldn't load the list of fields.");
    A.catalog = await res.json();
  }

  function onboardFrame(step, total, body, footer, back = true) {
    return `<div class="screen">
      <div class="topbar">
        ${back ? `<button class="icon-btn" data-action="ob-back" aria-label="Go back"><svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" ${S} stroke-width="3"/></svg></button>` : ""}
        <div class="spacer">${progress(step / total)}</div>
        ${uiLangLink()}
      </div>
      ${body}
    </div>
    <div class="footer">${footer}</div>`;
  }

  // ---------- app language (spoken, not programming) ----------
  const I18N = window.I18N;
  const uiLangLink = () => I18N ? `<button class="link-btn ui-lang-link" data-action="ui-lang" data-no-tr aria-label="App language">${icon("globe", 18)} ${esc(I18N.native(I18N.lang) || I18N.name)}</button>` : "";
  function uiLangView() {
    const cur = I18N.lang, packs = new Set(A.st?.ui_packs || []), ai = !!A.st?.ai;
    const tiles = I18N.LANGS.map(([code, native, english]) => `<button type="button" class="gd-tile ui-lang ${cur === code ? "gd-tile--selected" : ""}" data-action="set-ui-lang" data-code="${code}" data-no-tr>
        <span class="gd-tile__text">${esc(native)}<span class="tile-sub">${esc(english)}${code !== "en" && packs.has(code) ? " · built in" : ""}</span></span></button>`).join("");
    const st = I18N.status;
    return `<div class="screen">
      <div class="topbar"><button class="icon-btn" data-action="ui-back" aria-label="Back">${icon("x", 26)}</button><div class="spacer"></div></div>
      <h1 class="t-title">App language</h1>
      <p class="t-body">The language Codelingo talks to you in. Code, numbers and units stay as they are.</p>
      ${ai ? `<p class="t-small">Words that aren't built in are translated by Claude the first time you see them, then kept on this computer.</p>`
        : `<p class="t-small">Without an API key, only the built-in words are translated and lessons stay in English. Start Codelingo with ANTHROPIC_API_KEY set to translate everything into any language.</p>`}
      ${st.error && cur !== "en" ? `<p class="t-small err" role="alert">${esc(st.error)}</p>` : ""}
      <div class="grid ui-langs">${tiles}</div>
      ${card("Another language", `
        <p class="t-small">Type any language by name. It's translated by Claude, so it needs the API key.</p>
        <form class="row" data-form="ui-lang" style="margin-top:var(--space-3)">
          <input class="field" name="name" maxlength="40" placeholder="e.g. Basque, Welsh, Tagalog" aria-label="Language name">
          <button class="gd-btn gd-btn--secondary" type="submit"><span class="gd-btn__label">Use it</span></button>
        </form>
        ${cur.startsWith("x-") ? `<p class="t-small" style="margin-top:var(--space-2)" data-no-tr>Now: ${esc(I18N.name)}</p>` : ""}`)}
      <p class="t-small">Translations are made by machine and nobody has checked them. If something reads wrong, switch back to English to see the original.</p>
    </div>`;
  }

  function langPicker(switching) {
    const tiles = A.langs.map((l) =>
      tile(l.short, l.name, { selected: A.ob.lang === l.id, action: "ob-lang", data: `data-id="${esc(l.id)}"`, sub: l.builtin ? "" : "Generated course" })).join("");
    return `
      <h1 class="t-title">${switching ? "Switch to a new language" : "Which programming language?"}</h1>
      ${switching ? "" : `<p class="t-body">Every course has a coding side. Pick a language to learn it in. Not sure? Start with Python. You can switch any time, and the field you pick next gets its own lessons either way.</p>`}
      <div class="grid">${tiles}</div>
      ${card("Any other language", `
        <p class="t-small">Type any language, from COBOL to Zig. Codelingo writes a full course for it.</p>
        <form class="row" data-form="build" style="margin-top:var(--space-3)">
          <input class="field" name="name" maxlength="40" placeholder="e.g. Haskell, Elixir, Dart" aria-label="Language name" ${A.building ? "disabled" : ""}>
          <button class="gd-btn gd-btn--secondary" type="submit" ${A.building ? "disabled" : ""}><span class="gd-btn__label">${A.building ? "Building your course…" : "Build course"}</span></button>
        </form>
        ${!A.st?.ai ? `<p class="t-small" style="margin-top:var(--space-2)">Needs the Claude API: start Codelingo with ANTHROPIC_API_KEY set.</p>` : ""}
        ${A.err ? `<p class="t-small err" role="alert" style="margin-top:var(--space-2)">${esc(A.err)}</p>` : ""}
      `)}`;
  }

  // Shared by onboarding and the "Change role" screen.
  function fieldPicker() {
    const tiles = A.catalog.categories.map((c) =>
      tile(c.short, c.name, { action: "ob-field", data: `data-id="${esc(c.id)}"`, selected: A.ob.field === c.id, sub: `${c.roles.length} roles` })).join("");
    return `
      <h1 class="t-title">Which field are you heading into?</h1>
      <p class="t-body">Pick the field you work in or want to work in. You'll choose a role in it next, and that role gets its own track of lessons.</p>
      <div class="eng-roles">${tiles}${tile("–", "Just coding for now", { action: "ob-field", data: `data-id=""`, selected: A.ob.field === "", sub: "Add a role track later" })}</div>`;
  }
  function rolePicker() {
    const c = catById(A.ob.field);
    const tiles = roleList(c).map((r, i) => {
      const n = kitUnits(c.id, r.name), about = kitOf(c.id)?.about?.(r.name) || r.desc || "";
      const sub = [about, n ? `${n} lessons ready` : ""].filter(Boolean).join(" · ");
      return tile(String(i + 1), r.name, { action: "ob-role", data: `data-i="${i}"`, selected: A.ob.role === r.name, sub });
    }).join("");
    const general = kitOf(c.id)?.general;
    return `
      <p class="t-small">${esc(c.name)}</p>
      <h1 class="t-title">Which role do you want to learn?</h1>
      <p class="t-body">A role is the job you're aiming for. Each one gets its own lessons. ${general ? `Not sure? Pick ${esc(general)}: it covers the field as a whole, and the others are its specialities. ` : ""}You can change it any time from the lessons screen.</p>
      <div class="eng-roles">${tiles}</div>`;
  }

  // Each step can skip itself; the progress bar counts only the steps you'll see.
  const noField = () => !A.ob.field;
  // "Industrial automation" reads "industrial automation" mid-sentence, but "CNC" stays.
  const midSentence = (s) => (s[1] && s[1] === s[1].toLowerCase() ? s[0].toLowerCase() + s.slice(1) : s);
  const obSteps = () => OB.map((_, i) => i).filter((i) => i > 0 && !OB[i].skip?.());
  const obFrame = (body, footer) => { const v = obSteps(); return onboardFrame(v.indexOf(A.obStep) + 1, v.length, body, footer); };
  const cont = (ok, label = "Continue") => btn(label, "ob-next", { disabled: !ok, primary: true });
  const OB = [
    { view: () => `<div class="screen center">
        <div class="hero-tab">${mascot("idle", 112)}</div>
        <pre class="code hero-code" aria-hidden="true"><span class="tok-f">print</span>(<span class="tok-s">"hello"</span>)
<span class="tok-out">hello</span>
<span class="caret"></span></pre>
        <h1 class="t-display">Codelingo</h1>
        <p class="t-body" style="max-width:340px">Five minutes a day of real code, in any language you can name, plus the work of the job you're after, from CNC machining to mechanical engineering.</p>
      </div>
      <div class="footer gd-stack" style="gap:var(--space-3)">
        ${btn("Get started", "ob-next", { lg: true, primary: true })}
      </div>` },
    { view: () => obFrame(langPicker(false), cont(A.ob.lang)) },
    { view: () => obFrame(fieldPicker(), cont(A.ob.field != null)) },
    { skip: noField, view: () => obFrame(rolePicker(), cont(A.ob.role)) },
    { skip: noField, view: () => obFrame(`
        <h1 class="t-title">How well do you know ${esc(midSentence(catById(A.ob.field).name))}?</h1>
        <div class="options">${FIELD_LEVELS.map(([id, t, s], i) => tile(i + 1, t, { selected: A.ob.field_level === id, action: "ob-set", data: `data-k="field_level" data-v="${id}"`, sub: s })).join("")}</div>`,
      cont(A.ob.field_level)) },
    { view: () => obFrame(`
        <h1 class="t-title">${A.ob.field ? "Why are you learning this?" : "Why are you learning to code?"}</h1>
        <div class="options">${MOTIVES.map(([id, t], i) => tile(i + 1, t, { selected: A.ob.motivation === id, action: "ob-set", data: `data-k="motivation" data-v="${id}"` })).join("")}</div>`,
      cont(A.ob.motivation)) },
    { view: () => obFrame(`
        <h1 class="t-title">How much do you know about coding?</h1>
        <div class="options">${[
          ["new", "I'm new to coding", "Start from the very first line"],
          ["other", "I know another language", "Skip ahead with a quick check"],
          ["some", `I know some ${langName()}`, "Take a placement check"],
        ].map(([id, t, s], i) => tile(i + 1, t, { selected: A.ob.experience === id, action: "ob-set", data: `data-k="experience" data-v="${id}"`, sub: s })).join("")}</div>`,
      cont(A.ob.experience)) },
    { view: () => obFrame(`
        <h1 class="t-title">How long each day?</h1>
        <p class="t-body">XP are points. A finished lesson gives you 10, so the goal below is a number of lessons a day.</p>
        <div class="options">${GOALS.map((xp, i) => tile(i + 1, `${xp / 2} minutes`, { selected: A.ob.goal === xp, action: "ob-set", data: `data-k="goal" data-v="${xp}"`, sub: `${xp} XP, ${lessonsFor(xp)}` })).join("")}</div>`,
      cont(A.ob.goal, "Set my goal")) },
    { view: () => {
      // Say exactly what happens, with the real numbers from the course and the scheduler.
      const u = A.course?.units?.[0];
      const ex = u ? u.exercises.filter((e) => e.kind === "learn").length : 0;
      const qs = u ? u.exercises.length - ex : 0;
      const has = (k) => !!u?.exercises.some((e) => e.kind === k);
      const typed = has("type") && has("write") ? " One asks you to type what the code prints, and the last one has you write a line of code yourself." : "";
      const first = A.ob.experience === "new"
        ? `<p class="t-body">You start with <strong>Start here</strong>: what code is, how quotes and comments work, and how lessons work. It takes about three minutes and costs no hearts. (Hearts are your lives: a wrong answer in a normal lesson costs one, and they refill every day.)</p>`
          + (u ? `<p class="t-body">Then <strong>${esc(u.title)}</strong>: ${ex} worked example${ex === 1 ? "" : "s"} in ${esc(langName())}, then ${qs} question${qs === 1 ? "" : "s"} on ${ex === 1 ? "it" : "them"}.${typed}</p>` : "")
        : `<p class="t-body">First, a placement check: one question per unit, and it stops at your first miss. You start wherever that is.</p>`;
      const n = kitUnits(A.ob.field, A.ob.role), beg = kitOf(A.ob.field)?.beginner;
      const basics = beg && A.ob.field_level === "none"
        ? `<p class="t-body">New to ${esc(midSentence(catById(A.ob.field).name))}? Start with <strong>Before you start</strong> on your lessons screen: ${beg.video ? `a ${esc(beg.length)} video and ` : ""}${WORDS[beg.titles.length] || beg.titles.length} short lessons that explain the basics from scratch, ${esc(beg.blurb || "including how to read a formula and what the units mean")}.</p>`
        : "";
      const track = A.ob.field
        ? `<p class="t-body">Your role track is <strong>${esc(A.ob.role)}</strong>. It sits on your lessons screen with ${TRACK.length} units. ${n ? `They open one after another, and the ${esc(kitOf(A.ob.field).name)}, a hands-on workspace, has ${esc(kitOf(A.ob.field).tool)}.` : "Its lessons aren't written yet, so the units stay locked until they are."}</p>`
        : "";
      return obFrame(`
        <h1 class="t-title">Here's the plan</h1>
        <div class="plan">
          ${first}
          ${basics}
          ${track}
          <p class="t-body">Miss a question and it comes back before the lesson ends. Get it right and it comes back tomorrow, then in three days, then further apart each time you remember it.</p>
          <p class="t-small">${A.ob.goal} XP a day is ${lessonsFor(A.ob.goal)}.</p>
        </div>`,
        A.ob.experience === "new"
          ? btn("Start here", "ob-finish", { primary: true, lg: true })
          : `<div class="gd-stack" style="gap:var(--space-3)">${btn("Take the placement check", "ob-place", { primary: true, lg: true })}${btn("Start from lesson 1", "ob-finish", { variant: "neutral" })}</div>`);
    } },
  ];
  // Moves through onboarding, stepping over the steps that skip themselves.
  const obMove = (d) => { let n = A.obStep + d; while (n > 0 && n < OB.length - 1 && OB[n].skip?.()) n += d; A.obStep = Math.max(0, Math.min(OB.length - 1, n)); };

  // The role track on the lessons screen. Its units are placeholders for now.
  function trackCard() {
    const st = A.st, c = catById(st.field);
    if (!c || !st.role) {
      return `<section class="gd-card track"><div class="gd-card__body">
        <p class="t-heading">Role track</p>
        <p class="t-small">Learn the work of one role in a field, such as CNC Machinist.</p>
        <div style="margin-top:var(--space-3)">${btn("Pick a role", "track", { variant: "secondary", block: false })}</div>
      </div></section>`;
    }
    const n = kitUnits(c.id, st.role);
    const t = roleTrack();
    const text = (title, sub) => `<span class="track-text"><span class="t-body">${title}</span><span class="t-small">${sub}</span></span>`;
    let units, note;
    if (t) {
      // Units open in order, like the course path: done, the next one, then locked.
      const done = new Set(st.courses?.[t.key]?.done || []);
      const next = TRACK.findIndex((_, i) => !done.has(i));
      // "I work in it": every unit is open, so learners can start where their gaps are.
      const allOpen = st.field_level === "work";
      units = TRACK.map(([title, sub], i) => {
        const state = done.has(i) ? "done" : i === next || allOpen ? "open" : "locked";
        const num = state === "done" ? icon("check", 18) : i + 1;
        const side = state === "done" ? `<span class="t-small">Done</span>` : state === "open" ? `<span class="gd-chip">${t.units[i].length} cards</span>` : "";
        return `<li><button type="button" class="track-unit is-${state}" data-action="track-lesson" data-u="${i}" ${state === "locked" ? "disabled" : ""}
          aria-label="${esc(title)}${state === "done" ? ", done" : state === "locked" ? ", locked" : ""}"><span class="track-num">${num}</span>${text(title, sub)}${side}</button></li>`;
      }).join("");
      const beg = kitOf(st.field).beginner, begDone = beg ? (st.courses?.[beg.key]?.done || []).length >= beg.titles.length : true;
      const lead = st.field_level === "work" ? `<p class="t-small">Every unit is open, so start where your gaps are.</p>`
        : st.field_level === "none" && !begDone && next === 0 ? `<p class="t-small">Do "Before you start" first if you can. Unit 1 assumes you know the basics.</p>` : "";
      note = lead + `<p class="t-small">${next < 0 ? "All five units done. Practice them again any time, or" : `Built from the ${esc(kitOf(st.field).research)} research and marked where it has gaps. For ${esc(kitOf(st.field).tool)},`} open the ${n} kit lessons.</p>
        <div style="margin-top:var(--space-2)">${btn("Open the " + kitOf(st.field).name, "track-kit", { variant: "secondary", block: false })}</div>`;
    } else {
      units = TRACK.map(([title, sub], i) => `<li class="track-unit"><span class="track-num">${i + 1}</span>${text(title, sub)}<span class="gd-chip">Coming soon</span></li>`).join("");
      note = `<p class="t-small">These units are still to be written. They unlock as lessons for this role are added.</p>`;
    }
    const card = `<section class="gd-card track"><div class="gd-card__body">
      <div class="goal-row"><div class="spacer"><p class="t-small">Role track · ${esc(c.name)}</p><p class="t-heading">${esc(st.role)}</p></div>
        <button class="link-btn" data-action="track">Change</button></div>
      <ol class="track-units">${units}</ol>
      ${note}
    </div></section>`;
    // New learners get "Before you start" open above the track; students get it folded above;
    // people who work in the field get it folded below.
    const b = t ? beginCard() : "";
    return st.field_level === "work" ? card + b : b + card;
  }

  // "Before you start": the field's intro video and beginner units, for fields whose kit has them.
  function beginCard() {
    const st = A.st, beg = kitOf(st.field)?.beginner;
    if (!beg) return "";
    const done = new Set(st.courses?.[beg.key]?.done || []);
    const allDone = done.size >= beg.titles.length;
    const open = A.begOpen ?? (st.field_level === "none" && !allDone);
    if (!open) {
      return `<section class="gd-card begin"><div class="gd-card__body"><div class="goal-row">
        <div class="spacer"><p class="t-small">Before you start${allDone ? " · Done" : ""}</p><p class="t-body">The basics from scratch: ${beg.video ? `a ${esc(beg.length)} video and ` : ""}${WORDS[beg.titles.length] || beg.titles.length} short lessons</p></div>
        <button class="link-btn" data-action="begin-toggle">Show</button></div></div></section>`;
    }
    const next = beg.titles.findIndex((_, i) => !done.has(i));
    const units = beg.titles.map(([title, sub], i) => {
      const state = done.has(i) ? "done" : i === next ? "open" : "locked";
      const num = state === "done" ? icon("check", 18) : i + 1;
      return `<li><button type="button" class="track-unit is-${state}" data-action="begin-lesson" data-u="${i}" ${state === "locked" ? "disabled" : ""}
        aria-label="${esc(title)}${state === "done" ? ", done" : state === "locked" ? ", locked" : ""}"><span class="track-num">${num}</span><span class="track-text"><span class="t-body">${esc(title)}</span><span class="t-small">${esc(sub)}</span></span>${state === "done" ? `<span class="t-small">Done</span>` : ""}</button></li>`;
    }).join("");
    const intro = st.field_level === "none" ? (beg.video ? "New to this? Watch the video, then take these lessons." : "New to this? Take these lessons first.") + " They explain the basics from scratch, and they cost no hearts."
      : "A refresher on the basics, if you want one. These lessons cost no hearts.";
    return `<section class="gd-card begin track"><div class="gd-card__body">
      <div class="goal-row"><div class="spacer"><p class="t-small">Before you start</p><p class="t-heading">The basics</p></div>
        <button class="link-btn" data-action="begin-toggle">Hide</button></div>
      <p class="t-small">${intro}</p>
      ${beg.video ? videoBlock(beg.video, beg.length, beg.text, "Each number on screen names its source.", beg.words) : ""}
      <ol class="track-units">${units}</ol>
    </div></section>`;
  }

  // An intro video. WebM (VP9) comes first and MP4 (H.264) second, so each platform's webview
  // plays whichever it supports. "Read it instead" holds the same words and sources as text.
  function videoBlock(base, length, text, note, words) {
    const steps = (text || []).map(([k, t]) => k === "code" ? `<pre class="begin-code">${esc(t)}</pre>`
      : k === "src" ? `<p class="t-small begin-src">${esc(t)}</p>` : `<p class="t-body">${esc(t)}</p>`).join("");
    return `<video class="begin-video" poster="/videos/${base}.jpg" controls preload="metadata" playsinline aria-label="Intro video, ${esc(length)}, sound effects, no voice">
        <source src="/videos/${base}.webm" type="video/webm"><source src="/videos/${base}.mp4" type="video/mp4"></video>
      <p class="t-small">Sound effects only, no voice: every word is on screen. ${esc(note)}</p>
      ${words?.length ? `<details class="begin-text"><summary class="link-btn">Words and symbols in the video</summary><dl class="begin-words">${words.map(([w, d]) => `<dt>${esc(w)}</dt><dd class="t-small">${esc(d)}</dd>`).join("")}</dl></details>` : ""}
      ${steps ? `<details class="begin-text"><summary class="link-btn">Read it instead</summary>${steps}</details>` : ""}`;
  }

  // The coding intro video for the course's language, before Unit 1. Open for people new to
  // coding until they finish "Start here"; folded for everyone else. Languages made with the
  // course generator have no video.
  function introCard(c) {
    if (A.vids === undefined) {
      A.vids = null;
      fetch("/videos/code-intro.json").then((r) => r.json()).then((v) => { A.vids = v; render(); }).catch(() => {});
    }
    const v = A.vids?.[c.lang.id];
    if (!v) return "";
    const open = A.introOpen ?? (A.st.experience === "new" && !primerDone());
    const head = `<div class="goal-row"><div class="spacer"><p class="t-small">Before Unit 1 · ${esc(v.length)} video</p><p class="t-heading">What a ${esc(v.name)} program is</p></div>
        <button class="link-btn" data-action="intro-toggle">${open ? "Hide" : "Show"}</button></div>`;
    const body = open ? `<p class="t-small">A short film: a real ${esc(v.name)} program runs, breaks and runs again. Then "Start here" walks you through it.</p>
      ${videoBlock(`code-${c.lang.id}`, v.length, v.steps, "Each fact on screen names its source.", v.words)}` : "";
    return `<div class="unit"><section class="gd-card begin intro"><div class="gd-card__body">${head}${body}</div></section></div>`;
  }

  // "Change role" from the lessons screen: the same two pickers, then save.
  function trackView() {
    const pickRole = A.trackStep === 1;
    return `<div class="screen">
        <div class="topbar"><button class="icon-btn" data-action="${pickRole ? "track-back" : "to-path"}" aria-label="${pickRole ? "Back to fields" : "Close"}">${icon("x", 26)}</button></div>
        ${pickRole ? rolePicker() : fieldPicker()}
      </div>
      <div class="footer">${pickRole
        ? btn("Save role", "track-save", { disabled: !A.ob.role, primary: true })
        : btn(A.ob.field === "" ? "Save" : "Continue", A.ob.field === "" ? "track-save" : "track-next", { disabled: A.ob.field == null, primary: true })}</div>`;
  }

  // ---------- badges ----------
  // Worked out from progress the server already keeps, so nothing new is stored.
  const BADGES = [
    ["first", "First lesson", "Finish a lesson", (s) => s.lessons_done >= 1],
    ["ten", "Ten lessons", "Finish 10 lessons", (s) => s.lessons_done >= 10],
    ["fifty", "Fifty lessons", "Finish 50 lessons", (s) => s.lessons_done >= 50],
    ["s3", "Three days", "Reach a 3-day streak", (s) => s.streak >= 3],
    ["s7", "One week", "Reach a 7-day streak", (s) => s.streak >= 7],
    ["s30", "One month", "Reach a 30-day streak", (s) => s.streak >= 30],
    ["clean", "Clean run", "Finish a lesson with no mistakes", (s) => s.perfect_lessons >= 1],
    ["clean10", "Ten clean runs", "Finish 10 lessons with no mistakes", (s) => s.perfect_lessons >= 10],
    ["combo", "On a roll", "Get 10 right in a row", (s) => s.best_combo >= 10],
    ["xp100", "100 XP", "Earn 100 XP", (s) => s.xp >= 100],
    ["xp1000", "1000 XP", "Earn 1000 XP", (s) => s.xp >= 1000],
    ["track1", "On the job", "Finish a role track unit", (s) => s.track_lessons >= 1],
    ["track5", "Whole track", "Finish 5 role track units", (s) => s.track_lessons >= 5],
    ["course", "Course done", "Finish every unit of a language", (s) => !!A.course && A.course.units.length > 0 && A.course.units.every((u) => (s.courses?.[A.course.lang.id]?.done || []).includes(u.id))],
  ];
  const earned = (st) => new Set(BADGES.filter((b) => st && b[3](st)).map((b) => b[0]));

  // ---------- lessons ----------
  // mode: "lesson" (one unit), "review" (spaced practice), "placement"
  function startSession(mode, exercises, unit = null, track = null) {
    const items = exercises.map((e) => ({ ...e, ...dealOptions(e), bank: e.kind === "parsons" ? shuffleLines(e.lines) : null }));
    A.lesson = {
      mode, unit, track, queue: items.slice(), total: items.length, cleared: 0, graded: 0, firstTry: 0,
      seen: new Set(), mistakes: 0, cur: null, sel: null, placed: [], text: "", hint: false, fb: null, passed: [], start: Date.now(), paid: new Set(), streakUp: null,
      xpBefore: A.st?.xp_today ?? 0, retried: new Set(), hidden: new Set(), combo: 0, bestCombo: 0, missed: new Map(), badgesBefore: earned(A.st),
    };
    sfx.whoosh();
    nextItem();
    go("lesson");
  }
  // Answer tiles come in a new order every time a question is shown, so position can't be
  // memorised. Right/Wrong pairs keep their order.
  function dealOptions(e) {
    if (e.kind !== "choice" || e.fixed || e.options.length < 3) return {};
    const order = shuffle(e.options.map((_, i) => i));
    return { options: order.map((i) => e.options[i]), answer: order.indexOf(e.answer) };
  }
  function shuffleLines(lines) {
    let s = shuffle(lines.map((t, i) => ({ t, i })));
    if (lines.length > 1 && s.every((x, k) => x.i === k)) s = s.slice(1).concat(s[0]);
    return s;
  }
  function nextItem() {
    const L = A.lesson;
    L.step = (L.step || 0) + 1;
    L.cur = L.queue.shift() || null;
    L.sel = null; L.placed = []; L.text = ""; L.hint = false; L.fb = null; L.hidden = new Set();
    if (L.cur && L.cur.kind === "parsons") L.cur.bank = shuffleLines(L.cur.lines);
  }

  // Each start draws new values (numbers, words, list items) and one of a few extra
  // questions, so a replay gives new examples of the same idea. Ids stay the same, so
  // review history carries over. If the fetch fails, the copy already loaded is used.
  async function startLesson(u) {
    let unit = A.course.units[u];
    try {
      const v = 1 + Math.floor(Math.random() * 2 ** 31);
      const c = await api(`/api/course?lang=${encodeURIComponent(A.course.lang.id)}&v=${v}`);
      if (c?.units?.[u]) unit = c.units[u];
    } catch {}
    startSession("lesson", unit.exercises, u);
  }
  // "Start here": what code is and how lessons work, in the course's own language. It costs
  // no hearts, and its progress is kept under "primer".
  const primerDone = () => !!A.st?.courses?.primer?.done?.length;
  function startPrimer() {
    if (!window.Learn || !A.course) return startLesson(0);
    startSession("lesson", Learn.primer(A.course.lang, { hintCost: A.st.hint_cost, maxHearts: MAX_HEARTS }), 0, { key: "primer", title: "Start here", free: true });
  }
  // A "Before you start" unit. Free, like the primer; progress is kept under the kit's beginner key.
  function startBegin(u) {
    const beg = kitOf(A.st.field)?.beginner;
    const units = beg?.units();
    if (!units?.[u]) return;
    startSession("lesson", units[u], u, { key: beg.key, title: beg.titles[u][0], free: true });
  }
  // A unit of the role track. Its progress is kept under its own key, apart from the language course.
  function startTrack(u) {
    // Built fresh each time, so worked-math questions get new numbers and the order changes.
    const t = roleTrack() && kitOf(A.st.field).trackUnits(A.st.role);
    if (!t || !t.units[u]) return;
    startSession("lesson", t.units[u], u, { key: t.key, title: TRACK[u][0] });
  }
  async function startReview() {
    try {
      const t = roleTrack() && kitOf(A.st.field).trackUnits(A.st.role);
      const [lang, cards] = await Promise.all([
        api(`/api/review?lang=${encodeURIComponent(A.st.lang)}`),
        t ? api(`/api/cards?prefix=${encodeURIComponent(t.key + ":")}`) : {},
      ]);
      const track = t ? pickTrack(t, cards, lang.length ? 4 : 8) : [];
      const items = [];
      for (let i = 0; i < Math.max(lang.length, track.length); i++) {
        if (lang[i]) items.push(lang[i]);
        if (track[i]) items.push(track[i]);
      }
      if (!items.length) { A.err = "Finish a lesson first, then practice here."; render(); return; }
      startSession("review", items);
    } catch (e) { A.err = e.message; render(); }
  }
  // Role track cards for practice: everything due, then a weighted random draw that leans
  // toward shaky cards and ones not seen for a while, so two sessions in a row differ.
  function pickTrack(t, cards, n) {
    const now = Date.now() / 1000;
    const pool = t.units.flat().filter((e) => e.kind !== "learn" && !e.dep && cards[e.id]);
    const due = shuffle(pool.filter((e) => cards[e.id].due <= now));
    const rest = pool.filter((e) => cards[e.id].due > now).map((e) => {
      const c = cards[e.id], idle = (now - (c.due - c.interval * 86400)) / 86400;
      const w = 1 + Math.max(0, 2.5 - c.ease) * 2 + c.lapses + Math.min(Math.max(idle, 0), 7) / 7;
      return { e, k: Math.random() ** (1 / w) };
    }).sort((a, b) => b.k - a.k).map((x) => x.e);
    return due.concat(rest).slice(0, n);
  }
  function startPlacement() {
    // One predict-style question per unit; stop counting at the first miss.
    const qs = A.course.units.map((u) => u.exercises.find((e) => e.kind === "choice") || u.exercises.find((e) => e.kind !== "learn")).filter(Boolean);
    startSession("placement", qs);
  }

  function grade() {
    const L = A.lesson, e = L.cur;
    if (e.kind === "choice") return { ok: L.sel === e.answer };
    if (e.kind === "parsons") return { ok: L.placed.length === e.lines.length && L.placed.every((p, k) => e.bank[p].t === e.lines[k]) };
    if (e.kind === "type") return gradeType(e, L.text);
    if (e.kind === "write") return gradeWrite(e, L.text);
    return { ok: true };
  }

  async function check() {
    const L = A.lesson, e = L.cur;
    if (!e || L.fb) return;
    if (e.kind === "learn") { sfx.learn(); advance(); return; }
    if ((e.kind === "type" || e.kind === "write") && !L.text.trim()) return;
    const g = grade(), ok = g.ok;
    // Nearly right (a missing quote, wrong capitals, a missing *): one free try, before
    // anything is counted or a heart is lost.
    if (!ok && g.near && (e.kind === "type" || e.kind === "write") && L.mode !== "placement" && !L.retried.has(e.id)) {
      L.retried.add(e.id);
      L.fb = { retry: true, ok: false, near: true, note: g.note || "", miss: g.miss || null, wrong: [] };
      render();
      sfx.unselect?.();
      vfx.shake(root.querySelector(".answer-box, .editor"), 0.3, 5);
      return;
    }
    const firstTime = !L.seen.has(e.id);
    L.seen.add(e.id);
    L.graded++;
    if (ok && firstTime) L.firstTry++;
    if (!ok) L.mistakes++;
    // Answers in a row, right the first time. A miss starts the count again.
    if (ok && firstTime) { L.combo++; L.bestCombo = Math.max(L.bestCombo, L.combo); } else if (!ok) L.combo = 0;
    if (!ok && !L.missed.has(e.id)) {
      const right = e.kind === "choice" ? e.options[e.answer] : e.kind === "parsons" ? e.lines.join("\n") : e.answers?.[0] ?? "";
      L.missed.set(e.id, { prompt: e.prompt, right });
    }
    if (L.mode === "placement") L.passed.push({ unit: e.unit, ok });
    // Which lines of a Parsons answer are wrong, so the feedback can name them.
    const wrong = e.kind === "parsons" ? L.placed.map((p, k) => (e.bank[p].t === e.lines[k] ? -1 : k)).filter((k) => k >= 0) : [];
    L.fb = { ok, repeat: !firstTime, wrong, note: g.note || "", near: !!g.near, miss: g.miss || null };
    render();
    feedbackFx(ok);
    if (L.mode !== "placement" && !L.track?.free) {
      try {
        const before = A.st.hearts;
        const r = await api("/api/answer", { id: e.id, correct: ok, review: L.mode === "review" });
        A.st.hearts = r.hearts;
        const chipEl = root.querySelector(".gd-chip--hearts");
        const h = chipEl?.querySelector("span:not(.gd-chip__label)");
        if (h) h.textContent = r.hearts;
        if (r.hearts < before) { setTimeout(() => sfx.heart(), 260); vfx.play(chipEl, "fx-hurt"); }
        else if (r.hearts > before) { vfx.play(chipEl, "fx-squash"); vfx.spark(chipEl, getComputedStyle(document.documentElement).getPropertyValue("--cherry-500").trim(), 6); }
      } catch (_) { /* offline: keep going */ }
    }
  }

  // A hint costs gems. The price is on the button, and it's disabled (with the reason) when
  // you can't pay, so nobody finds out by tapping.
  function hintBtn() {
    const cost = A.st.hint_cost ?? 3, short = (A.st.gems ?? 0) < cost;
    return `<span class="hint-slot">
      <button type="button" class="link-btn" data-action="hint" ${short ? "disabled" : ""}>Show a hint <span class="hint-cost">${icon("gem", 14)}${cost}</span></button>
      <span class="t-small hint-msg" aria-live="polite">${short ? `You have ${A.st.gems ?? 0} gems. Lessons pay 5.` : ""}</span>
    </span>`;
  }

  // The streak screen: the flame catches (squash, stretch, settle), the number rolls over
  // to the new day like an odometer, and today's dot lights last.
  function streakFx() {
    const s = A.lesson?.streakUp; if (!s) return;
    const flame = root.querySelector(".streak-flame"), roll = root.querySelector(".streak-roll");
    sfx.streak(s.to);
    vfx.play(flame, "streak-ignite");
    if (roll && s.from !== s.to && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      roll.innerHTML = `<span class="streak-old">${s.from}</span><span class="streak-new">${s.to}</span>`;
      roll.classList.add("is-rolling");
    }
    setTimeout(() => {
      const d = root.querySelector(".streak-dot.is-today");
      vfx.play(d, "fx-pop");
      vfx.spark(d, getComputedStyle(document.documentElement).getPropertyValue("--flame-600").trim(), 8);
    }, 620);
  }

  // Small, every-answer feedback: a squash on the badge and the tiles, a sound. No particles;
  // those are saved for the end of a lesson so they still mean something.
  function feedbackFx(ok) {
    vfx.play(root.querySelector(".gd-feedback__badge"), "fx-squash");
    // Tab hops when you're right and just winces when you're not. The answer box
    // shakes, never the mascot: it's on your side.
    vfx.play(root.querySelector(".lesson-tab .tab"), ok ? "tab-hop" : "tab-wince");
    if (ok) {
      sfx.correct();
      root.querySelectorAll(".gd-tile--correct").forEach((t, i) => setTimeout(() => vfx.play(t, "fx-pop"), i * 45));
    } else {
      sfx.wrong();
      const bad = root.querySelectorAll(".gd-tile--incorrect");
      if (bad.length) bad.forEach((t) => vfx.shake(t, 0.55, 9));
      else vfx.shake(root.querySelector(".zone, .answer-box, .editor"), 0.5, 8);
    }
  }

  function advance() {
    const L = A.lesson, e = L.cur;
    if (e.kind === "learn" || (L.fb && L.fb.ok)) L.cleared++;
    else if (L.fb && !L.fb.ok && L.mode !== "placement") {
      // Mastery: a missed question comes back later in the same lesson.
      L.queue.push({ ...e });
    }
    if (L.mode === "placement") {
      if (L.fb && !L.fb.ok) return finishPlacement();
      L.cleared = L.passed.length;
    }
    if (L.mode === "lesson" && A.st.hearts <= 0) { go("hearts"); sfx.fail(); return; }
    nextItem();
    if (!L.cur) return L.mode === "placement" ? finishPlacement() : finishSession();
    render();
  }

  async function finishSession() {
    const L = A.lesson;
    const perfect = L.mistakes === 0;
    // A long run of first-try answers earns a little extra.
    const bonus = L.bestCombo >= 10 ? 5 : L.bestCombo >= 5 ? 3 : 0;
    const xp = (L.mode === "review" ? 10 : 10 + (perfect ? 5 : 0)) + bonus;
    const dayBefore = A.st.last_day;
    try {
      A.st = await api("/api/complete", { lang: L.track ? L.track.key : A.st.lang, unit: L.mode === "lesson" ? L.unit : undefined, xp,
        perfect: perfect && L.graded > 0, combo: L.bestCombo, track: !!L.track && !L.track.free });
      if (!L.track) await loadCourse(A.st.lang);
    } catch (e) { A.err = e.message; }
    L.result = { xp, bonus, acc: L.graded ? Math.round((L.firstTry / new Set([...L.seen]).size) * 100) : 100, perfect };
    const now = earned(A.st);
    L.newBadges = BADGES.filter((b) => now.has(b[0]) && !L.badgesBefore.has(b[0]));
    if (L.mode === "lesson" && !L.track) A.justUnlocked = L.unit + 1;
    if (L.track?.key === "primer") A.justUnlocked = 0;
    // The first lesson of a day extends the streak. That gets its own screen after this one.
    if (A.st.last_day && A.st.last_day !== dayBefore) L.streakUp = { from: A.st.streak > 1 ? A.st.streak - 1 : 0, to: A.st.streak };
    go("done");
    celebrate(L);
  }

  function celebrate(L) {
    const r = L.result;
    const goalNow = A.st.xp_today >= A.st.goal && L.xpBefore < A.st.goal;
    sfx.complete(r.perfect);
    setTimeout(() => vfx.play(root.querySelector(".done .tab"), "tab-hop"), 200);
    root.querySelectorAll("[data-count]").forEach((el) => setTimeout(() => vfx.countUp(el, Number(el.dataset.count), { sound: el.dataset.sound === "1" }), 350));
    // Confetti only for the rare moments: a lesson with no mistakes, or the daily goal being met.
    if (r.perfect) setTimeout(() => vfx.confetti(root.querySelector(".xp-big"), 50), 1000);
    if (goalNow) setTimeout(() => {
      const note = root.querySelector(".goal-note");
      sfx.goal(); vfx.play(note, "fx-squash"); vfx.confetti(note, 36);
    }, r.perfect ? 1700 : 1200);
  }

  async function finishPlacement() {
    const L = A.lesson;
    let n = 0;
    for (const p of L.passed) { if (p.ok) n++; else break; }
    n = Math.min(n, A.course.units.length - 1);
    try {
      A.st = await api("/api/profile", { start_unit: n, onboarded: true });
      await loadCourse(A.st.lang);
    } catch (e) { A.err = e.message; }
    L.placedAt = n;
    go("placed");
    const mark = root.querySelector(".screen .gd-icon");
    if (n) { sfx.unlock(); vfx.spark(mark, null, 10); } else sfx.learn();
    vfx.play(mark, "fx-unlock");
  }

  function lessonView() {
    const L = A.lesson, e = L.cur;
    if (!e) return VIEWS.loading();
    screenTerms = new Set();
    const frac = L.mode === "placement" ? L.passed.length / L.total : L.cleared / L.total;
    const hearts = L.mode === "placement" || L.track?.free ? "" : chip("hearts", A.st.hearts);
    const combo = L.combo >= 3 ? `<span class="gd-chip combo" aria-live="polite">${L.combo} in a row</span>` : "";
    let body = "";
    const codeBlock = e.code ? `<pre class="code">${esc(e.code)}</pre>` : "";
    const locked = !!L.fb;
    // Tab sits next to every prompt and reacts to the answer.
    const mood = !L.fb ? "idle" : !L.fb.ok ? "wrong" : "right";
    const ask = (h, cls = "t-heading") => `<div class="ask"><div class="lesson-tab">${mascot(mood, 64)}</div><h1 class="${cls}">${say(h)}</h1></div>`;
    const typedAttrs = `data-input spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" ${locked ? "readonly" : "data-autofocus"}`;
    if (e.kind === "learn") {
      body = `${ask(e.prompt, "t-title")}
        ${codeBlock}
        ${e.output != null ? card("", `<div class="output"><span class="term-label">output</span><pre>${esc(e.output)}</pre></div>`, true) : ""}
        ${e.points ? `<ul class="learn-points">${e.points.map((p) => `<li><span class="t-body">${say(p.t)}</span>${p.s ? `<span class="t-small src">Source: ${esc(p.s)}</span>` : ""}</li>`).join("")}</ul>` : ""}
        ${e.explain ? `<p class="t-body ${e.gap ? "learn-gap" : ""}">${say(e.explain)}</p>` : ""}`;
    } else if (e.kind === "choice") {
      const opts = e.options.map((o, i) => {
        let state = "";
        if (locked && i === e.answer) state = "correct";
        else if (locked && i === L.sel && !L.fb.ok) state = "incorrect";
        const out = L.hidden.has(i) && !locked;
        return tile(i + 1, o, { selected: L.sel === i && !locked, state: out ? "out" : state, data: `data-i="${i}" ${locked || out ? "disabled" : ""}`, mono: e.mono });
      }).join("");
      // 50/50: two wrong answers taken away, for the price of a hint.
      const canFifty = !locked && !e.fixed && e.options.length >= 4 && L.mode !== "placement" && !L.hidden.size;
      const fifty = canFifty ? (() => {
        const cost = A.st.hint_cost ?? 3, short = (A.st.gems ?? 0) < cost && !L.paid.has(e.id + ":5050");
        return `<span class="hint-slot"><button type="button" class="link-btn" data-action="fifty" ${short ? "disabled" : ""}>Remove two wrong answers <span class="hint-cost">${icon("gem", 14)}${cost}</span></button>
          <span class="t-small hint-msg" aria-live="polite">${short ? `You have ${A.st.gems ?? 0} gems. Lessons pay 5.` : ""}</span></span>`;
      })() : "";
      body = `${L.mode === "placement" ? `<p class="t-small">Placement check. It stops at your first miss.</p>` : ""}
        ${ask(e.prompt)}${codeBlock}${e.claim ? `<p class="claim t-body"><span class="t-small">Answer given</span>${inlineCode(e.claim)}</p>` : ""}<div class="options" role="group" aria-label="Answers">${opts}</div>
        ${fifty ? `<div class="editor-foot">${fifty}</div>` : ""}`;
    } else if (e.kind === "parsons") {
      // order: true is a list of steps in words (lockout, hierarchy of controls), not code.
      const mono = !e.order;
      const placed = L.placed.map((p, k) => tile(k + 1, e.bank[p].t, { action: "unplace", data: `data-k="${k}" ${locked ? "disabled" : ""}`, mono,
        state: locked ? (e.bank[p].t === e.lines[k] ? "correct" : "incorrect") : "" })).join("");
      const bank = e.bank.map((b, i) => L.placed.includes(i) ? "" : tile("+", b.t, { action: "place", data: `data-i="${i}" ${locked ? "disabled" : ""}`, mono })).join("");
      body = `${ask(e.prompt)}
        <div class="zone" data-empty="${e.order ? "Tap the steps below in order" : "Tap lines below in the right order"}">${placed}</div>
        <div class="bank">${bank}</div>`;
    } else if (e.kind === "type") {
      // Recall instead of recognition: no options to pick from, the learner produces the output.
      body = `${ask(e.prompt)}${codeBlock}
        <label class="gd-card gd-card--leather answer-box ${locked ? (L.fb.ok ? "is-ok" : "is-bad") : ""}"><span class="gd-card__body">
          <span class="term-label">${esc(e.term || "output")}</span>
          <input class="answer-input ${e.mono ? "mono" : ""}" ${typedAttrs} value="${esc(L.text)}" placeholder="Type it here" aria-label="${e.term ? "Your " + esc(e.term) : "What the code prints"}">
        </span></label>`;
    } else if (e.kind === "write") {
      const ro = (lines) => (lines?.length ? `<pre class="editor__ro">${esc(lines.join("\n"))}</pre>` : "");
      const rows = Math.max(1, L.text.split("\n").length);
      body = `${ask(e.prompt)}
        <div class="editor ${locked ? (L.fb.ok ? "is-ok" : "is-bad") : ""}">
          ${ro(e.before)}
          <textarea class="editor__slot mono" ${typedAttrs} rows="${rows}" aria-label="Your code" aria-describedby="editor-keys" ${e.formula ? `placeholder="${esc(e.answers[0].split(" = ")[0])} = ..."` : ""}>${esc(L.text)}</textarea>
          ${ro(e.after)}
        </div>
        <div class="editor-foot">
          ${L.hint || L.paid.has(e.id) ? `<p class="t-small hint">${inlineCode(e.hint)}</p>` : e.hint && !locked ? hintBtn() : "<span></span>"}
          ${locked ? "" : `<span class="t-small keys" id="editor-keys">Enter to check. Shift + Enter for a new line.</span>`}
        </div>`;
    }

    let foot;
    if (L.fb?.retry) {
      const { note, miss } = L.fb;
      const yours = e.kind === "write" && miss ? `<span class="fb-label">Yours</span><pre class="fb-code mono">${markMiss(L.text, miss)}</pre>` : "";
      foot = `<div class="dock"><div class="gd-feedback gd-feedback--near" role="status">
          <span class="gd-feedback__badge">${icon("bolt", 30)}</span>
          <div class="gd-feedback__text"><p class="gd-feedback__title">Close. One more try, free.</p><div class="gd-feedback__message">${note ? `<span class="fb-note">${say(note)}</span>` : ""}${yours}</div></div>
          ${btn("Try again", "retry", { block: false, primary: true })}
        </div></div>`;
    } else if (L.fb) {
      const { ok, repeat, wrong, note, near, miss } = L.fb;
      const right = e.kind === "choice" ? e.options[e.answer] : e.kind === "parsons" ? e.lines.join("\n") : e.answers?.[0] ?? "";
      const label = e.label || { parsons: "In order", type: "It prints", write: "One way that works" }[e.kind] || "Answer";
      const noteHtml = note ? `<span class="fb-note">${say(note)}</span>` : "";
      const yours = e.kind === "write" && !ok ? `<span class="fb-label">Yours</span><pre class="fb-code mono">${markMiss(L.text, miss)}</pre>` : "";
      const msg = ok ? noteHtml + say(e.explain)
        : `${noteHtml}${yours}<span class="fb-label">${label}</span>${e.order ? `<ol class="fb-code fb-steps">${e.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ol>` : `<pre class="fb-code mono">${esc(right)}</pre>`}${say(e.explain)}`;
      // Titles say what happened, not how great you are. Same answer, same words.
      const title = ok
        ? (repeat ? "Got it this time." : e.kind === "parsons" ? (e.order ? "That's the order." : "Runs in that order.") : "Right.")
        : e.kind === "parsons"
          ? (wrong.length === 1 ? `${e.order ? "Step" : "Line"} ${wrong[0] + 1} is out of place.` : `${wrong.length} ${e.order ? "steps" : "lines"} are out of place.`)
          : near ? "Close." : repeat ? "Still not it." : "Not this one.";
      foot = `<div class="dock"><div class="gd-feedback ${ok ? "" : "gd-feedback--incorrect"}" role="status">
          <span class="gd-feedback__badge">${icon(ok ? "check" : "x", 30)}</span>
          <div class="gd-feedback__text"><p class="gd-feedback__title">${title}</p><div class="gd-feedback__message">${msg}</div></div>
          ${btn("Continue", "continue", { variant: ok ? "" : "danger", block: false, primary: true })}
        </div></div>`;
    } else {
      const ready = e.kind === "learn" || (e.kind === "choice" && L.sel != null) || (e.kind === "parsons" && L.placed.length === e.lines.length)
        || ((e.kind === "type" || e.kind === "write") && !!L.text.trim());
      foot = `<div class="footer">${btn(e.kind === "learn" ? "Got it" : "Check", "check", { disabled: !ready, primary: true })}</div>`;
    }
    return `<div class="screen">
        <div class="topbar">
          <button class="icon-btn" data-action="quit" aria-label="Quit lesson">${icon("x", 26)}</button>
          <div class="spacer">${progress(frac)}</div>
          ${combo}${hearts}
        </div>
        ${body}
      </div>${foot}`;
  }

  // ---------- path ----------
  const REVIEW_AFTER = [1, 3, 5];
  function pathView() {
    const st = A.st, c = A.course;
    const done = new Set(c.done);
    const active = c.units.findIndex((u) => !done.has(u.id));
    const offsets = [0, 56, 84, 56, 0, -56, -84, -56];
    let k = 0;
    const steps = [];
    // New learners see "Start here" before Unit 1 until they've done it or moved on.
    const showPrimer = !primerDone() && !done.size && !!window.Learn;
    if (!done.size) steps.push(introCard(c));
    if (showPrimer) {
      steps.push(`<div class="unit">${card("", `<p class="t-small">Before Unit 1 · no hearts at stake</p><p class="t-heading">Start here</p><p class="t-small">What code is, quotes and comments, and how lessons work. About three minutes.</p>`, true)}</div>`);
      steps.push(`<div class="step" style="--x:0px"><div class="bubble">Start</div>${node("active", "Start here", "primer", "", 0, "book")}</div>`);
    }
    c.units.forEach((u, i) => {
      const state = done.has(u.id) ? "done" : i === active ? "active" : "locked";
      const x = offsets[k++ % offsets.length];
      // Only the unit you're on gets the big card; the rest are quiet dividers.
      steps.push(i === active
        ? `<div class="unit">${card("", `<p class="t-small">Unit ${i + 1} of ${c.units.length}</p><p class="t-heading">${esc(u.title)}</p><p class="t-small">${esc(u.desc)}</p>`, true)}</div>`
        : `<div class="unit-divider unit-divider--${state}"><span>Unit ${i + 1}</span></div>`);
      steps.push(`<div class="step" style="--x:${x}px">${state === "active" && !showPrimer ? `<div class="bubble">Start</div>` : ""}${node(state, u.title, "lesson", `data-u="${i}"`, done.size / c.units.length)}</div>`);
      if (REVIEW_AFTER.includes(i)) {
        const open = done.has(u.id);
        steps.push(`<div class="step" style="--x:${offsets[k++ % offsets.length]}px">${node(open ? "active" : "locked", "Review", "review", "", 0, "book").replace('class="gd-node-ring"', 'class="gd-node-ring" style="visibility:hidden"')}</div>`);
      }
    });
    const goalFrac = st.xp_today / Math.max(1, st.goal);
    const allDone = active === -1;
    return `<div class="screen">
      <div class="topbar">
        <button class="gd-tile" data-action="switch" style="width:auto;padding:6px 12px;gap:8px" aria-label="Change language"><span class="gd-tile__key">${esc(c.lang.short)}</span><span class="gd-tile__text">${esc(c.lang.name)}</span></button>
        <button class="gd-btn gd-btn--sm gd-btn--secondary" data-action="engines"><span class="gd-btn__label">Engines</span></button>
        <button class="gd-btn gd-btn--sm gd-btn--secondary" data-action="profile"><span class="gd-btn__label">Profile</span></button>
        <div class="spacer"></div>
        <div class="chips">${chip("streak", st.streak)}${chip("gems", st.gems)}${chip("hearts", st.hearts)}</div>
      </div>
      <section class="gd-card goal"><div class="gd-card__body">
        <div class="goal-row">${icon("bolt", 28, "gold")}<p class="t-heading spacer">Daily goal</p><p class="t-numeral">${st.xp_today}/${st.goal} XP</p></div>
        ${progress(goalFrac, true)}
        <p class="t-small" style="margin-top:var(--space-2)">${goalFrac >= 1 ? "Goal met for today. Keep going if you like." : st.last_day === today() ? `Streak safe for today. ${st.goal - st.xp_today} XP to your goal.` : st.streak ? `Finish a lesson to keep your ${st.streak}-day streak.` : "Finish a lesson to start a streak."}${st.freezes ? ` ${st.freezes === 1 ? "A streak freeze covers" : `${st.freezes} streak freezes cover`} missed days.` : ""}</p>
      </div></section>
      ${trackCard()}
      ${btn(st.due ? `Practice · ${st.due} due` : "Practice", "review", { variant: "secondary", disabled: !st.learned && !c.done.length })}
      ${A.err ? `<p class="t-small err" role="alert">${esc(A.err)}</p>` : ""}
      ${c.lang.note ? `<p class="t-small">${esc(c.lang.note)}</p>` : ""}
      <div class="path">${steps.join("")}
        ${allDone ? card("Course complete", `<p class="t-body">You finished every unit in ${esc(c.lang.name)}. Practice keeps it fresh, or start another language.</p>`) : ""}
      </div>
      <div class="settings">
        <label class="gd-toggle"><input class="gd-toggle__input" type="checkbox" role="switch" data-action="theme" ${document.documentElement.dataset.theme === "dark" ? "checked" : ""}><span class="gd-toggle__track"><span class="gd-toggle__knob"></span></span><span class="t-small">Dark mode</span></label>
        <label class="gd-toggle"><input class="gd-toggle__input" type="checkbox" role="switch" data-action="sound" ${FX.muted ? "" : "checked"}><span class="gd-toggle__track"><span class="gd-toggle__knob"></span></span><span class="t-small">Sound</span></label>
        ${window.CLFull?.real() ? `<label class="gd-toggle"><input class="gd-toggle__input" type="checkbox" role="switch" data-action="fullscreen" ${CLFull.on ? "checked" : ""}><span class="gd-toggle__track"><span class="gd-toggle__knob"></span></span><span class="t-small">Full screen</span></label>` : ""}
        ${st.discord_ready ? `<label class="gd-toggle"><input class="gd-toggle__input" type="checkbox" role="switch" data-action="discord" ${st.discord ? "checked" : ""}><span class="gd-toggle__track"><span class="gd-toggle__knob"></span></span><span class="t-small">Show on Discord</span></label>` : ""}
        <span class="t-small">${chip("xp", st.xp, "total XP")}</span>
        ${uiLangLink()}
        <button class="link-btn" data-action="reset">Reset progress</button>
      </div>
    </div>`;
  }

  // ---------- engines ----------
  // Each category has its own engine; its roles are the sub-categories you work in.
  const roleList = (c) => c.roles.map((r) => (Array.isArray(r) ? { name: r[0], desc: r[1] } : { name: r, desc: "" }));
  const catById = (id) => A.catalog?.categories.find((c) => c.id === id);

  function enginesView() {
    const tiles = A.catalog.categories.map((c) =>
      tile(c.short, c.name, { action: "eng-cat", data: `data-id="${esc(c.id)}"`, sub: `${c.roles.length} roles` })).join("");
    return `<div class="screen">
      <div class="topbar"><button class="icon-btn" data-action="to-path" aria-label="Back to lessons">${icon("x", 26)}</button></div>
      <h1 class="t-title">Engines</h1>
      <p class="t-body">Pick a field. Each one has its own engine, with 2D and 3D views, where you choose a role to work as. You can build and script games in any of them.</p>
      <div class="options eng-cats">${tiles}</div>
      <button type="button" class="gd-btn gd-btn--secondary ws-entry" data-action="workshop"><span class="gd-btn__label">Workshop: your programs, models and scenes</span></button>
    </div>`;
  }

  function rolesView() {
    const c = catById(A.eng.cat), cur = A.eng.project.role;
    const tiles = roleList(c).map((r, i) =>
      tile(String(i + 1), r.name, { action: "eng-role", data: `data-i="${i}"`, selected: r.name === cur, sub: r.desc })).join("");
    return `<div class="screen">
      <div class="topbar"><button class="icon-btn" data-action="engines" aria-label="Back to engines">${icon("x", 26)}</button></div>
      <p class="t-small">${esc(c.short)} engine</p>
      <h1 class="t-title">${esc(c.name)}</h1>
      ${c.note ? `<p class="t-body">${esc(c.note)}</p>` : ""}
      <p class="t-body">Which role do you want to work as? You can change it later from inside the engine.</p>
      <div class="eng-roles">${tiles}</div>
    </div>`;
  }

  // A field you've worked in before opens straight into its engine. The role track
  // passes its own role, which the engine then keeps.
  async function openEngine(cat, role) {
    const project = await api(`/api/engine?cat=${encodeURIComponent(cat)}`);
    A.eng = { cat, project: Array.isArray(project.entities) ? project : { ...project, mode: "2d", entities: [] } };
    if (role) A.eng.project.role = role;
    return go(A.eng.project.role ? "engine" : "roles");
  }


  // ---------- workshop ----------
  // Files people add: CNC programs, STL/OBJ models, engine scenes and machine files. They
  // stay on this computer; a .clws file carries some of them to someone else by hand.
  const WS_KINDS = { program: "CNC program", model: "3D model", scene: "Engine scene", machine: "CNC machine" };
  const wsKind = (name) => {
    const ext = (name.match(/\.([^.]+)$/) || [])[1]?.toLowerCase() || "";
    if (["nc", "tap", "gcode", "ngc", "txt"].includes(ext)) return ["program", ext];
    if (ext === "stl" || ext === "obj") return ["model", ext];
    if (ext === "json") return [/cncmachine\.json$/i.test(name) ? "machine" : "scene", ext];
    return [null, ext];
  };
  const kb = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);
  async function wsLoad() { (A.ws ||= {}).items = (await api("/api/workshop")).items; }
  async function wsPut(bytes, name, ext, kind, note, field) {
    const qs = new URLSearchParams({ kind, ext, name, note: note || "", field: field || "" });
    const r = await fetch(`/api/workshop?${qs}`, { method: "POST", body: bytes });
    const d = await r.json().catch(() => ({ error: "The server sent something unexpected." }));
    if (!r.ok || d.error) throw new Error(d.error || "The file couldn't be saved.");
    return d;
  }
  const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  function wsSave(blob, name) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  function workshopView() {
    const w = A.ws || {}, items = w.items || [], sel = w.sel || {};
    const fields = (A.catalog?.categories || []).map((c) => `<option value="${esc(c.id)}" ${c.id === (w.field || "cnc") ? "selected" : ""}>${esc(c.short)}</option>`).join("");
    const row = (it) => `<li class="ws-item">
        <label class="ws-pick"><input type="checkbox" data-ws-sel="${esc(it.id)}" ${sel[it.id] ? "checked" : ""}><span class="sr-only">Pick ${esc(it.name)} for sharing</span></label>
        <span class="track-text"><span class="t-body">${esc(it.name)}.${esc(it.ext)}</span>
          <span class="t-small">${esc(WS_KINDS[it.kind] || it.kind)} · ${kb(it.size)} · added ${esc(new Date(it.added * 1000).toLocaleDateString())}</span>
          ${it.note ? `<span class="t-small ws-note">${esc(it.note)}</span>` : ""}</span>
        <span class="ws-acts">
          <button type="button" class="gd-btn gd-btn--sm" data-action="ws-open" data-id="${esc(it.id)}"><span class="gd-btn__label">Open</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-action="ws-get" data-id="${esc(it.id)}"><span class="gd-btn__label">Save copy</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-action="ws-del" data-id="${esc(it.id)}"><span class="gd-btn__label">Delete</span></button></span></li>`;
    const groups = Object.keys(WS_KINDS).map((k) => {
      const list = items.filter((i) => i.kind === k);
      return list.length ? `<p class="t-heading">${esc(WS_KINDS[k])}s · ${list.length}</p><ul class="ws-list">${list.map(row).join("")}</ul>` : "";
    }).join("");
    const nsel = items.filter((i) => sel[i.id]).length;
    return `<div class="screen">
      <div class="topbar"><button class="icon-btn" data-action="engines" aria-label="Back to engines">${icon("x", 26)}</button></div>
      <h1 class="t-title">Workshop</h1>
      <p class="t-body">Keep CNC programs, STL and OBJ models, engine scenes and CNC machines here, then open them in an engine. Everything stays on this computer. To share, tick files and save them as one .clws file; whoever gets it adds it with Import.</p>
      <section class="gd-card"><div class="gd-card__body ws-add">
        <p class="t-heading">Add files</p>
        <p class="t-small">Drop files anywhere on this page, or use the buttons. A program or scene can also be saved here from inside an engine.</p>
        <label class="eng-field">Note (optional)<input type="text" maxlength="400" data-ws-note value="${esc(w.note || "")}" placeholder="What it is, what it's for"></label>
        <label class="eng-field">Scenes open in<select data-ws-field>${fields}</select></label>
        <div class="ws-btns">
          <label class="gd-btn gd-btn--sm"><span class="gd-btn__label">Add files</span><input type="file" class="sr-only" multiple accept=".nc,.tap,.gcode,.ngc,.txt,.stl,.obj,.json" data-action="ws-add"></label>
          <label class="gd-btn gd-btn--sm gd-btn--secondary"><span class="gd-btn__label">Import .clws</span><input type="file" class="sr-only" accept=".clws" data-action="ws-import"></label>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-action="ws-export" ${nsel ? "" : "disabled"}><span class="gd-btn__label">Share ${nsel || ""} as .clws</span></button>
        </div>
        <p class="t-small">Programs: .nc .tap .gcode .ngc .txt. Models: .stl .obj. Scenes: a .json saved from an engine. Machines: a .cncmachine.json from the CNC Machine tab. Up to 64 MB each.</p>
        ${w.msg ? `<p class="t-small ${w.bad ? "err" : ""}" role="status">${esc(w.msg)}</p>` : ""}
      </div></section>
      ${groups || `<p class="t-body">Nothing here yet.</p>`}
    </div>`;
  }
  async function wsAct(action, el) {
    const w = (A.ws ||= {}), say = (msg, bad = false) => { w.msg = msg; w.bad = bad; render(); };
    const card = () => (w.items || []).find((i) => i.id === el.dataset.id);
    const fetchFile = async (it) => {
      const r = await fetch(`/api/workshop/${it.id}`); if (!r.ok) throw new Error("That file is gone from the workshop.");
      return new File([await r.arrayBuffer()], `${it.name}.${it.ext}`);
    };
    if (action === "workshop") { await loadCatalog(); await wsLoad(); w.msg = ""; return go("workshop"); }
    if (action === "ws-add") {
      const files = [...(el.files || [])]; el.value = ""; let n = 0; const skip = [];
      for (const f of files) {
        const [kind, ext] = wsKind(f.name);
        if (!kind) { skip.push(f.name); continue; }
        try { await wsPut(await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, ""), ext, kind, w.note, kind === "scene" ? w.field || "cnc" : "cnc"); n++; }
        catch (e) { skip.push(`${f.name} (${e.message})`); }
      }
      await wsLoad(); (n ? sfx.correct : sfx.wrong)?.();
      return say(`Added ${n} file${n === 1 ? "" : "s"}.${skip.length ? ` Skipped: ${skip.join(", ")}.` : ""}`, !n);
    }
    if (action === "ws-import") {
      const f = el.files?.[0]; el.value = ""; if (!f) return;
      let d; try { d = JSON.parse(await f.text()); } catch { return say("That isn't a .clws file.", true); }
      if (d?.format !== "codelingo-workshop" || !Array.isArray(d.items)) return say("That isn't a .clws file.", true);
      let n = 0;
      for (const it of d.items.slice(0, 200)) {
        try { if (WS_KINDS[it.kind] && typeof it.data === "string") { await wsPut(unb64(it.data), String(it.name || ""), String(it.ext || ""), it.kind, String(it.note || ""), String(it.field || "")); n++; } } catch {}
      }
      await wsLoad(); (n ? sfx.correct : sfx.wrong)?.();
      return say(`Imported ${n} of ${d.items.length} file${d.items.length === 1 ? "" : "s"} from ${f.name}.`, !n);
    }
    if (action === "ws-export") {
      const pick = (w.items || []).filter((i) => w.sel?.[i.id]), out = [];
      for (const it of pick) { const f = await fetchFile(it); out.push({ name: it.name, ext: it.ext, kind: it.kind, note: it.note, field: it.field, data: b64(new Uint8Array(await f.arrayBuffer())) }); }
      wsSave(new Blob([JSON.stringify({ format: "codelingo-workshop", version: 1, items: out })], { type: "application/json" }), `workshop-${pick.length}-files.clws`);
      return say(`Saved ${pick.length} file${pick.length === 1 ? "" : "s"} as one .clws file.`);
    }
    const it = card(); if (!it) return;
    if (action === "ws-get") { wsSave(await fetchFile(it), `${it.name}.${it.ext}`); return; }
    if (action === "ws-del") {
      if (!confirm(`Delete ${it.name}.${it.ext} from the workshop? This can't be undone.`)) return;
      await api(`/api/workshop/${it.id}/delete`, {}); if (w.sel) delete w.sel[it.id]; await wsLoad(); return say(`Deleted ${it.name}.`);
    }
    if (action === "ws-open") {
      const file = await fetchFile(it), cat = it.kind === "scene" && catById(it.field) ? it.field : "cnc";
      sfx.select(); A.wsOpen = { kind: it.kind, file };
      await openEngine(cat);
    }
  }

  function mountEngine() {
    const host = root.querySelector("#eng"), e = A.eng, c = catById(e.cat);
    if (!host || !window.Engine) { if (host) host.innerHTML = `<p class="t-body err">The engine script didn't load. Reload the page.</p>`; return; }
    Engine.mountUI(host, {
      category: c, role: e.project.role, roles: roleList(c), project: e.project,
      save: (p) => api("/api/engine", { cat: e.cat, project: { version: 1, ...p, role: e.project.role } }).catch((err) => console.warn("engine save:", err.message)),
      onExit: () => { A.dir = "back"; go("engines"); },
      open: (() => { const o = A.wsOpen; A.wsOpen = null; return o; })(),
      onRole: (name) => { e.project.role = name; api("/api/engine", { cat: e.cat, project: { version: 1, ...e.project } }).catch(() => {}); },
    });
  }

  // ---------- profile and shop ----------
  function profileView() {
    const st = A.st, shop = st.shop || { hearts: 10, freeze: 20, max_freezes: 2, max_hearts: MAX_HEARTS };
    const have = earned(st);
    const stat = (n, label) => `<div class="stat"><span class="t-numeral">${esc(n)}</span><span class="t-small">${esc(label)}</span></div>`;
    const badges = BADGES.map(([id, name, how]) => `<li class="badge ${have.has(id) ? "is-on" : ""}" title="${esc(how)}">
        <span class="badge__mark">${icon(have.has(id) ? "star" : "lock", 26)}</span><span class="t-body">${esc(name)}</span><span class="t-small">${esc(how)}</span></li>`).join("");
    const item = (id, name, what, cost, can, why) => `<li class="shop-item"><span class="track-text"><span class="t-body">${esc(name)}</span><span class="t-small">${esc(what)}</span></span>
        <button type="button" class="gd-btn gd-btn--sm" data-action="buy" data-item="${id}" ${can ? "" : "disabled"} title="${esc(can ? "" : why)}"><span class="gd-btn__label">${icon("gem", 16)} ${cost}</span></button></li>`;
    const g = st.gems ?? 0;
    return `<div class="screen">
      <div class="topbar"><button class="icon-btn" data-action="to-path" aria-label="Back to lessons">${icon("x", 26)}</button><div class="spacer"></div>
        <div class="chips">${chip("gems", g)}${chip("hearts", st.hearts)}</div></div>
      <h1 class="t-title">Your progress</h1>
      <div class="stats">${stat(st.xp, "total XP")}${stat(st.lessons_done, "lessons")}${stat(st.streak, "day streak")}${stat(st.best_combo || 0, "best run in a row")}${stat(st.perfect_lessons || 0, "clean lessons")}${stat(st.freezes || 0, "streak freezes")}</div>
      <section class="gd-card"><div class="gd-card__body">
        <p class="t-heading">Shop</p>
        <p class="t-small">Gems come from lessons, 5 each. They also pay for hints.</p>
        <ul class="shop">
          ${item("hearts", "Refill hearts", `All ${shop.max_hearts} hearts back now.`, shop.hearts, st.hearts < shop.max_hearts && g >= shop.hearts, st.hearts >= shop.max_hearts ? "Your hearts are full." : "Not enough gems.")}
          ${item("freeze", "Streak freeze", `Covers one missed day, used up on its own. You can hold ${shop.max_freezes}.`, shop.freeze, (st.freezes || 0) < shop.max_freezes && g >= shop.freeze, (st.freezes || 0) >= shop.max_freezes ? "You hold the most you can." : "Not enough gems.")}
        </ul>
        ${A.err ? `<p class="t-small err" role="alert">${esc(A.err)}</p>` : ""}
      </div></section>
      <p class="t-heading">Badges · ${have.size} of ${BADGES.length}</p>
      <ul class="badges">${badges}</ul>
    </div>`;
  }

  // ---------- simple screens ----------
  const VIEWS = {
    profile: profileView,
    uilang: uiLangView,
    engines: enginesView,
    workshop: workshopView,
    roles: rolesView,
    engine: () => `<div class="screen engine-screen"><div id="eng"></div></div>`,
    loading: () => `<div class="screen center" aria-busy="true"><span class="caret caret--lg" role="img" aria-label="Loading"></span></div>`,
    error: () => `<div class="screen center">
        <h1 class="t-title">Can't reach the Codelingo server</h1>
        <p class="t-body" style="max-width:360px">Check that codelingo.exe is still running, then try again.</p>
        <p class="t-small err mono">${esc(A.err)}</p>
        ${btn("Try again", "reload", { block: false })}
      </div>`,
    onboard: () => OB[A.obStep].view(),
    track: trackView,
    switch: () => `<div class="screen"><div class="topbar"><button class="icon-btn" data-action="to-path" aria-label="Close">${icon("x", 26)}</button></div>${langPicker(true)}</div>
      <div class="footer">${btn("Switch language", "switch-go", { disabled: !A.ob.lang || A.ob.lang === A.st.lang, primary: true })}</div>`,
    path: pathView,
    lesson: lessonView,
    hearts: () => `<div class="screen center">
        <span style="color:var(--cherry-500)">${icon("heart", 72)}</span>
        <h1 class="t-title">Out of hearts</h1>
        <p class="t-body" style="max-width:360px">Each right answer in practice earns one back, and all ${MAX_HEARTS} refill tomorrow. Your answers so far still count toward reviews.</p>
        ${A.err ? `<p class="t-small err" role="alert">${esc(A.err)}</p>` : ""}
      </div>
      <div class="footer gd-stack" style="gap:var(--space-3)">${btn("Practice to earn hearts", "review", { primary: true })}${(A.st.gems ?? 0) >= (A.st.shop?.hearts ?? 10) ? btn(`Refill now for ${A.st.shop?.hearts ?? 10} gems`, "buy", { variant: "secondary", data: 'data-item="hearts" data-resume="1"' }) : ""}${btn("End lesson", "to-path", { variant: "neutral" })}</div>`,
    done: () => {
      const L = A.lesson, r = L.result;
      const unit = L.track ? L.track : L.mode === "lesson" ? A.course?.units?.[L.unit] : null;
      const name = unit ? esc(unit.title) : "Lesson";
      const title = L.mode === "review" ? `${L.total} review${L.total === 1 ? "" : "s"} done.` : r.perfect ? `${name}, no mistakes.` : `${name} done.`;
      // One number carries the screen; everything else is a line of text under it.
      return `<div class="screen center done">
        ${mascot(r.perfect ? "party" : "right", 120)}
        <h1 class="t-title">${title}</h1>
        <p class="xp-big" aria-label="${r.xp} XP earned"><span data-count="${r.xp}" data-sound="1">0</span><span class="xp-unit">XP</span></p>
        <p class="t-body">${r.acc}% first try · ${A.st.streak}-day streak${L.bestCombo >= 3 ? ` · best run ${L.bestCombo} in a row` : ""}</p>
        ${r.bonus ? `<p class="t-small">Includes ${r.bonus} bonus XP for ${L.bestCombo} right in a row.</p>` : ""}
        <p class="t-small goal-note">${A.st.xp_today >= A.st.goal ? `Daily goal met: ${A.st.xp_today} of ${A.st.goal} XP.` : `${A.st.goal - A.st.xp_today} XP to today's goal.`}</p>
        ${L.newBadges?.length ? `<div class="new-badges">${L.newBadges.map((b) => `<span class="gd-chip badge-chip">${icon("star", 18)}<span>New badge: ${esc(b[1])}</span></span>`).join("")}</div>` : ""}
        ${L.missed.size ? `<section class="recap"><p class="t-heading">Worth another look</p><ul>${[...L.missed.values()].slice(0, 5).map((m) => `<li><span class="t-small">${inlineCode(m.prompt)}</span><pre class="fb-code mono">${esc(m.right)}</pre></li>`).join("")}</ul><p class="t-small">These come back in practice${L.mode === "review" ? "" : " from tomorrow"}.</p></section>` : ""}
      </div>
      <div class="footer">${btn("Continue", L.streakUp ? "to-streak" : "to-path", { primary: true })}</div>`;
    },
    streak: () => {
      const s = A.lesson?.streakUp || { from: 0, to: A.st.streak };
      // Seven dots, oldest first, ending today. Lit for each day the streak covers.
      const dots = Array.from({ length: 7 }, (_, k) => {
        const lit = 6 - k < s.to, today = k === 6;
        return `<span class="streak-dot${lit ? " is-lit" : ""}${today ? " is-today" : ""}" aria-hidden="true"></span>`;
      }).join("");
      const copy = s.to === 1
        ? "Day one. Come back tomorrow to make it two."
        : `${s.to} days in a row. Come back tomorrow to keep it going.`;
      return `<div class="screen center streak">
        <div class="streak-flame" aria-hidden="true">${icon("flame", 132)}</div>
        <p class="streak-num" aria-label="${s.to}-day streak"><span class="streak-roll" data-from="${s.from}" data-to="${s.to}">${s.to}</span></p>
        <p class="streak-unit">day streak</p>
        <div class="streak-week">${dots}</div>
        <p class="t-body">${copy}</p>
      </div>
      <div class="footer">${btn("Continue", "to-path", { primary: true })}</div>`;
    },
    placed: () => {
      const n = A.lesson.placedAt;
      return `<div class="screen center">
        <span style="color:var(--clover-600)">${icon("check", 72)}</span>
        <h1 class="t-title">${n ? `You can skip ${n} unit${n > 1 ? "s" : ""}` : "Let's start at the beginning"}</h1>
        <p class="t-body" style="max-width:380px">${n ? `You'll start at "${esc(A.course.units[n].title)}". The units you skipped still show up in practice.` : "The first lessons go quickly when you already know the ideas."}</p>
      </div>
      <div class="footer">${btn("Start learning", "lesson-here", { primary: true, data: `data-u="${n}"` })}</div>`;
    },
  };

  // ---------- events ----------
  async function act(action, el) {
    const L = A.lesson;
    switch (action) {
      case "noop": return;
      case "reload": return boot();
      case "ob-next":
        if (A.obStep === 1 && A.ob.lang) await loadCourse(A.ob.lang).catch((e) => (A.err = e.message));
        if (A.obStep === 1) await loadCatalog();
        obMove(1); return go("onboard");
      case "ob-back": obMove(-1); A.dir = "back"; return go("onboard");
      case "ob-field":
        if (A.ob.field !== el.dataset.id) { A.ob.field = el.dataset.id; A.ob.role = ""; A.ob.field_level = ""; }
        sfx.select(); render(); return popSelected();
      case "ob-role": A.ob.role = roleList(catById(A.ob.field))[Number(el.dataset.i)].name; sfx.select(); render(); return popSelected();
      case "track":
        await loadCatalog();
        A.ob = { ...A.ob, field: A.st.role ? A.st.field : null, role: A.st.role || "" };
        A.trackStep = 0; return go("track");
      case "track-next": A.trackStep = 1; return go("track");
      case "track-back": A.trackStep = 0; A.dir = "back"; return go("track");
      case "track-save":
        A.st = await api("/api/profile", { field: A.ob.field || "", role: A.ob.field ? A.ob.role : "" });
        A.dir = "back"; return go("path");
      case "track-kit": return openEngine(A.st.field, A.st.role);
      case "track-lesson": return startTrack(Number(el.dataset.u));
      case "begin-lesson": return startBegin(Number(el.dataset.u));
      case "intro-toggle": { const v = document.querySelector(".intro .begin-video"); if (v) v.pause(); A.introOpen = !v; return render(); }
      case "begin-toggle": { const v = document.querySelector(".begin-video"); if (v) v.pause(); A.begOpen = !document.querySelector(".begin.track"); return render(); }
      case "ob-lang": A.ob.lang = el.dataset.id; A.err = ""; sfx.select(); render(); return popSelected();
      case "ob-set": A.ob[el.dataset.k] = el.dataset.k === "goal" ? Number(el.dataset.v) : el.dataset.v; sfx.select(); render(); return popSelected();
      case "ob-finish":
      case "ob-place": {
        A.st = await api("/api/profile", { lang: A.ob.lang, goal: A.ob.goal, motivation: A.ob.motivation, experience: A.ob.experience,
          field: A.ob.field || "", role: A.ob.field ? A.ob.role : "", field_level: A.ob.field ? A.ob.field_level : "", onboarded: action === "ob-finish" });
        await loadCourse(A.ob.lang);
        return action === "ob-place" ? startPlacement() : A.ob.experience === "new" ? startPrimer() : startLesson(0);
      }
      case "pick": if (!L.fb) { L.sel = Number(el.dataset.i); sfx.select(); render(); popSelected(); } return;
      case "place": if (!L.fb) { L.placed.push(Number(el.dataset.i)); sfx.select(); render(); vfx.play(root.querySelector(".zone .gd-tile:last-child"), "fx-pop"); } return;
      case "unplace": if (!L.fb) { L.placed.splice(Number(el.dataset.k), 1); sfx.unselect(); render(); } return;
      case "check": return check();
      case "hint": {
        if (!L || L.fb || L.hint) return;
        const id = L.cur.id, show = () => {
          L.hint = true; L.paid.add(id);
          const box = root.querySelector(".hint-slot");
          if (box) box.outerHTML = `<p class="t-small hint">${inlineCode(L.cur.hint)}</p>`;
          root.querySelector("[data-input]")?.focus();
        };
        if (L.paid.has(id)) return show();
        try {
          const r = await api("/api/hint", {});
          A.st.gems = r.gems;
          const g = root.querySelector(".gd-chip--gems span:not(.gd-chip__label)");
          if (g) g.textContent = r.gems;
          sfx.select(); show();
        } catch (e) {
          const m = root.querySelector(".hint-msg"); if (m) m.textContent = e.message;
        }
        return;
      }
      case "continue": return advance();
      case "retry":
        if (!L?.fb?.retry) return;
        L.fb = null; render();
        return;
      case "primer": return startPrimer();
      case "define": return showDefinition(el);
      case "fifty": {
        if (!L || L.fb || L.hidden.size) return;
        const e = L.cur, key = e.id + ":5050";
        const show = () => {
          L.paid.add(key);
          const wrong = shuffle(e.options.map((_, i) => i).filter((i) => i !== e.answer)).slice(0, 2);
          wrong.forEach((i) => L.hidden.add(i));
          if (L.sel != null && L.hidden.has(L.sel)) L.sel = null;
          sfx.select(); render();
        };
        if (L.paid.has(key)) return show();
        try {
          const r = await api("/api/hint", {});
          A.st.gems = r.gems; show();
        } catch (err) { const m = root.querySelector(".hint-msg"); if (m) m.textContent = err.message; }
        return;
      }
      case "profile": A.err = ""; return go("profile");
      case "ui-lang": A.uiBack = A.view === "uilang" ? A.uiBack : A.view; return go("uilang");
      case "ui-back": return go(A.uiBack || (A.st?.onboarded ? "path" : "onboard"));
      case "set-ui-lang": if (el.dataset.code !== I18N.lang) I18N.set(el.dataset.code); return;
      case "buy": {
        try {
          A.st = await api("/api/buy", { item: el.dataset.item });
          A.err = ""; sfx.unlock?.();
          // Back into the lesson at the next question (the missed one is already queued).
          if (el.dataset.resume && A.lesson) { nextItem(); if (!A.lesson.cur) return finishSession(); return go("lesson"); }
          render();
          vfx.play(root.querySelector(el.dataset.item === "hearts" ? ".gd-chip--hearts" : ".stats .stat:last-child"), "fx-squash");
        } catch (err) { A.err = err.message; render(); }
        return;
      }
      case "quit":
        if (L.mode === "placement") return finishPlacement();
        if (L.cleared === 0 || L.track?.free || confirm("Quit this lesson? Your answers so far still count toward reviews.")) return go(A.st.onboarded ? "path" : "path");
        return;
      case "lesson": case "lesson-here": return startLesson(Number(el.dataset.u));
      case "review": return startReview();
      case "to-streak": go("streak"); return streakFx();
      case "to-path":
        if (!A.st.onboarded) A.st = await api("/api/profile", { onboarded: true });
        go("path");
        return unlockFx();
      case "switch": A.ob.lang = A.st.lang; A.err = ""; return go("switch");
      case "engines":
        await loadCatalog();
        if (A.view === "roles") A.dir = "back";
        return go("engines");
      case "workshop": case "ws-add": case "ws-import": case "ws-export": case "ws-get": case "ws-del": case "ws-open": return wsAct(action, el);
      case "eng-cat": sfx.select(); return openEngine(el.dataset.id);
      case "eng-role":
        A.eng.project.role = roleList(catById(A.eng.cat))[Number(el.dataset.i)].name;
        sfx.select();
        return go("engine");
      case "switch-go":
        A.st = await api("/api/profile", { lang: A.ob.lang });
        await loadCourse(A.ob.lang);
        return go("path");
      case "theme": {
        const dark = el.checked;
        document.documentElement.dataset.theme = dark ? "dark" : "light";
        // Picking a theme by hand stops it following the system.
        localStorage.setItem("codelingo-theme", dark ? "dark" : "light");
        return;
      }
      case "fullscreen": CLFull.toggle(el.checked); return;
      case "sound":
        FX.setMuted(!el.checked);
        if (el.checked) sfx.select();
        return;
      case "discord":
        A.st = await api("/api/profile", { discord: el.checked });
        lastPresence = "";
        return presence();
      case "reset":
        if (!confirm("Reset all progress? Your streak, XP and reviews are cleared.")) return;
        A.st = await api("/api/reset", {});
        A.ob = {}; A.obStep = 0; A.course = null;
        return go("onboard");
    }
  }

  const popSelected = () => vfx.play(root.querySelector(".gd-tile--selected"), "fx-pop");

  // A small card under an underlined word with its plain meaning. Tap anywhere to close.
  function closeDefinition() { document.querySelector(".def-pop")?.remove(); }
  function showDefinition(el) {
    const key = el.dataset.t, text = window.Learn?.GLOSS?.[key];
    closeDefinition();
    if (!text) return;
    const pop = document.createElement("div");
    pop.className = "def-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", key);
    pop.innerHTML = `<p class="t-body def-pop__term">${esc(el.textContent)}</p><p class="t-small">${esc(text)}</p>`;
    document.body.appendChild(pop);
    const r = el.getBoundingClientRect(), w = Math.min(300, window.innerWidth - 24);
    pop.style.width = w + "px";
    pop.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + "px";
    const below = r.bottom + 8 + pop.offsetHeight < window.innerHeight;
    pop.style.top = (below ? r.bottom + 8 : r.top - 8 - pop.offsetHeight) + window.scrollY + "px";
    vfx.play(pop, "fx-pop");
    setTimeout(() => document.addEventListener("pointerdown", (ev) => { if (!pop.contains(ev.target)) closeDefinition(); }, { once: true }), 0);
  }
  // After finishing a unit, the next node on the path lights up with a sound.
  function unlockFx() {
    const u = A.justUnlocked; A.justUnlocked = null;
    if (u == null) return;
    const n = root.querySelector(`.gd-node[data-u="${u}"]:not([disabled])`);
    if (!n) return;
    n.closest(".step")?.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(() => { sfx.unlock(); vfx.play(n, "fx-unlock"); vfx.spark(n, null, 10); }, 450);
  }

  // Buttons tick quietly. The ones pressed on every question stay silent: their result
  // (right, wrong, next screen) already makes a sound.
  const SILENT = ["check", "continue", "pick", "place", "unplace", "define", "retry", "fifty"];
  root.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-action]");
    if (!el || el.disabled || el.tagName === "INPUT") return;
    if (el.matches(".gd-btn, .icon-btn, .link-btn, .gd-node") && !SILENT.includes(el.dataset.action)) sfx.tap();
    act(el.dataset.action, el).catch((e) => { A.err = e.message; render(); });
  });
  // Files dropped anywhere on the workshop page are added like "Add files".
  root.addEventListener("dragover", (ev) => {
    if (A.view !== "workshop" || ![...(ev.dataTransfer?.types || [])].includes("Files")) return;
    ev.preventDefault(); root.querySelector(".ws-add")?.classList.add("is-drop");
  });
  root.addEventListener("dragleave", (ev) => { if (!root.contains(ev.relatedTarget)) root.querySelector(".ws-add")?.classList.remove("is-drop"); });
  root.addEventListener("drop", (ev) => {
    if (A.view !== "workshop" || !ev.dataTransfer?.files?.length) return;
    ev.preventDefault();
    const f = ev.dataTransfer.files, clws = [...f].filter((x) => /\.clws$/i.test(x.name));
    if (clws.length) for (const c of clws) wsAct("ws-import", { files: [c] }).catch((e) => { A.err = e.message; render(); });
    const rest = [...f].filter((x) => !/\.clws$/i.test(x.name));
    if (rest.length) wsAct("ws-add", { files: rest }).catch((e) => { A.err = e.message; render(); });
  });
  // F11 in the desktop app (browsers handle their own F11). The switch follows the real state.
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "F11" && window.ipc && window.CLFull) { ev.preventDefault(); CLFull.toggle(); }
  });
  window.CLFull?.onChange((on) => { const t = root.querySelector('[data-action="fullscreen"]'); if (t) t.checked = on; });
  root.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.dataset.wsSel) { A.ws.sel = { ...(A.ws.sel || {}), [t.dataset.wsSel]: t.checked }; return render(); }
    if (t.matches("[data-ws-field]")) { A.ws.field = t.value; return; }
    const el = ev.target.closest("input[data-action]");
    if (el) act(el.dataset.action, el);
  });
  root.addEventListener("submit", async (ev) => {
    const lf = ev.target.closest("[data-form=ui-lang]");
    if (lf) {
      ev.preventDefault();
      const name = new FormData(lf).get("name").toString().trim();
      if (name) I18N.custom(name);
      return;
    }
    const form = ev.target.closest("[data-form=build]");
    if (!form) return;
    ev.preventDefault();
    const name = new FormData(form).get("name").toString().trim();
    if (!name || A.building) return;
    A.building = true; A.err = ""; render();
    try {
      const { id } = await api("/api/generate", { name });
      A.langs = await api("/api/languages");
      A.ob.lang = id;
    } catch (e) { A.err = e.message; }
    A.building = false; render();
  });

  // Typing an answer updates state without re-rendering, so the caret never jumps.
  let typingTimer = 0;
  root.addEventListener("input", (ev) => {
    if (ev.target.matches("[data-ws-note]")) { A.ws.note = ev.target.value; return; }
    const el = ev.target, L = A.lesson;
    if (!el.matches("[data-input]") || !L || L.fb) return;
    L.text = el.value;
    if (el.tagName === "TEXTAREA") el.rows = Math.max(1, el.value.split("\n").length);
    const b = root.querySelector('[data-action="check"]');
    if (b) b.disabled = !el.value.trim();
    tabMood("typing");
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => { if (A.lesson && !A.lesson.fb) tabMood("idle"); }, 900);
  });

  // A small code editor: Tab indents, Shift + Tab outdents, a new line keeps the
  // indent (and adds one after a line that opens a block). Escape leaves the editor.
  const insertText = (el, text) => {
    if (!document.execCommand("insertText", false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
  };
  root.addEventListener("keydown", (ev) => {
    const el = ev.target;
    if (!el.matches?.("[data-input]") || ev.isComposing) return;
    if (ev.key === "Escape") { ev.preventDefault(); el.blur(); return; }
    if (ev.key === "Enter" && (!ev.shiftKey || el.tagName === "INPUT")) {
      ev.preventDefault();
      root.querySelector("[data-primary]:not([disabled])")?.click();
      return;
    }
    if (el.tagName !== "TEXTAREA" || el.readOnly || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const ind = A.course?.lang?.indent || "    ";
    const v = el.value, s = el.selectionStart;
    const ls = v.lastIndexOf("\n", s - 1) + 1;
    if (ev.key === "Tab" && !ev.shiftKey) { ev.preventDefault(); insertText(el, ind); }
    else if (ev.key === "Tab") {
      ev.preventDefault();
      const n = (v.slice(ls).match(new RegExp(`^ {1,${ind.length}}`)) || [""])[0].length;
      if (!n) return;
      el.setSelectionRange(ls, ls + n);
      if (!document.execCommand("delete")) { el.setRangeText("", ls, ls + n, "start"); el.dispatchEvent(new Event("input", { bubbles: true })); }
      const c = Math.max(ls, s - n); el.setSelectionRange(c, c);
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      const line = v.slice(ls, s);
      let pad = line.match(/^\s*/)[0];
      if (/(\{|:|\bdo|\bthen)\s*$/.test(line)) pad += ind;
      insertText(el, "\n" + pad);
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA" || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "Enter") {
      const p = root.querySelector("[data-primary]:not([disabled])");
      if (p) { ev.preventDefault(); p.click(); }
      return;
    }
    const n = Number(ev.key);
    if (n >= 1 && n <= 9) {
      const opts = root.querySelectorAll(".options .gd-tile:not([disabled]), .bank .gd-tile:not([disabled])");
      if (opts[n - 1]) { ev.preventDefault(); opts[n - 1].click(); }
    }
    if (ev.key === "Escape" && document.querySelector(".def-pop")) { closeDefinition(); return; }
    if (ev.key === "Escape" && A.view === "lesson") act("quit");
  });

  // ---------- splash ----------
  // Covers the window while progress and the course load. Each real step moves the bar,
  // so it never runs ahead of the work. When everything is in, Tab hops and, at the top
  // of the hop, the whole sheet lifts off the window like a page, showing the first screen.
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const splashEl = document.getElementById("splash");
  const splashAt = performance.now();
  if (splashEl) splashEl.innerHTML = `<div class="splash__body">
      ${mascot("typing", 128)}
      <h1 class="t-display splash__word">Codelingo</h1>
      <div class="gd-progress splash__bar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="12"><div class="gd-progress__fill" style="width:12%"></div></div>
      <p class="splash__line"><span class="splash__text">Reading your progress</span><span class="caret"></span></p>
    </div>`;
  function splashStep(pct, text) {
    if (!splashEl) return;
    splashEl.querySelector(".gd-progress__fill").style.width = `${pct}%`;
    splashEl.querySelector(".splash__bar").setAttribute("aria-valuenow", pct);
    splashEl.querySelector(".splash__text").textContent = text;
  }
  // `show` renders the first screen; it runs as the sheet starts to lift, so that
  // screen's entrance plays where you can see it.
  async function splashDone(show, failed = false) {
    if (!splashEl) return show();
    // A splash that flashes for one frame reads as a glitch, so it stays up long enough to read.
    const left = 700 - (performance.now() - splashAt);
    if (left > 0) await sleep(left);
    const tab = splashEl.querySelector(".tab");
    if (!failed) {
      splashStep(100, "Ready");
      await sleep(360);
      tab.setAttribute("class", "tab tab--right");
      vfx.play(tab, "tab-hop");
      sfx.learn();
      await sleep(reduced ? 200 : 190);
    }
    splashEl.classList.add(failed ? "splash--fade" : "splash--out");
    A.dir = failed ? "" : "reveal";
    show();
    await sleep(reduced || failed ? 260 : 560);
    splashEl.remove();
  }

  I18N?.on(() => { if (A.view === "uilang") render(); });

  async function boot() {
    A.view = "loading"; render();
    try {
      [A.st, A.langs] = await Promise.all([api("/api/state"), api("/api/languages"), loadCatalog(), I18N?.ready]);
      if (A.st.onboarded && A.st.lang) {
        splashStep(62, `Opening ${A.langs.find((l) => l.id === A.st.lang)?.name || "your course"}`);
        await loadCourse(A.st.lang);
        await splashDone(() => go("path"));
      } else {
        A.ob = { lang: A.st.lang || null, goal: A.st.goal || 20 };
        A.obStep = 0;
        await splashDone(() => go("onboard"));
      }
    } catch (e) { A.err = e.message; splashDone(() => go("error"), true); }
  }
  boot();
})();
