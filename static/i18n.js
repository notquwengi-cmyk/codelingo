// Codelingo in any spoken language.
//
// The app is written in English. Rather than wrapping every string, this file watches the
// page and swaps each piece of text for its translation as it appears. A "piece" is a whole
// sentence-level element, so word order can change: inline parts travel as numbered tags.
//   Write the <1>moment</1> of a force as code. The force is <2/> (N).
// <k>…</k> wraps a short inline element whose words are translated in context (an underlined
// glossary word); <k/> is an element kept exactly as it is (code, icons, inputs). Numbers
// become {0}, {1}… so "3 in a row" and "7 in a row" share one translation.
//
// Code is never translated: <code>, <pre>, .mono, inputs and the engine's editors are skipped.
// Translations come from a built-in pack for the interface, then from the server, which keeps
// a cache per language and asks Claude for anything missing (when an API key is set).
(() => {
  "use strict";
  const LANGS = [
    ["en", "English", "English"], ["zh", "中文（简体）", "Chinese (Simplified)"], ["zh-Hant", "中文（繁體）", "Chinese (Traditional)"],
    ["es", "Español", "Spanish"], ["hi", "हिन्दी", "Hindi"], ["ar", "العربية", "Arabic"], ["pt", "Português", "Portuguese"],
    ["bn", "বাংলা", "Bengali"], ["ru", "Русский", "Russian"], ["ja", "日本語", "Japanese"], ["de", "Deutsch", "German"],
    ["fr", "Français", "French"], ["tr", "Türkçe", "Turkish"], ["el", "Ελληνικά", "Greek"], ["ko", "한국어", "Korean"],
    ["it", "Italiano", "Italian"], ["vi", "Tiếng Việt", "Vietnamese"], ["id", "Bahasa Indonesia", "Indonesian"],
    ["pl", "Polski", "Polish"], ["uk", "Українська", "Ukrainian"], ["nl", "Nederlands", "Dutch"], ["fa", "فارسی", "Persian"],
    ["ur", "اردو", "Urdu"], ["th", "ไทย", "Thai"], ["he", "עברית", "Hebrew"], ["sv", "Svenska", "Swedish"],
    ["cs", "Čeština", "Czech"], ["ro", "Română", "Romanian"], ["hu", "Magyar", "Hungarian"], ["fi", "Suomi", "Finnish"],
    ["da", "Dansk", "Danish"], ["no", "Norsk", "Norwegian"], ["ms", "Bahasa Melayu", "Malay"], ["tl", "Filipino", "Filipino"],
    ["sw", "Kiswahili", "Swahili"], ["ta", "தமிழ்", "Tamil"], ["te", "తెలుగు", "Telugu"], ["mr", "मराठी", "Marathi"],
    ["pa", "ਪੰਜਾਬੀ", "Punjabi"], ["gu", "ગુજરાતી", "Gujarati"], ["bg", "Български", "Bulgarian"], ["sr", "Српски", "Serbian"],
    ["hr", "Hrvatski", "Croatian"], ["sk", "Slovenčina", "Slovak"], ["az", "Azərbaycan", "Azerbaijani"], ["kk", "Қазақ", "Kazakh"],
    ["uz", "Oʻzbek", "Uzbek"], ["ka", "ქართული", "Georgian"], ["hy", "Հայերեն", "Armenian"], ["am", "አማርኛ", "Amharic"],
    ["ha", "Hausa", "Hausa"], ["yo", "Yorùbá", "Yoruba"], ["zu", "isiZulu", "Zulu"], ["ca", "Català", "Catalan"],
  ];
  const RTL = new Set(["ar", "he", "fa", "ur", "ps", "sd", "ug", "yi", "dv", "ckb"]);
  const KEY = "codelingo-ui-lang";
  const SKIP = ".gd-tile__key, code, pre, kbd, samp, textarea, script, style, svg, canvas, .mono, .code, [data-no-tr], [contenteditable]";
  const INLINE = new Set(["A", "ABBR", "B", "BR", "BUTTON", "CODE", "EM", "I", "IMG", "INPUT", "KBD", "MARK", "S", "SMALL", "SPAN", "STRONG", "SUB", "SUP", "SVG", "U", "SELECT"]);
  const PAIRED = new Set(["A", "ABBR", "B", "BUTTON", "EM", "I", "MARK", "S", "SMALL", "SPAN", "STRONG", "SUB", "SUP", "U"]);
  const LETTER = /\p{L}/u;

  let lang = localStorage.getItem(KEY) || "en";
  let name = localStorage.getItem(KEY + "-name") || "";
  let dict = new Map();          // source key -> translation
  const outputs = new Set();     // every translation written, so it's never mistaken for English
  const wanted = new Set();      // keys waiting for the server
  const failed = new Set();      // keys the server couldn't translate this session
  let status = { busy: false, error: "", missing: 0 };
  let observer = null, timer = 0, inflight = false, applying = false;
  const listeners = new Set();

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const info = (code) => LANGS.find((l) => l[0] === code);
  const isOn = () => lang !== "en";
  const skipEl = (el) => el.closest(SKIP) || (el.tagName === "INPUT" && el.classList.contains("mono"));

  // Numbers out, placeholders in. Returns the key and the numbers to put back.
  // The tag markers <1>, </1> and <2/> are left alone.
  function numbered(s) {
    const nums = [];
    const key = s.replace(/<\/?\d+\/?>|\d+(?:[.,:]\d+)*/g, (m) => (m[0] === "<" ? m : `{${nums.push(m) - 1}}`));
    return { key, nums };
  }
  const putNums = (s, nums) => s.replace(/\{(\d+)\}/g, (m, i) => (nums[i] ?? m));

  function lookup(key) {
    if (dict.has(key)) return dict.get(key);
    if (!failed.has(key) && !wanted.has(key)) { wanted.add(key); schedule(); }
    return null;
  }

  // ---------- reading and writing the page ----------
  // A run is a stretch of text and inline elements between block elements: one sentence or
  // a few, read and translated together so the words can move around.
  const inline = (n) => n.nodeType === 3 || (n.nodeType === 1 && INLINE.has(n.tagName));
  function runs(el) {
    const out = [];
    let cur = [];
    for (const n of el.childNodes) {
      if (inline(n)) cur.push(n);
      else { if (cur.length) out.push(cur); cur = []; }
    }
    if (cur.length) out.push(cur);
    return out;
  }
  const simple = (el) => PAIRED.has(el.tagName) && !el.matches(SKIP) && [...el.childNodes].every((n) => n.nodeType === 3);

  function serialize(nodes) {
    const parts = [], kids = [];
    for (const n of nodes) {
      if (n.nodeType === 3) parts.push(esc(n.nodeValue));
      else if (n.nodeType === 1) {
        const k = kids.push(n);
        parts.push(simple(n) && LETTER.test(n.textContent) ? `<${k}>${esc(n.textContent)}</${k}>` : `<${k}/>`);
      }
    }
    return { src: parts.join(""), kids };
  }

  function build(out, kids) {
    const frag = document.createDocumentFragment();
    const re = /<(\d+)>([\s\S]*?)<\/\1>|<(\d+)\/>/g;
    let at = 0, m;
    const used = new Set();
    while ((m = re.exec(out))) {
      if (m.index > at) frag.append(unesc(out.slice(at, m.index)));
      const k = Number(m[1] || m[3]), node = kids[k - 1];
      if (node && !used.has(k)) {
        used.add(k);
        if (m[1]) node.textContent = unesc(m[2]);
        frag.append(node);
      }
      at = re.lastIndex;
    }
    if (at < out.length) frag.append(unesc(out.slice(at)));
    // Anything the translation dropped stays, so no button or input ever goes missing.
    kids.forEach((n, i) => { if (!used.has(i + 1)) frag.append(" ", n); });
    return frag;
  }

  // Returns true when the run is in the target language (just translated, or already was).
  function doRun(nodes) {
    if (!nodes.some((n) => n.nodeType === 3 && LETTER.test(n.nodeValue))) return false;
    const parent = nodes[0].parentNode;
    if (!parent || outputs.has(norm(nodes.map((n) => n.textContent).join("")))) return true;
    const { src, kids } = serialize(nodes);
    const body = norm(src);
    if (!body) return false;
    const { key, nums } = numbered(body);
    const t = lookup(key);
    if (t == null) return false;
    const lead = src.match(/^\s*/)[0], tail = src.match(/\s*$/)[0];
    const mark = document.createTextNode("");
    parent.insertBefore(mark, nodes[0]);
    const frag = build(lead + putNums(t, nums) + tail, kids);
    outputs.add(norm(frag.textContent));
    nodes.forEach((n) => { if (n.nodeType === 3) n.remove(); });
    parent.replaceChild(frag, mark);
    return true;
  }

  function doAttrs(el) {
    for (const a of ["placeholder", "title", "aria-label", "alt"]) {
      const v = el.getAttribute(a);
      if (!v || !LETTER.test(v) || outputs.has(norm(v))) continue;
      if (a === "placeholder" && el.classList.contains("mono")) continue;
      const { key, nums } = numbered(esc(norm(v)));
      const t = lookup(key);
      if (t != null) { const out = unesc(putNums(t, nums)).replace(/<\/?\d+\/?>/g, ""); el.setAttribute(a, out); outputs.add(norm(out)); }
    }
  }

  function scan(el) {
    if (el.nodeType !== 1 || skipEl(el)) return;
    doAttrs(el);
    for (const run of runs(el)) {
      const done = doRun(run);
      // A word translated in its sentence is finished; anything bigger (a chip with an icon,
      // a button with a label) gets its own pass, and so does all of it if the run wasn't translated.
      for (const n of run) if (n.nodeType === 1) { if (done && simple(n)) doAttrs(n); else scan(n); }
    }
    for (const n of [...el.children]) if (!INLINE.has(n.tagName)) scan(n);
  }

  function apply(root = document.body) {
    if (!isOn() || applying) return;
    applying = true;
    try { scan(root); } finally { applying = false; }
  }

  function watch() {
    observer?.disconnect();
    if (!isOn()) return;
    observer = new MutationObserver((list) => {
      if (applying) return;
      applying = true;
      try {
        for (const m of list) {
          if (m.type === "childList") m.addedNodes.forEach((n) => n.nodeType === 1 ? scan(n) : n.nodeType === 3 && n.parentElement && !skipEl(n.parentElement) && scan(n.parentElement));
          else if (m.type === "characterData" && m.target.parentElement && !skipEl(m.target.parentElement)) scan(m.target.parentElement);
          else if (m.type === "attributes" && m.target.nodeType === 1) doAttrs(m.target);
        }
      } finally { applying = false; }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label", "alt"] });
  }

  // ---------- server ----------
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(flush, 120);
  }
  async function flush() {
    if (inflight || !wanted.size || !isOn()) return;
    const batch = [...wanted].slice(0, 60);
    inflight = true;
    setStatus({ busy: true });
    try {
      const r = await fetch("/api/translate", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang, name: name || info(lang)?.[2] || lang, items: batch }) });
      const v = await r.json().catch(() => ({}));
      const got = v.items || {};
      for (const k of batch) {
        wanted.delete(k);
        if (typeof got[k] === "string") dict.set(k, got[k]);
        else failed.add(k);
      }
      setStatus({ busy: false, error: v.error || (r.ok ? "" : "Translation failed."), missing: failed.size });
    } catch (e) {
      batch.forEach((k) => { wanted.delete(k); failed.add(k); });
      setStatus({ busy: false, error: "Couldn't reach the translator.", missing: failed.size });
    }
    inflight = false;
    apply();
    if (wanted.size) schedule();
  }
  function setStatus(s) { Object.assign(status, s); listeners.forEach((f) => f(status)); }

  async function load(code) {
    dict = new Map();
    failed.clear(); wanted.clear(); outputs.clear();
    if (code === "en") return;
    try {
      const v = await fetch(`/api/i18n?lang=${encodeURIComponent(code)}`).then((r) => r.json());
      for (const [k, t] of Object.entries(v.items || {})) dict.set(k, t);
      status.key = !!v.key;
    } catch { /* stays English until the server answers */ }
  }

  function setDoc() {
    document.documentElement.lang = lang === "en" ? "en" : lang.startsWith("x-") ? "" : lang;
    document.documentElement.dir = RTL.has(lang.split("-")[0]) ? "rtl" : "ltr";
  }

  // Switching reloads the page: English text that was already swapped can't be read back.
  async function set(code, label = "") {
    localStorage.setItem(KEY, code);
    if (label) localStorage.setItem(KEY + "-name", label); else localStorage.removeItem(KEY + "-name");
    location.reload();
  }

  // A language that isn't on the list, typed by name: "Basque", "Tagalog", "Klingon".
  function custom(label) {
    const clean = label.trim().slice(0, 40);
    const hit = LANGS.find((l) => [l[1], l[2], l[0]].some((x) => x.toLowerCase() === clean.toLowerCase()));
    if (hit) return set(hit[0]);
    const slug = clean.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    if (!slug) return;
    return set("x-" + slug, clean);
  }

  const ready = (async () => { setDoc(); await load(lang); watch(); apply(); })();

  window.I18N = {
    LANGS, get lang() { return lang; }, get name() { return name || info(lang)?.[2] || lang; },
    native: (code) => info(code)?.[1], set, custom, ready, apply, status, on: (f) => (listeners.add(f), () => listeners.delete(f)),
    // For building the built-in packs: every key the page has asked for so far.
    _keys: () => [...dict.keys(), ...wanted, ...failed],
  };
})();
