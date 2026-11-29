// CNC kit for the CNC engine: a G-code simulator with a controller dialect switch,
// crash checks, a speeds-and-feeds calculator, and lessons for every CNC role.
// Facts come from reports/CNC machining roles and curriculum.md. A lesson that rests
// on a gap in that research says so on its first screen.
(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sfx = (n) => { try { window.FX?.sfx?.[n]?.(); } catch (_) {} };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = (v, d = 4) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d);
  const PI = Math.PI, RAD = PI / 180;

  // ---------- controls ----------
  const DIALECTS = {
    mill: [
      { id: "fanuc", name: "Fanuc-style mill", note: "Uses the Haas mill codes. The research found no Fanuc mill manual, so check the differences on a real Fanuc." },
      { id: "haas", name: "Haas mill" },
      { id: "linuxcnc", name: "LinuxCNC mill" },
    ],
    lathe: [
      { id: "fanuc-a", name: "Fanuc lathe, G-code system A" },
      { id: "fanuc-b", name: "Fanuc lathe, G-code system B" },
      { id: "fanuc-c", name: "Fanuc lathe, G-code system C" },
      { id: "haas", name: "Haas lathe (system A codes)" },
      { id: "linuxcnc", name: "LinuxCNC lathe" },
    ],
  };
  const isFanuc = (d) => d.startsWith("fanuc");

  // G number -> [function, modal group]. Group "x" is one-shot (Fanuc group 00).
  function gmap(machine, dialect) {
    const m = {
      0: ["RAPID", "mot"], 1: ["LINE", "mot"], 2: ["CW", "mot"], 3: ["CCW", "mot"], 4: ["DWELL", "x"],
      17: ["XY", "pl"], 18: ["ZX", "pl"], 19: ["YZ", "pl"], 28: ["HOME", "x"], 53: ["MACH", "x"],
      40: ["COMP0", "comp"], 41: ["COMPL", "comp"], 42: ["COMPR", "comp"], 80: ["CANCEL", "mot"],
    };
    for (let i = 54; i <= 59; i++) m[i] = ["WCS", "wcs"];
    const put = (o) => Object.assign(m, o);
    if (machine === "mill") {
      put({ 20: ["INCH", "un"], 21: ["MM", "un"], 43: ["TLO", "tlo"], 44: ["TLO", "tlo"], 49: ["TLO0", "tlo"],
        90: ["ABS", "dist"], 91: ["INC", "dist"], 94: ["PERMIN", "feed"], 95: ["PERREV", "feed"], 98: ["RETINIT", "ret"], 99: ["RETR", "ret"], 92: ["SETCOORD", "x"] });
      for (const c of [73, 81, 82, 83, 84, 85, 86, 89]) m[c] = ["CYC", "mot"];
      if (dialect === "linuxcnc") { m["59.1"] = m["59.2"] = m["59.3"] = ["WCS", "wcs"]; put({ 96: ["CSS", "css"], 97: ["RPM", "css"] }); }
      return m;
    }
    put({ 96: ["CSS", "css"], 97: ["RPM", "css"] });
    if (dialect === "fanuc-a" || dialect === "haas") {
      put({ 20: ["INCH", "un"], 21: ["MM", "un"], 32: ["THREAD", "mot"], 50: ["SETCOORD", "x"], 70: ["FINISH", "x"], 71: ["ROUGH", "x"], 72: ["ROUGHF", "x"],
        73: ["PATTERN", "x"], 74: ["PECKF", "x"], 75: ["GROOVE", "x"], 76: ["THREADM", "x"], 90: ["OD", "mot"], 92: ["THREADC", "mot"], 94: ["FACEC", "mot"],
        98: ["PERMIN", "feed"], 99: ["PERREV", "feed"] });
      if (dialect === "haas") for (let i = 110; i <= 129; i++) m[i] = ["WCS", "wcs"], (m[154] = ["WCS", "wcs"]);
    } else if (dialect === "fanuc-b") {
      put({ 20: ["INCH", "un"], 21: ["MM", "un"], 33: ["THREAD", "mot"], 92: ["SETCOORD", "x"], 70: ["FINISH", "x"], 71: ["ROUGH", "x"], 72: ["ROUGHF", "x"],
        73: ["PATTERN", "x"], 74: ["PECKF", "x"], 75: ["GROOVE", "x"], 76: ["THREADM", "x"], 77: ["OD", "mot"], 78: ["THREADC", "mot"], 79: ["FACEC", "mot"],
        90: ["ABS", "dist"], 91: ["INC", "dist"], 94: ["PERMIN", "feed"], 95: ["PERREV", "feed"], 98: ["RETNOOP", "ret"], 99: ["RETNOOP", "ret"] });
    } else if (dialect === "fanuc-c") {
      put({ 70: ["INCH", "un"], 71: ["MM", "un"], 33: ["THREAD", "mot"], 92: ["SETCOORD", "x"], 72: ["FINISH", "x"], 73: ["ROUGH", "x"], 74: ["ROUGHF", "x"],
        75: ["PATTERN", "x"], 76: ["PECKF", "x"], 77: ["GROOVE", "x"], 78: ["THREADM", "x"], 20: ["OD", "mot"], 21: ["THREADC", "mot"], 24: ["FACEC", "mot"],
        90: ["ABS", "dist"], 91: ["INC", "dist"], 94: ["PERMIN", "feed"], 95: ["PERREV", "feed"], 98: ["RETNOOP", "ret"], 99: ["RETNOOP", "ret"] });
    } else {
      put({ 7: ["DIAM", "diam"], 8: ["RADIUS", "diam"], 20: ["INCH", "un"], 21: ["MM", "un"], 33: ["THREAD", "mot"], 76: ["THREADM", "x"],
        43: ["TLO", "tlo"], 49: ["TLO0", "tlo"], 90: ["ABS", "dist"], 91: ["INC", "dist"], 94: ["PERMIN", "feed"], 95: ["PERREV", "feed"],
        98: ["RETNOOP", "ret"], 99: ["RETNOOP", "ret"], 70: ["NOSIM", "x"], 71: ["NOSIM", "x"], 72: ["NOSIM", "x"] });
      for (const c of [73, 81, 82, 83, 84, 85, 86, 89]) m[c] = ["NOSIM", "x"];
    }
    return m;
  }
  const CYCLE_NAMES = { 81: "drill", 82: "drill with dwell", 83: "peck drill", 73: "chip-break drill", 84: "tap", 85: "bore, feed out", 86: "bore, spindle stop", 89: "bore with dwell, feed out" };

  // ---------- parser ----------
  const WORD = /([A-Z])\s*([+-]?(?:\d+\.?\d*|\.\d+))/y;
  function parseLine(raw) {
    let s = raw.replace(/\([^)]*\)/g, " ");
    const semi = s.indexOf(";"); if (semi >= 0) s = s.slice(0, semi);
    s = s.trim().toUpperCase();
    if (!s || s === "%") return null;
    const b = { g: [], m: [], w: {}, dot: {}, skip: false };
    if (s.includes("(")) return { err: "A comment is open. Close it with )." };
    if (s[0] === "/") { b.skip = true; s = s.slice(1); }
    let i = 0;
    while (i < s.length) {
      if (s[i] === " " || s[i] === "\t") { i++; continue; }
      WORD.lastIndex = i;
      const mt = WORD.exec(s);
      if (!mt) return { err: `Can't read "${s.slice(i, i + 12)}". Every word is a letter and a number, like X1.5.` };
      const L = mt[1], v = parseFloat(mt[2]);
      if (L === "G") b.g.push({ n: String(+v), v });
      else if (L === "M") b.m.push(Math.round(v));
      else {
        if (L in b.w) return { err: `${L} appears twice in one block.` };
        b.w[L] = v; b.dot[L] = mt[2].includes(".");
      }
      i = WORD.lastIndex;
    }
    return b;
  }

  // ---------- interpreter ----------
  function defaults(machine) {
    return machine === "mill"
      ? { machine: "mill", dialect: "haas", units: "inch", stock: { w: 4, d: 3, h: 1, zero: "corner", tool: 0.5 }, program: "", blockDelete: false, done: {} }
      : { machine: "lathe", dialect: "fanuc-a", units: "inch", stock: { dia: 2, len: 3 }, program: "", blockDelete: false, done: {} };
  }
  function homeOf(cfg) {
    const inch = cfg.units === "inch";
    if (cfg.machine === "mill") return { x: 0, y: 0, z: inch ? 5 : 125 };
    return { x: (cfg.stock.dia + (inch ? 4 : 100)) / 2, z: inch ? 4 : 100 };
  }
  function stockBox(cfg) {
    const s = cfg.stock;
    if (cfg.machine === "mill") {
      const cx = s.zero === "corner" ? s.w / 2 : 0, cy = s.zero === "corner" ? s.d / 2 : 0;
      return { x0: cx - s.w / 2, x1: cx + s.w / 2, y0: cy - s.d / 2, y1: cy + s.d / 2, z0: -s.h, z1: 0, cx, cy };
    }
    return { r: s.dia / 2, z0: -s.len, z1: 0 };
  }

  // ---------- material ----------
  // What is left of the stock, so the simulator knows what has been cut. The mill keeps a
  // height map of the top face, cut by a flat end mill of the stock card's diameter. The
  // lathe keeps the radius left at each Z, cut by a square tip TIP wide that sits toward +Z
  // of the programmed point (a right-hand turning tool). Thread passes aren't carved.
  // Rapids are checked against this, so a rapid through a pocket you've cut is fine.
  const TIP = (cfg) => (cfg.units === "inch" ? 0.2 : 5);
  function makeCut(cfg) {
    const s = cfg.stock, e = 1e-4, b = stockBox(cfg);
    if (cfg.machine === "mill") {
      const R = (s.tool || 0) / 2, cell = Math.max(s.w, s.d) / 160;
      const nx = Math.max(2, Math.round(s.w / cell)), ny = Math.max(2, Math.round(s.d / cell));
      const dx = s.w / nx, dy = s.d / ny, h = new Float32Array(nx * ny);
      const top = (x, y) => { const i = Math.floor((x - b.x0) / dx), j = Math.floor((y - b.y0) / dy); return i < 0 || j < 0 || i >= nx || j >= ny ? null : h[j * nx + i]; };
      const ring = [[0, 0]];
      for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * PI; ring.push([Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98], [Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5]); }
      const solid = (p) => {
        if (p[2] >= -e || p[2] <= b.z0 + e) return false;
        for (const [ox, oy] of ring) { const t = top(p[0] + ox, p[1] + oy); if (t != null && p[2] < t - e) return true; }
        return false;
      };
      const dot = (x, y, z) => {
        if (z >= 0) return;
        z = Math.max(z, b.z0);
        const r = Math.max(R, dx / 2), rr = r * r;
        const i0 = Math.max(0, Math.floor((x - r - b.x0) / dx)), i1 = Math.min(nx - 1, Math.floor((x + r - b.x0) / dx));
        const j0 = Math.max(0, Math.floor((y - r - b.y0) / dy)), j1 = Math.min(ny - 1, Math.floor((y + r - b.y0) / dy));
        for (let j = j0; j <= j1; j++) {
          const cy = b.y0 + (j + 0.5) * dy - y;
          for (let i = i0; i <= i1; i++) { const cx = b.x0 + (i + 0.5) * dx - x; if (cx * cx + cy * cy <= rr) { const k = j * nx + i; if (z < h[k]) h[k] = z; } }
        }
      };
      const stamp = (pts) => {
        const step = Math.min(dx, dy) / 2;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], c = pts[i];
          if (a[2] >= 0 && c[2] >= 0) continue;
          const n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / step));
          for (let k = 0; k <= n; k++) { const t = k / n; dot(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t); }
        }
      };
      const removed = () => { let v = 0; for (const z of h) v -= z; return v * dx * dy; };
      return { mill: true, nx, ny, dx, dy, b, h, solid, stamp, removed, depth: s.h };
    }
    const N = 300, dz = s.len / N, r = new Float32Array(N).fill(b.r), tip = TIP(cfg);
    const idx = (z) => Math.floor((z - b.z0) / dz);
    const solid = (p) => {
      if (p[0] >= -e || p[0] <= b.z0 + e) return false;
      const i = idx(p[0]);
      return i >= 0 && i < N && Math.abs(p[1]) < r[i] - e;
    };
    const dot = (z, x) => {
      x = Math.abs(x);
      if (x >= b.r) return;
      const i0 = Math.max(0, idx(z)), i1 = Math.min(N - 1, idx(z + tip));
      for (let i = i0; i <= i1; i++) if (x < r[i]) r[i] = x;
    };
    const stamp = (pts) => {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], c = pts[i];
        const n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / (dz / 2)));
        for (let k = 0; k <= n; k++) { const t = k / n; dot(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t); }
      }
    };
    const removed = () => { let v = 0; for (const x of r) v += PI * (b.r * b.r - x * x); return v * dz; };
    return { mill: false, N, dz, b, r, solid, stamp, removed, tip };
  }
  const CARVES = { feed: 1, drill: 1 };

  // A triangle list for the 3D view, in engine units (k per stock unit).
  function cutMesh(cut, k) {
    const out = [];
    const tri = (a, b, c) => out.push(...a, ...b, ...c);
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    if (cut.mill) {
      const { nx, ny, dx, dy, b, h } = cut;
      const P = (x, y, z) => [x * k, z * k, -y * k];
      const X = (i) => b.x0 + i * dx, Y = (j) => b.y0 + j * dy, H = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? null : h[j * nx + i]);
      // Top faces, one quad per run of equal height along a row.
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) {
        const z = h[j * nx + i]; let e = i;
        while (e + 1 < nx && h[j * nx + e + 1] === z) e++;
        quad(P(X(i), Y(j), z), P(X(e + 1), Y(j), z), P(X(e + 1), Y(j + 1), z), P(X(i), Y(j + 1), z));
        i = e + 1;
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const z = H(i, j);
        // Walls where this cell stands above its neighbour (or the stock's edge).
        const wall = (n, a, c) => { const lo = n == null ? b.z0 : n; if (z > lo + 1e-9) quad(P(...a, lo), P(...c, lo), P(...c, z), P(...a, z)); };
        wall(H(i + 1, j), [X(i + 1), Y(j)], [X(i + 1), Y(j + 1)]);
        wall(H(i - 1, j), [X(i), Y(j + 1)], [X(i), Y(j)]);
        wall(H(i, j + 1), [X(i + 1), Y(j + 1)], [X(i), Y(j + 1)]);
        wall(H(i, j - 1), [X(i), Y(j)], [X(i + 1), Y(j)]);
      }
      quad(P(b.x0, b.y0, b.z0), P(b.x0, b.y1, b.z0), P(b.x1, b.y1, b.z0), P(b.x1, b.y0, b.z0));
    } else {
      const { N, dz, b, r } = cut, A = 40;
      const ring = (z, rad) => Array.from({ length: A }, (_, a) => [z * k, rad * k * Math.cos((a / A) * 2 * PI), rad * k * Math.sin((a / A) * 2 * PI)]);
      let i = 0;
      const disc = (z, r0, r1) => { if (Math.abs(r0 - r1) < 1e-9) return; const a = ring(z, r0), c = ring(z, r1); for (let n = 0; n < A; n++) quad(a[n], a[(n + 1) % A], c[(n + 1) % A], c[n]); };
      disc(b.z0, 0, r[0]);
      while (i < N) {
        let j = i; while (j + 1 < N && Math.abs(r[j + 1] - r[i]) < 1e-9) j++;
        const z0 = b.z0 + i * dz, z1 = b.z0 + (j + 1) * dz, a = ring(z0, r[i]), c = ring(z1, r[i]);
        for (let n = 0; n < A; n++) quad(a[n], a[(n + 1) % A], c[(n + 1) % A], c[n]);
        disc(z1, r[i], j + 1 < N ? r[j + 1] : 0);
        i = j + 1;
      }
    }
    return new Float32Array(out);
  }

  // ---------- part challenges ----------
  // Make a part, checked against the cut model. Sizes are in inches from the stock's front
  // left top corner (mill) or from the face (lathe); mm stock is converted. zone() gives
  // [kind, want]: "cut" cells must end at want within 0.01 in, "keep" cells must stay as
  // stock, and cells within M of an edge are skipped, since the model works in cells.
  const M = 0.05;
  const capsule = (x, y, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  };
  // Signed distance to a rectangle with round corners: below 0 is inside.
  const rrect = (x, y, x0, y0, x1, y1, r) => Math.hypot(Math.max(x0 + r - x, 0, x - (x1 - r)), Math.max(y0 + r - y, 0, y - (y1 - r))) - r;
  const zoneBy = (d, want) => (d < -M ? ["cut", want] : d > M ? ["keep", 0] : ["skip"]);
  const PLATE = { w: 4, d: 3, h: 1, tool: 0.5 }, BAR = { dia: 2, len: 3 };
  const CHALLENGES = [
    { id: "face", type: "mill", stock: PLATE, title: "Face the top",
      brief: "Take 0.05 in off the whole top face. Step over less than the cutter's width so no ridges are left, and run past every edge.",
      zone: () => ["cut", -0.05] },
    { id: "pocket", type: "mill", stock: PLATE, title: "Rectangular pocket",
      brief: "Cut a pocket 0.25 in deep from X1 to X3 and Y1 to Y2. The corners can keep the cutter's 1/4 in radius. Leave the rest of the top alone.",
      zone: (x, y) => zoneBy(rrect(x, y, 1, 1, 3, 2, 0.25), -0.25) },
    { id: "slot", type: "mill", stock: PLATE, title: "Slot",
      brief: "Cut a slot 0.2 in deep along Y1.5, with round ends centred at X0.75 and X3.25. It's as wide as the 1/2 in cutter, so one pass does it.",
      zone: (x, y) => zoneBy(capsule(x, y, 0.75, 1.5, 3.25, 1.5) - 0.25, -0.2) },
    { id: "holes", type: "mill", stock: PLATE, title: "Three holes",
      brief: "Make three holes 0.3 in deep at X1, X2 and X3 on Y1.5. A drilling cycle does it in one block per hole. The simulator cuts each one at the cutter diameter on the stock card.",
      zone: (x, y) => zoneBy(Math.min(...[1, 2, 3].map((c) => Math.hypot(x - c, y - 1.5))) - 0.25, -0.3) },
    { id: "step", type: "mill", stock: PLATE, title: "Step",
      brief: "Take the front 1 in of the plate (Y0 to Y1) down 0.5 in, the full width. Leave the back alone.",
      zone: (x, y) => zoneBy(y - 1, -0.5) },
    { id: "lface", type: "lathe", stock: BAR, title: "Face the end",
      brief: "Face 0.1 in off the end of the bar, all the way to the centre. The face is at Z0.",
      zone: (z) => (z > -0.08 ? ["cut", 0] : z < -0.12 ? ["keep", 0] : ["skip"]) },
    { id: "lturn", type: "lathe", stock: BAR, title: "Turn a diameter",
      brief: "Turn the bar to 1.5 in diameter for 1 in back from the face. Leave the rest at 2 in.",
      zone: (z) => zoneBy(-1 - z, 0.75) },
    { id: "lstep", type: "lathe", stock: BAR, title: "Two steps",
      brief: "Turn 1.5 in diameter for 1.5 in back from the face, then 1.0 in diameter for the first 0.75 in.",
      zone: (z) => (z > -0.75 + M ? ["cut", 0.5] : z < -0.75 - M && z > -1.5 + M ? ["cut", 0.75] : z < -1.5 - M ? ["keep", 0] : ["skip"]) },
  ];
  function checkChallenge(ch, cut, cfg) {
    const f = cfg.units === "inch" ? 1 : 25.4, tol = 0.01 * f, b = cut.b;
    let need = 0, ok = 0, gouge = 0;
    const bad = new Uint8Array(cut.mill ? cut.nx * cut.ny : cut.N);
    if (cut.mill) {
      for (let j = 0; j < cut.ny; j++) for (let i = 0; i < cut.nx; i++) {
        const k = j * cut.nx + i, z = cut.h[k];
        const [kind, want] = ch.zone(((i + 0.5) * cut.dx) / f, ((j + 0.5) * cut.dy) / f);
        if (kind === "cut") { need++; if (Math.abs(z - want * f) <= tol) ok++; else { bad[k] = 1; if (z < want * f) gouge++; } }
        else if (kind === "keep" && z < -tol) { bad[k] = 1; gouge++; }
      }
    } else {
      for (let i = 0; i < cut.N; i++) {
        const r = cut.r[i], [kind, want] = ch.zone((b.z0 + (i + 0.5) * cut.dz) / f);
        if (kind === "cut") { need++; if (Math.abs(r - want * f) <= tol) ok++; else { bad[i] = 1; if (r < want * f) gouge++; } }
        else if (kind === "keep" && r < b.r - tol) { bad[i] = 1; gouge++; }
      }
    }
    return { pass: need > 0 && ok === need && !gouge, pct: need ? Math.floor((100 * ok) / need) : 0, gouge, bad };
  }
  function starter(ch, d) {
    const tail = ch.type === "mill" ? "G00 Z1. M09\nM05\nM30" : "G00 X3. M09\nZ2.\nM05\nM30";
    const name = ch.title.toUpperCase();
    if (ch.type === "mill") return `%\nO3001 (${name})\nG20 G17 G40 G49 G80 G90 G94\nT1 M06 (1/2 IN END MILL)\nG54 G00 X-0.5 Y-0.5 S3000 M03\nG43 H01 Z1. M08\n(YOUR MOVES HERE)\n\n${tail}\n%`;
    if (d === "linuxcnc") return `%\n(${name})\nG7 G18 G20 G40 G90 G95\nT1 M06 G43 (OD TURNING TOOL)\nG96 D3000 S500 M03\nG00 X2.1 Z0.1 M08\n(YOUR MOVES HERE)\n\n${tail}\n%`;
    const C = d === "fanuc-c", B = d === "fanuc-b";
    const safe = C ? "G18 G70 G40 G54 G80 G90 G97 G95" : B ? "G18 G20 G40 G54 G80 G90 G97 G95" : "G18 G20 G40 G54 G80 G97 G99";
    return `%\nO3001 (${name})\n${safe}\nT0101 (OD TURNING TOOL)\n${B || C ? "G92" : "G50"} S3000\nG96 S500 M03\nG00 X2.1 Z0.1 M08\n(YOUR MOVES HERE)\n\n${tail}\n%`;
  }

  // ---------- line explainer ----------
  const GW = {
    RAPID: "rapid move, as fast as the machine goes, not for cutting", LINE: "straight-line cut at the F feed rate", CW: "clockwise arc", CCW: "counterclockwise arc",
    DWELL: "pause for a time", XY: "arcs in the XY plane", ZX: "arcs in the ZX plane", YZ: "arcs in the YZ plane",
    HOME: "go to machine home, through the point given", MACH: "this block's positions are machine coordinates",
    COMP0: "cutter compensation off", COMPL: "cutter compensation, tool to the left of the path", COMPR: "cutter compensation, tool to the right of the path",
    CANCEL: "cancel the canned cycle", WCS: "use this work offset (work zero)", INCH: "program in inches", MM: "program in millimetres",
    TLO: "tool length offset on (H number)", TLO0: "tool length offset off", ABS: "positions are absolute, from work zero", INC: "moves are incremental, from where the tool is",
    PERMIN: "feed per minute", PERREV: "feed per revolution", RETINIT: "drilling cycles go back up to the starting Z", RETR: "drilling cycles go back up to R only",
    SETCOORD: "set coordinates. On lathes, with S, it caps the spindle speed", CSS: "constant surface speed: S is surface speed and the RPM follows the diameter", RPM: "S is spindle RPM",
    THREAD: "single threading pass", FINISH: "finishing cycle over a contour", ROUGH: "rough turning cycle", ROUGHF: "rough facing cycle", PATTERN: "pattern repeating cycle",
    PECKF: "peck drilling on the face", GROOVE: "grooving cycle", THREADM: "multi-pass threading cycle", OD: "single turning pass cycle", THREADC: "single threading cycle", FACEC: "single facing pass cycle",
    RETNOOP: "cycle return mode (it changes nothing here)", DIAM: "X is a diameter", RADIUS: "X is a radius", NOSIM: "a code this simulator doesn't run",
  };
  const MW = { 0: "program stop", 1: "optional stop, only if the operator switched it on", 2: "end of program", 3: "spindle on, clockwise", 4: "spindle on, counterclockwise",
    5: "spindle stop", 6: "tool change to the T number", 8: "coolant on", 9: "coolant off", 30: "end of program and rewind", 98: "call a subprogram (P is its number)", 99: "return from a subprogram" };
  function letterWord(L, cfg, ctx = {}) {
    if (ctx.lcyc && "UWRPQDK".includes(L)) return "a value for this cycle. What it sets depends on the cycle and the control";
    if (ctx.cyc && L === "R") return "the R plane, where the cycle starts feeding";
    if (ctx.cyc && L === "Z") return "the bottom of the hole";
    if (ctx.arc && L === "R") return "arc radius";
    const lathe = cfg.machine === "lathe", d = cfg.dialect, inc = d === "fanuc-a" || d === "haas";
    const uw = (ax) => (lathe ? (inc ? `incremental ${ax} move. Inside G71, G72 and G76 it sets a cycle value instead` : d === "linuxcnc" ? "an extra axis" : "a cycle value. This control uses G91 for incremental moves") : "an extra axis or a cycle value, depending on the control");
    return ({
      X: lathe ? (d === "linuxcnc" ? "X position: a diameter under G7, a radius under G8" : "X position, as a diameter") : "X position",
      Y: "Y position", Z: "Z position. In a drilling cycle, the bottom of the hole", U: uw("X"), W: uw("Z"),
      I: "arc centre, X distance from the start point", J: "arc centre, Y distance from the start point", K: "arc centre, Z distance from the start point. Some cycles use K for other things",
      R: "arc radius, or the R plane a drilling cycle feeds from", F: "feed rate", S: "spindle speed: RPM, or surface speed under G96",
      T: lathe ? "tool number, with the offset number on most lathes" : "tool number", H: "tool length offset number",
      D: lathe && d === "linuxcnc" ? "with G96, the top spindle speed" : "cutter compensation offset number, or a cycle value",
      P: "dwell time, subprogram number, or a cycle's first block, depending on the code", Q: "peck depth, or a cycle's last block",
      N: "line number. It's a label, it doesn't move anything", O: "program number", L: "repeat count, on some controls",
    })[L] || "a letter this simulator doesn't read";
  }
  function explain(raw, cfg) {
    const t = raw.trim();
    if (!t) return "";
    if (t === "%") return "Start or end of the program file.";
    const notes = [...raw.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].trim()).filter(Boolean);
    const b = parseLine(raw);
    if (!b) return notes.length ? `Comment: ${esc(notes.join(" "))}` : "";
    if (b.err) return esc(b.err);
    const G = gmap(cfg.machine, cfg.dialect), out = [];
    if (b.skip) out.push(`<b class="mono">/</b> skipped when block delete is on`);
    for (const g of b.g) {
      const fn = G[g.n], name = "G" + g.n.padStart(2, "0");
      out.push(`<b class="mono">${name}</b> ${fn ? esc(fn[0] === "CYC" ? CYCLE_NAMES[g.n] + " cycle" : GW[fn[0]] || fn[0]) : "not a code this machine type knows"}`);
    }
    for (const m of b.m) out.push(`<b class="mono">M${String(m).padStart(2, "0")}</b> ${esc(MW[m] || "a machine-specific code. Check the machine's manual")}`);
    const fns = b.g.map((g) => G[g.n]?.[0]);
    const ctx = { cyc: fns.includes("CYC"), arc: fns.includes("CW") || fns.includes("CCW"), lcyc: fns.some((f) => ["ROUGH", "ROUGHF", "PATTERN", "FINISH", "THREADM", "GROOVE", "PECKF"].includes(f)) };
    for (const [L, v] of Object.entries(b.w)) out.push(`<b class="mono">${L}${v}</b> ${esc(letterWord(L, cfg, ctx))}`);
    if (notes.length) out.push(`Comment: ${esc(notes.join(" "))}`);
    return out.join(" · ");
  }

  function run(src, cfg) {
    const mill = cfg.machine === "mill", D = cfg.dialect;
    const G = gmap(cfg.machine, D);
    const lines = src.split(/\r?\n/);
    const issues = [], segs = [], snaps = [], holes = [];
    const once = new Set();
    const box = stockBox(cfg), home = homeOf(cfg);
    const stockInch = cfg.units === "inch";
    let time = 0, ended = false, stopped = false;
    const say = (level, line, msg, key) => { if (key) { if (once.has(key)) return; once.add(key); } issues.push({ level, line, msg }); };
    const st = {
      pos: mill ? { ...home } : { x: home.x, z: home.z },
      motion: "RAPID", plane: mill ? "XY" : "ZX", progInch: stockInch, inc: false, feedMode: mill ? "PERMIN" : "PERREV",
      F: 0, S: 0, spindle: 0, cool: false, T: 0, comp: "COMP0", tlo: false, needTLO: false, wcs: false,
      cyc: null, cycNum: 0, ret: "RETINIT", css: false, clamp: 0, diam: D !== "linuxcnc", lcyc: null, rough: null, thread1: null,
      set: { un: false, dist: false, feed: false }, firstComp: false,
    };
    const blocks = [];
    lines.forEach((raw, ln) => {
      const b = parseLine(raw);
      if (!b) return;
      b.line = ln + 1;
      blocks.push(b);
    });
    // cv: program units -> stock units
    const cv = () => (st.progInch === stockInch ? 1 : st.progInch ? 25.4 : 1 / 25.4);
    // Material still there. The cutter's side reaches its radius past the programmed point.
    const cut = makeCut(cfg);
    let rapidLen = 0;
    const inside = (p) => cut.solid(p);
    const P = (pos) => (mill ? [pos.x, pos.y, pos.z] : [pos.z, pos.x]);
    const rpmAt = (r) => {
      if (!st.css) return st.S;
      const d = (2 * Math.abs(r)) / cv();
      let rpm = d > 1e-9 ? ((st.progInch ? 12 : 1000) * st.S) / (PI * d) : Infinity;
      if (st.clamp) rpm = Math.min(rpm, st.clamp);
      return rpm;
    };
    let ghost = false, cur = null;

    function addSeg(type, pts, opts = {}) {
      if (pts.length < 2) return;
      const seg = { type, pts, line: cur.line, si: snaps.length, F: st.F, fm: st.feedMode, pin: st.progInch };
      if (!ghost) {
        if (type === "rapid" && !opts.nocheck) {
          const a = pts[0], z = pts[pts.length - 1];
          const retract = mill ? z[2] > a[2] && Math.abs(z[0] - a[0]) < 1e-9 && Math.abs(z[1] - a[1]) < 1e-9
            : (Math.abs(z[0] - a[0]) < 1e-9 && Math.abs(z[1]) > Math.abs(a[1])) || (Math.abs(z[1] - a[1]) < 1e-9 && z[0] > a[0]);
          if (!retract) for (let i = 1; i <= 24; i++) {
            const t = i / 24, p = a.map((v, k) => v + (z[k] - v) * t);
            if (inside(p)) {
              seg.crash = p;
              say("crash", cur.line, "Rapid move into the stock. At full rapid speed this is a crash. Feed into material with G1 instead.");
              stopped = true; break;
            }
          }
        }
        if (type !== "rapid" && !st.spindle && pts.some(inside)) say("warn", cur.line, "Feeding into the stock with the spindle off. Start it with M03 or M04 first.", "spoff" + cur.line);
        if (mill && type !== "rapid" && pts.some((p) => p[2] < box.z0 - 1e-6 && p[0] > box.x0 && p[0] < box.x1 && p[1] > box.y0 && p[1] < box.y1))
          say("warn", cur.line, "The tool goes below the bottom of the stock, into whatever holds the part.", "below");
        if (type !== "rapid" && !opts.notime) {
          let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]));
          const rmid = mill ? 0 : (pts[0][1] + pts[pts.length - 1][1]) / 2;
          const per = opts.lead != null ? opts.lead * cv() : st.F * cv();
          const rate = opts.lead != null || st.feedMode === "PERREV" ? per * rpmAt(rmid) : per;
          if (rate > 0 && isFinite(rate)) time += len / rate;
        }
      }
      segs.push(ghost ? { ...seg, type: "contour" } : seg);
      if (!ghost && CARVES[type]) cut.stamp(pts);
      if (!ghost && type === "rapid") for (let i = 1; i < pts.length; i++) rapidLen += Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]));
    }
    function moveTo(type, to, opts) {
      const a = P(st.pos); Object.assign(st.pos, to); const z = P(st.pos);
      if (a.some((v, k) => Math.abs(v - z[k]) > 1e-9)) addSeg(type, [a, z], opts);
    }
    // axes of the active plane: [a, b, third] keys, and centre-offset letters
    function planeAxes() {
      if (!mill) return { a: "z", b: "x", c: null, ia: "K", ib: "I" };
      if (st.plane === "XY") return { a: "x", b: "y", c: "z", ia: "I", ib: "J" };
      if (st.plane === "ZX") return { a: "z", b: "x", c: "y", ia: "K", ib: "I" };
      return { a: "y", b: "z", c: "x", ia: "J", ib: "K" };
    }
    function arc(cw, to, w) {
      const ax = planeAxes(), s = st.pos, u = cv();
      const a0 = s[ax.a], b0 = s[ax.b], a1 = to[ax.a] ?? a0, b1 = to[ax.b] ?? b0;
      let ca, cb;
      const tolR = stockInch ? 0.002 : 0.05;
      const same = Math.hypot(a1 - a0, b1 - b0) < 1e-7;
      if ("R" in w) {
        const R = w.R * u, d = Math.hypot(a1 - a0, b1 - b0);
        if (same) return err("An R arc can't draw a full circle. Use I, J or K for a full circle.");
        if (d > 2 * Math.abs(R) + 1e-7) return err(`The arc's end point is ${fmt(d, 4)} away, more than the diameter 2R allows. Check R or the end point.`);
        const h = Math.sqrt(Math.max(0, R * R - (d / 2) ** 2)), ma = (a0 + a1) / 2, mb = (b0 + b1) / 2;
        const na = -(b1 - b0) / d, nb = (a1 - a0) / d;
        const cands = [[ma + na * h, mb + nb * h], [ma - na * h, mb - nb * h]];
        const pick = cands.find(([pa, pb]) => { const sw = sweep(cw, a0 - pa, b0 - pb, a1 - pa, b1 - pb, false); return R > 0 ? sw <= PI + 1e-9 : sw > PI - 1e-9; }) || cands[0];
        [ca, cb] = pick;
        const swDeg = sweep(cw, a0 - ca, b0 - cb, a1 - ca, b1 - cb, false) / RAD;
        if (swDeg > 165 && swDeg < 195) say("warn", cur.line, `This R arc sweeps ${swDeg.toFixed(0)} degrees. Between 165 and 195 degrees an R arc's centre is numerically unstable (NIST). Use I, J or K instead.`);
      } else {
        const ia = (w[ax.ia] ?? 0) * u, ib = (w[ax.ib] ?? 0) * u;
        if (!(ax.ia in w) && !(ax.ib in w)) return err(`An arc needs R, or the centre offsets ${ax.ia} and ${ax.ib} for this plane.`);
        // lathe: I is a radius increment even in diameter mode
        ca = a0 + ia; cb = b0 + ib;
        const r0 = Math.hypot(a0 - ca, b0 - cb), r1 = Math.hypot(a1 - ca, b1 - cb);
        if (Math.abs(r0 - r1) > tolR) return err(`The arc's start radius (${fmt(r0)}) and end radius (${fmt(r1)}) don't match. Check the centre offsets.`);
      }
      const sw = sweep(cw, a0 - ca, b0 - cb, a1 - ca, b1 - cb, same && !("R" in w));
      const n = Math.max(2, Math.ceil(sw / (5 * RAD)));
      const t0 = Math.atan2(b0 - cb, a0 - ca), r0 = Math.hypot(a0 - ca, b0 - cb), r1 = Math.hypot(a1 - ca, b1 - cb);
      const c0 = ax.c ? s[ax.c] : 0, c1 = ax.c ? to[ax.c] ?? c0 : 0;
      const pts = [P(s)];
      for (let i = 1; i <= n; i++) {
        const f = i / n, th = t0 + (cw ? -1 : 1) * sw * f, r = r0 + (r1 - r0) * f;
        const q = { ...s }; q[ax.a] = ca + r * Math.cos(th); q[ax.b] = cb + r * Math.sin(th); if (ax.c) q[ax.c] = c0 + (c1 - c0) * f;
        pts.push(P(q));
      }
      Object.assign(st.pos, to);
      addSeg("feed", pts);
    }
    function sweep(cw, sa, sb, ea, eb, full) {
      if (full) return 2 * PI;
      const t0 = Math.atan2(sb, sa), t1 = Math.atan2(eb, ea);
      let d = cw ? t0 - t1 : t1 - t0;
      while (d <= 1e-9) d += 2 * PI;
      while (d > 2 * PI + 1e-9) d -= 2 * PI;
      return d;
    }
    function err(msg) { say("error", cur.line, msg); stopped = true; }

    // target position from the block's axis words
    function target(b, hasAxis, uwNotMove) {
      const w = b.w, u = cv(), t = {};
      if (mill) {
        for (const k of ["X", "Y", "Z"]) if (k in w) { hasAxis.v = true; t[k.toLowerCase()] = st.inc ? st.pos[k.toLowerCase()] + w[k] * u : w[k] * u; }
        return t;
      }
      const dm = st.diam ? 0.5 : 1;
      const incX = D === "fanuc-b" || D === "fanuc-c" || D === "linuxcnc" ? st.inc : false;
      if ("X" in w) { hasAxis.v = true; t.x = incX ? st.pos.x + w.X * u * dm : w.X * u * dm; }
      if ("Z" in w) { hasAxis.v = true; t.z = incX ? st.pos.z + w.Z * u : w.Z * u; }
      if ("U" in w || "W" in w) {
        if (D === "linuxcnc") say("warn", b.line, "In LinuxCNC, U and W are separate axes, not incremental X and Z. Use G91 for incremental moves. Codelingo ignores them here.", "uwlcnc");
        else {
          if (!uwNotMove && (D === "fanuc-b" || D === "fanuc-c")) say("warn", b.line, "Systems B and C use G91 for incremental moves. Check whether your control also accepts U and W.", "uwbc");
          if ("U" in w) { hasAxis.v = true; t.x = (t.x ?? st.pos.x) + w.U * u * 0.5; }
          if ("W" in w) { hasAxis.v = true; t.z = (t.z ?? st.pos.z) + w.W * u; }
        }
      }
      return t;
    }
    const findN = (n) => blocks.findIndex((x) => x.w.N === n);

    function exec(bi) {
      const b = blocks[bi]; cur = b;
      if (b.err) return err(b.err);
      if (b.skip && cfg.blockDelete) return;
      const w = b.w, u = cv();
      if ("O" in w && b.g.length === 0 && Object.keys(w).length <= 2) return;
      // G words -> functions, one per modal group
      const fns = {}, oneShot = [];
      let cycG = 0;
      for (const g of b.g) {
        const d = G[g.n];
        if (!d) {
          if (isFanuc(D)) return err(`G${g.n}: IMPROPER G-CODE. A Fanuc raises alarm PS0010 for a code it doesn't have.`);
          return err(`Codelingo doesn't know G${g.n} for this control. A real control may have it; check its manual.`);
        }
        const [fn, grp] = d;
        if (grp === "x") { oneShot.push({ fn, n: g.n }); continue; }
        if (fns[grp]) {
          if (isFanuc(D)) say("warn", b.line, `G${fns[grp].n} and G${g.n} are in the same modal group. A Fanuc uses the last one, G${g.n}.`);
          else return err(`G${fns[grp].n} and G${g.n} are in the same modal group. This control raises an error.`);
        }
        fns[grp] = { fn, n: g.n };
        if (fn === "CYC") cycG = +g.n;
      }
      // F S T and M before motion
      if ("F" in w) st.F = w.F;
      if (fns.un) {
        const toInch = fns.un.fn === "INCH";
        if (st.set.un && toInch !== st.progInch) say("warn", b.line, "The units change in the middle of the program. Every later number is read in the new units.");
        st.progInch = toInch; st.set.un = true;
      }
      if (fns.feed) { st.feedMode = fns.feed.fn; st.set.feed = true; }
      if (fns.css) st.css = fns.css.fn === "CSS";
      if ("S" in w && !oneShot.some((o) => o.fn === "SETCOORD")) st.S = w.S;
      if (fns.css?.fn === "CSS" && D === "linuxcnc" && "D" in w) st.clamp = w.D;
      if ("T" in w) {
        st.T = w.T;
        if (!mill && w.T >= 100) say("info", b.line, `T${String(Math.round(w.T)).padStart(4, "0")}: tool ${Math.floor(w.T / 100)} with offset ${Math.round(w.T % 100)}. On a lathe the T word picks the turret station and its offset together.`, "tword");
      }
      for (const m of b.m) {
        if (m === 3 || m === 4) st.spindle = m;
        else if (m === 5) st.spindle = 0;
        else if (m === 6) { if (mill) st.needTLO = true; }
        else if (m === 8) st.cool = true;
        else if (m === 9) st.cool = false;
        else if (m === 98 || m === 99) say("warn", b.line, `M${m} (subprograms) isn't simulated.`, "sub");
        else if (![0, 1, 2, 30].includes(m)) say("info", b.line, `M${m} isn't simulated.`, "m" + m);
      }
      if (st.css && (st.spindle || b.m.includes(3) || b.m.includes(4)) && !st.clamp && !oneShot.some((o) => o.fn === "SETCOORD"))
        say("warn", b.line, `G96 with no maximum RPM. As the tool nears the centre the RPM climbs toward the machine's limit. Set a clamp first with ${D === "linuxcnc" ? "the D word on G96" : D === "fanuc-a" || D === "haas" ? "G50 S" : "G92 S"}.`, "clamp");
      if (fns.pl) {
        st.plane = fns.pl.fn;
        if (!mill && st.plane !== "ZX") return err(`G${fns.pl.n} picks a plane a 2-axis lathe doesn't have. Lathes work in G18.`);
      }
      if (fns.dist) { st.inc = fns.dist.fn === "INC"; st.set.dist = true; }
      if (fns.diam) st.diam = fns.diam.fn === "DIAM";
      if (fns.wcs) { st.wcs = true; say("info", b.line, "Codelingo keeps one work zero, so G54 to G59 (and the extra offsets) all point at the stock zero.", "wcs"); }
      if (fns.tlo) { st.tlo = fns.tlo.fn === "TLO"; if (st.tlo) { if (!("H" in w) && mill) say("warn", b.line, "G43 without an H word. Say which offset to use, for example G43 H01.", "noh"); st.needTLO = false; } }
      if (fns.ret) { if (fns.ret.fn === "RETNOOP") say("info", b.line, `In ${D === "linuxcnc" ? "LinuxCNC" : "systems B and C"}, G98 and G99 are canned-cycle return codes, not feed modes. Nothing to draw here.`, "retnoop"); else st.ret = fns.ret.fn; }
      if (fns.comp) {
        if (fns.comp.fn !== "COMP0") st.firstComp = true;
        st.comp = fns.comp.fn;
        say("info", b.line, "The path drawn is the programmed line. Codelingo doesn't draw the cutter-compensation offset.", "compdraw");
      }

      const hasAxis = { v: false };
      const uwNotMove = oneShot.some((o) => ["ROUGH", "ROUGHF", "PATTERN", "DWELL"].includes(o.fn));
      const to = target(b, hasAxis, uwNotMove);

      // one-shot codes
      for (const o of oneShot) {
        if (o.fn === "DWELL") {
          let sec = 0;
          if (D === "linuxcnc") sec = w.P ?? 0;
          else if ("X" in w || "U" in w) sec = w.X ?? w.U;
          else if ("P" in w) { sec = w.P / 1000; if (b.dot.P) say("warn", b.line, "Fanuc-style P dwell is in milliseconds and takes no decimal point. Use X for seconds.", "pdot"); else if (D === "haas") say("info", b.line, "Read as milliseconds, as in Haas's 2000 workbook. Check your control.", "haasp"); }
          time += sec / 60;
          return snap();
        }
        if (o.fn === "SETCOORD") {
          if ("S" in w && !mill) st.clamp = w.S;
          if (["X", "Y", "Z", "U", "W"].some((k) => k in w)) say("info", b.line, `G${o.n} coordinate setting isn't simulated. Codelingo uses one work zero.`, "setc");
          return snap();
        }
        if (o.fn === "HOME") return goHome(b, to, hasAxis.v);
        if (o.fn === "MACH") {
          if (st.comp !== "COMP0") return err("G53 with cutter or nose-radius compensation still on. Cancel it with G40 first.");
          if ("Z" in w && Math.abs(w.Z) < 1e-9) moveTo("rapid", { z: home.z }, { nocheck: true });
          if (["X", "Y"].some((k) => k in w)) say("info", b.line, "G53 X and Y moves aren't simulated. Codelingo doesn't model machine coordinates.", "g53");
          return snap();
        }
        if (o.fn === "NOSIM") { say("warn", b.line, `Codelingo doesn't simulate G${o.n} on this control yet. The block is skipped.`); return snap(); }
        if (["ROUGH", "ROUGHF", "PATTERN"].includes(o.fn)) return roughCycle(bi, o);
        if (o.fn === "FINISH") return finishCycle(bi);
        if (o.fn === "PECKF" || o.fn === "GROOVE") { say("warn", b.line, `G${o.n} (${o.fn === "PECKF" ? "face peck drilling" : "grooving"}) isn't simulated. The block is skipped.`); return snap(); }
        if (o.fn === "THREADM") return threadMulti(b, to, hasAxis.v);
      }

      // motion
      const mot = fns.mot;
      if (mot) {
        if (mot.fn === "CANCEL") { st.cyc = null; st.lcyc = null; st.motion = "LINE_IDLE"; }
        else if (mot.fn === "CYC") { if (!st.cyc || st.cycNum !== cycG) st.cyc = { Z: null, R: null, Q: 0, initZ: st.pos.z }; st.cycNum = cycG; st.motion = "CYC"; }
        else { st.cyc = null; st.motion = mot.fn; if (!["OD", "THREADC", "FACEC"].includes(mot.fn)) st.lcyc = null; }
      }
      if (mill && st.needTLO && "Z" in w && st.motion !== "CYC") { say("warn", b.line, `Z move after a tool change with no G43 H. The control doesn't know this tool's length.${D === "linuxcnc" ? " LinuxCNC's M6 doesn't apply it either." : ""}`, "tlo" + st.T); st.needTLO = false; }

      if (st.motion === "CYC" && (hasAxis.v || (mot && mot.fn === "CYC") || "R" in w)) millCycle(b, to);
      else if (["OD", "THREADC", "FACEC"].includes(st.motion) && hasAxis.v) latheCycle(b, to, st.motion);
      else if (hasAxis.v) {
        let m = st.motion;
        if (m === "LINE_IDLE") m = "RAPID_IDLE";
        if (m === "RAPID_IDLE") return err("An axis move after G80 with no motion code. Add G00 or G01.");
        if ((m === "LINE" || m === "CW" || m === "CCW") && !st.F) return err("Feed rate is zero. Set F before the first G01, G02 or G03.");
        if (m !== "RAPID" && st.feedMode === "PERREV" && m !== "THREAD") {
          const big = st.progInch ? 1 : 25;
          if (st.F >= big) say("warn", b.line, `F${st.F} per revolution at S${Math.round(st.S)} is ${Math.round(st.F * st.S)} ${st.progInch ? "inches" : "mm"} a minute. That looks like a per-minute feed in per-rev mode. (Codelingo's own rule of thumb.)`, "bigF" + st.F);
        }
        if (st.firstComp && m !== "RAPID" && mill) {
          const len = Math.hypot((to.x ?? st.pos.x) - st.pos.x, (to.y ?? st.pos.y) - st.pos.y);
          if (len < (cfg.stock.tool || 0) / 2 - 1e-9) say("warn", b.line, "The move that turns on cutter compensation is shorter than the cutter's radius. The lead-in must be at least one radius long.");
          st.firstComp = false;
        } else if (st.firstComp && mill) st.firstComp = false;
        if (m === "RAPID") {
          const a = P(st.pos);
          const dz = mill ? (to.z ?? st.pos.z) - st.pos.z : 0;
          const xyMove = mill ? ("x" in to && to.x !== st.pos.x) || ("y" in to && to.y !== st.pos.y) : false;
          if (mill && dz < -1e-9 && xyMove) say("info", b.line, "This rapid moves Z down and X or Y together. On many machines the axes don't arrive at the same time, so the path isn't straight. Move X and Y first, then Z.", "dogleg");
          if (!mill && "x" in to && "z" in to && Math.abs(to.x - st.pos.x) > 1e-9 && Math.abs(to.z - st.pos.z) > 1e-9) {
            const near = (r, z) => Math.abs(r) < box.r + (stockInch ? 0.25 : 6) && z < (stockInch ? 0.25 : 6);
            if (near(st.pos.x, st.pos.z) || near(to.x, to.z)) say("info", b.line, "This rapid moves X and Z together near the stock. The axes may not arrive together, so the path may not be the straight line drawn.", "dogleg");
          }
          void a;
          moveTo("rapid", to);
        } else if (m === "LINE") moveTo("feed", to);
        else if (m === "CW" || m === "CCW") arc(m === "CW", to, w);
        else if (m === "THREAD") {
          if (!("F" in w) && !st.F) return err("Threading needs F, the lead.");
          moveTo("thread", to, { lead: st.F });
        }
      }
      if (stopped) return;
      for (const m of b.m) {
        if (m === 0) {
          if (D === "haas") { st.spindle = 0; st.cool = false; say("info", b.line, "M00 stops the program. On a Haas it also stops the spindle and coolant.", "m0"); }
          else if (D === "linuxcnc") say("info", b.line, "M0 pauses the program. In LinuxCNC the spindle and coolant keep running.", "m0");
          else say("info", b.line, "M00 stops the program until Cycle Start.", "m0");
        }
        if (m === 2 || m === 30) {
          if (st.comp !== "COMP0") return err(`M${m} with compensation still on. Cancel it with G40 before the end.`);
          ended = true;
        }
      }
      snap();
    }
    function snap() { if (!ghost) snaps.push({ line: cur.line, pos: { ...st.pos }, F: st.F, S: st.css ? rpmAt(st.pos.x) : st.S, css: st.css, t: time, n: segs.length }); }

    function goHome(b, to, any) {
      if (st.comp !== "COMP0") return err("G28 with cutter or nose-radius compensation still on. Cancel it with G40 first.");
      if (!any) { say("info", b.line, "G28 with no axis words doesn't move anything."); return snap(); }
      if (mill && !st.inc) say("warn", b.line, "G28 in G90 goes through the point you give first. G28 Z0 in G90 drops to the part top before going home. Haas programs write G28 G91 Z0.", "g28abs");
      moveTo("rapid", to, { nocheck: false });
      if (stopped) return;
      const h = {};
      for (const k of Object.keys(to)) h[k] = home[k];
      moveTo("rapid", h, { nocheck: true });
      say("info", b.line, `Home is drawn at ${mill ? `Z${fmt(home.z, 1)} above the part` : `X${fmt(home.x * 2, 1)} Z${fmt(home.z, 1)}`}. Codelingo's choice; a real machine's home depends on its travel.`, "home");
      snap();
    }

    function millCycle(b, to) {
      const w = b.w, u = cv(), c = st.cyc, g = st.cycNum;
      if ("R" in w) c.R = st.inc ? c.initZ + w.R * u : w.R * u;
      if ("Z" in w) c.Zraw = w.Z * u;
      if ("Q" in w) c.Q = Math.abs(w.Q * u);
      if (c.R == null) return err(`G${g} needs R, the plane the drill rapids down to.`);
      if (c.Zraw == null) return err(`G${g} needs Z, the bottom of the hole.`);
      const Zb = st.inc ? c.R + c.Zraw : c.Zraw;
      if ((g === 83 || g === 73) && !c.Q) return err(`G${g} needs Q, the peck depth.`);
      const reps = Math.max(1, Math.round(w.L ?? w.K ?? 1));
      const xy = { x: to.x ?? st.pos.x, y: to.y ?? st.pos.y };
      const dx = st.inc ? xy.x - st.pos.x : 0, dy = st.inc ? xy.y - st.pos.y : 0;
      for (let r = 0; r < reps && !stopped; r++) {
        const tx = r === 0 ? xy.x : st.pos.x + dx, ty = r === 0 ? xy.y : st.pos.y + dy;
        if (st.pos.z < c.R) moveTo("rapid", { z: c.R }, { nocheck: true });
        moveTo("rapid", { x: tx, y: ty });
        if (stopped) return;
        moveTo("rapid", { z: c.R });
        if (stopped) return;
        if (g === 83 || g === 73) {
          let depth = c.R;
          const back = stockInch ? 0.01 : 0.25;
          while (depth > Zb + 1e-9) {
            const next = Math.max(Zb, depth - c.Q);
            moveTo("drill", { z: next });
            depth = next;
            if (depth <= Zb + 1e-9) break;
            if (g === 83) { moveTo("rapid", { z: c.R }, { nocheck: true }); moveTo("rapid", { z: depth + back }, { nocheck: true }); }
            else moveTo("rapid", { z: depth + back }, { nocheck: true });
          }
          if (g === 73) say("info", b.line, "G73 retracts a small amount between pecks. Codelingo draws about 0.010 in (0.25 mm); the real amount is a control setting.", "g73");
        } else moveTo("drill", { z: Zb });
        if (g === 82 || g === 89) time += ((w.P ?? 0) / (D === "linuxcnc" ? 1 : 1000)) / 60;
        holes.push({ x: tx, y: ty, z: Zb });
        const out = g === 84 || g === 85 || g === 89 ? "drill" : "rapid";
        moveTo(out, { z: c.R }, { nocheck: true });
        if (st.ret === "RETINIT" && c.initZ > c.R) moveTo("rapid", { z: c.initZ }, { nocheck: true });
      }
      if (g === 84) say("info", b.line, "For a tap, F must equal S times the pitch in per-minute mode. Codelingo can't check it because the pitch isn't in the program.", "tap");
      snap();
    }

    function latheCycle(b, to, kind) {
      const w = b.w, u = cv(), s0 = { ...st.pos };
      const l = (st.lcyc ||= {});
      if ("z" in to) l.z = to.z; if ("x" in to) l.x = to.x;
      if ("R" in w) l.R = w.R * u; else if (kind !== st.lcycKind) l.R = 0;
      st.lcycKind = kind;
      if (l.x == null || l.z == null) return err(`This cycle needs both X (or U) and Z (or W) the first time.`);
      if (kind === "THREADC" && st.comp !== "COMP0") return err("Thread cycle with nose-radius compensation on. Cancel it with G40 first.");
      if (kind !== "THREADC" && !st.F) return err("Feed rate is zero. Set F before the cycle.");
      if (kind === "FACEC") {
        moveTo("rapid", { z: l.z + (l.R || 0) });
        if (stopped) return;
        moveTo("feed", { x: l.x, z: l.z }); moveTo("feed", { z: s0.z }); moveTo("rapid", { x: s0.x });
      } else {
        moveTo("rapid", { x: l.x + (l.R || 0) });
        if (stopped) return;
        if (kind === "THREADC") moveTo("thread", { x: l.x, z: l.z }, { lead: st.F });
        else moveTo("feed", { x: l.x, z: l.z });
        moveTo(kind === "THREADC" ? "rapid" : "feed", { x: s0.x }, { nocheck: true });
        moveTo("rapid", { z: s0.z }, { nocheck: true });
      }
      snap();
    }

    function roughCycle(bi, o) {
      const b = blocks[bi], w = b.w;
      const name = { ROUGH: "rough turning", ROUGHF: "rough facing", PATTERN: "pattern repeating" }[o.fn];
      if (!("P" in w) || !("Q" in w)) {
        if (D === "haas") return err(`Haas G${o.n} is one block: G${o.n} P Q U W D F.`);
        st.rough = { U: w.U, R: w.R };
        return snap();
      }
      if (D === "haas" && o.fn === "ROUGH" && !("D" in w)) say("warn", b.line, "No D word: the depth of cut for each roughing pass is missing.");
      if (isFanuc(D) && !st.rough) say("warn", b.line, `No first G${o.n} block (G${o.n} U R) before this one. The depth of cut then comes from parameter 5132.`);
      const ip = findN(w.P), iq = findN(w.Q);
      if (ip < 0 || iq < 0) return err(`G${o.n} points at N${ip < 0 ? w.P : w.Q}, which isn't in the program.${D === "haas" ? " Haas G70 to G73 need N numbers on the contour blocks." : ""}`);
      if (iq < ip) return err(`Q (N${w.Q}) comes before P (N${w.P}).`);
      const save = JSON.parse(JSON.stringify(st)), keepCur = cur;
      ghost = true;
      for (let i = ip; i <= iq && !stopped; i++) {
        if (blocks[i].g.some((g) => ["70", "71", "72", "73"].includes(g.n) && i !== bi)) { ghost = false; cur = blocks[i]; return err("A contour block can't hold another cycle."); }
        exec(i);
      }
      ghost = false; cur = keepCur;
      Object.assign(st, save, { pos: save.pos });
      st.rough = null;
      say("info", b.line, `G${o.n} (${name}): the dashed line is the finished shape from N${w.P} to N${w.Q}. Codelingo doesn't draw the roughing passes or count their time.`);
      snap();
      return iq; // continue after Q
    }

    function finishCycle(bi) {
      const b = blocks[bi], w = b.w;
      if (!("P" in w) || !("Q" in w)) return err("G70 needs P and Q, the first and last N numbers of the contour.");
      const ip = findN(w.P), iq = findN(w.Q);
      if (ip < 0 || iq < 0) return err(`G70 points at N${ip < 0 ? w.P : w.Q}, which isn't in the program.`);
      const start = { ...st.pos }, keepCur = cur;
      for (let i = ip; i <= iq && !stopped; i++) exec(i);
      if (stopped) return;
      cur = keepCur;
      moveTo("rapid", start, { nocheck: true });
      snap();
    }

    function threadMulti(b, to, any) {
      const w = b.w, u = cv(), s0 = { ...st.pos };
      if (st.comp !== "COMP0") return err("Threading with nose-radius compensation on. Cancel it with G40 first.");
      let root, zEnd, lead;
      if (D === "linuxcnc") {
        if (!("P" in w) || !("Z" in w) || !("I" in w) || !("K" in w)) return err("LinuxCNC G76 needs P (pitch), Z, I and K at least.");
        root = s0.x + (w.I - w.K) * u; zEnd = w.Z * u; lead = w.P;
        say("info", b.line, "Codelingo reads I and K as radius values. Check how your LinuxCNC version reads them in G7 diameter mode.", "g76l");
      } else if (D === "haas") {
        if (!any || !("F" in w)) return err("Haas G76 is one block: G76 X Z K D F (lead).");
        root = to.x; zEnd = to.z; lead = w.F;
      } else {
        if (!any) { st.thread1 = true; return snap(); }
        if (!st.thread1) say("warn", b.line, "No first G76 block (G76 P Q R) before this one. The control then uses its parameters.");
        if (!("F" in w)) return err("G76 needs F, the thread lead.");
        root = to.x; zEnd = to.z; lead = w.F; st.thread1 = null;
      }
      if (root == null || zEnd == null) return err("G76 needs the end of the thread in X and Z.");
      moveTo("rapid", { x: root });
      if (stopped) return;
      moveTo("thread", { z: zEnd }, { lead });
      moveTo("rapid", { x: s0.x }, { nocheck: true });
      moveTo("rapid", { z: s0.z }, { nocheck: true });
      say("info", b.line, "G76: only the final pass is drawn.", "g76");
      snap();
    }

    let bi = 0;
    for (; bi < blocks.length && !stopped && !ended; bi++) {
      const r = exec(bi);
      if (typeof r === "number") bi = r;
    }
    if (!blocks.length) say("info", 1, "The program is empty. Type some blocks, or press Load sample.");
    if (ended && bi < blocks.length) say("info", blocks[bi].line, "Lines after M30 or M02 never run.");
    if (!stopped && !ended && blocks.length) say("info", blocks[blocks.length - 1].line, "No M30 or M02 at the end. The program never formally ends.");
    if (blocks.length) {
      const l = blocks[0].line, ms = [];
      if (!st.set.un) ms.push(`units (${D === "fanuc-c" ? "G70/G71" : "G20/G21"}), so Codelingo assumes the stock's units`);
      if (!st.set.feed) ms.push(`feed mode, so Codelingo assumes per ${mill ? "minute" : "revolution"}`);
      if (ms.length) say("info", l, `The program never sets ${ms.join(", and ")}. A real control keeps whatever mode was last active.`);
    }
    return { segs, snaps, issues, holes, time, ended, stopped, cut, rapidLen, final: { ...st, pos: { ...st.pos } } };
  }

  // ---------- samples (written for Codelingo) ----------
  function sample(machine, d) {
    if (machine === "mill") return `%
O1001 (CODELINGO SAMPLE PLATE)
(STOCK 4 X 3 X 1 IN, ZERO AT THE FRONT LEFT TOP CORNER)
G20 G17 G40 G49 G80 G90 G94
T1 M06 (1/2 IN END MILL)
G54 G00 X0.6 Y1.4 S3000 M03
G43 H01 Z1. M08
Z0.1
G01 Z-0.125 F8.
X3.4 F12.
G02 X3.4 Y0.6 J-0.4
G01 X0.6
G02 X0.6 Y1.4 J0.4
G00 Z1.
T2 M06 (1/4 IN DRILL)
G00 X1. Y2.4 S2500 M03
G43 H02 Z1. M08
G99 G81 X1. Y2.4 Z-0.3 R0.1 F6.
X2.
G98 X3.
G80
G00 Z1. M09
M05
G28 G91 Z0.
G90
M30
%`;
    if (d === "linuxcnc") return `%
(CODELINGO SAMPLE SHAFT, LINUXCNC LATHE)
(STOCK 2.0 IN DIAMETER, FACE AT Z0)
G7 G18 G20 G40 G90 G95
T1 M06 G43 (OD TURNING TOOL)
G96 D3000 S500 M03
G00 X2.1 M08
Z0.1
G01 Z0. F0.008
X0.
G00 Z0.1
X1.6
G01 Z-2.5 F0.01
X2.1
G00 Z0.1
X1.2
G01 Z-1.0
X2.1
G00 Z0.1
X1.0
G01 Z-1.0 F0.005
X1.5 Z-1.5
Z-2.5
X2.1
G00 X4. M09
M05
M30
%`;
    const C = d === "fanuc-c", B = d === "fanuc-b", H = d === "haas";
    const safe = C ? "G18 G70 G40 G54 G80 G90 G97 G95" : B ? "G18 G20 G40 G54 G80 G90 G97 G95" : "G18 G20 G40 G54 G80 G97 G99";
    const clamp = B || C ? "G92 S3000" : "G50 S3000";
    const rg = C ? "G73" : "G71", fg = C ? "G72" : "G70";
    const rough = H ? `G71 P10 Q20 U0.02 W0.005 D0.05 F0.01` : `${rg} U0.05 R0.02\n${rg} P10 Q20 U0.02 W0.005 F0.01`;
    const homeL = B || C ? "G91 G28 X0. Z0.\nG90" : "G28 U0. W0.";
    return `%
O2001 (CODELINGO SAMPLE SHAFT, ${H ? "HAAS" : "SYSTEM " + d.slice(-1).toUpperCase()})
(STOCK 2.0 IN DIAMETER, FACE AT Z0)
${safe}
T0101 (OD TURNING TOOL)
${clamp}
G96 S500 M03
G00 X2.1 M08
Z0.1
G01 Z0. F0.008
X0.
G00 Z0.1
X2.1
${rough}
N10 G00 X1.0
G01 Z-1.0 F0.005
X1.5 Z-1.5
Z-2.5
N20 X2.1
${fg} P10 Q20
G00 X4. M09
${homeL}
M05
M30
%`;
  }

  // ---------- speeds and feeds (UPenn starting SFM, carbide / HSS) ----------
  const SFM = [
    ["Aluminium", 600, 300, true], ["Brass", 300, 150], ["Mild steel", 250, 100],
    ["Plastics", 600, 400, true], ["Stainless steel", 200, 80], ["Titanium", 150, 40],
  ];
  const rctf = (aePct) => { const f = 1 - 2 * (aePct / 100); return aePct >= 50 ? 1 : 1 / Math.sqrt(1 - f * f); };

  // ---------- lessons ----------
  // q kinds: mc {a:[right, ...wrong]}, num {ans, tol, unit}, type {ans:[...]} (code-normalised), sim {cfg, start, goal(res)}, order {lines in the right order}
  const SRC = {
    rep: "Codelingo CNC research report",
    bls: "BLS Occupational Outlook, May 2025 pay",
    onet: "O*NET OnLine",
  };
  const near = (a, b, t = 1e-3) => Math.abs(a - b) <= t;
  const visits = (res, pt, t = 1e-3) => res.segs.some((s) => s.type !== "contour" && s.pts.some((p) => p.every((v, k) => near(v, pt[k], t))));
  const MILL_Q = { machine: "mill", dialect: "haas", units: "inch", stock: { w: 3, d: 2, h: 1, zero: "corner", tool: 0.5 } };
  const LATHE_Q = { machine: "lathe", dialect: "fanuc-a", units: "inch", stock: { dia: 2, len: 3 } };

  const CORE = [
    { id: "c1", title: "Drawings and tolerances", facts: [
      ["ISO drawings use first-angle projection by default and ASME drawings use third-angle. Check the projection symbol before you read any view.", SRC.rep],
      ["ISO 2768-1 general tolerances come in classes f, m, c and v. A 50 mm length is ±0.3 mm under m and ±0.15 mm under f.", "ISO 2768-1, via the report"],
      ["A 25 H7/g6 fit always has clearance: from 0.007 to 0.041 mm.", SRC.rep],
      ["ASME Y14.5-2018 removed concentricity and symmetry, leaving 12 geometric characteristics. Older books still teach the two removed symbols.", "Mitutoyo / ASME Y14.5-2018"],
      ["ASME Rule #1 (the envelope rule) is the default in ASME. ISO 8015 uses the independency principle instead.", SRC.rep],
      ["Bonus tolerance: a hole with a .010 position tolerance at MMC .490 that measures .496 gets .006 bonus, so .016 in total.", SRC.rep],
    ], qs: [
      { k: "mc", q: "An ISO drawing has no projection note. Which projection should you assume?", a: ["First-angle", "Third-angle", "Isometric", "It must be stated, there's no default"], why: "ISO defaults to first-angle. ASME defaults to third-angle." },
      { k: "num", q: "ISO 2768-1 class m. What is the ± tolerance on a 50 mm length, in mm?", ans: 0.3, tol: 0.001, unit: "mm", why: "Class m gives ±0.3 mm at 50 mm. Class f would give ±0.15." },
      { k: "num", q: "25 H7/g6: what is the largest clearance, in mm?", ans: 0.041, tol: 0.0005, unit: "mm", why: "The fit runs from 0.007 to 0.041 mm clearance." },
      { k: "mc", q: "Which symbol did ASME Y14.5-2018 remove?", a: ["Concentricity", "Flatness", "Position", "Runout"], why: "2018 removed concentricity and symmetry." },
      { k: "num", g: "mmc", q: "Position .010 at MMC on a hole with MMC .490. The hole measures .497. Total allowed position tolerance?", ans: 0.017, tol: 0.0002, unit: "in", why: "Bonus = .497 − .490 = .007. Total = .010 + .007 = .017. Worked from the bonus rule." },
    ] },
    { id: "c2", title: "Measuring and uncertainty", facts: [
      ["A Mitutoyo digital caliper shows 0.01 mm but is only accurate to ±0.02 mm up to 200 mm. Resolution is not accuracy.", "Mitutoyo"],
      ["A vernier micrometer reading adds sleeve, thimble and vernier: 6 + 0.21 + 0.003 = 6.213 mm.", "Starrett"],
      ["ISO 3650 gauge blocks come in grades K, 0, 1 and 2. The reference temperature for length is 20 °C (ISO 1:2022).", "ISO 3650, ISO 1"],
      ["The test uncertainty ratio should be at least 4:1 (ANSI Z540.3). Your measurement uncertainty should be a quarter of the tolerance or less.", "Mitutoyo / Z540.3"],
      ["The GUM splits uncertainty into Type A (from statistics of repeated readings) and Type B (everything else). Expanded uncertainty U = k × uc.", "JCGM GUM, via the report"],
      ["Gage R&R under 10% is acceptable, 10 to 30% is conditional, over 30% is not. The number of distinct categories should be at least 5.", SRC.rep],
      ["Traceability to NIST is an unbroken chain of calibrations, each with a stated uncertainty. ISO 21920 replaces ISO 4287 and 4288 for surface texture.", "NIST, ISO"],
    ], qs: [
      { k: "mc", q: "A caliper displays 25.43 mm. What does its ±0.02 mm accuracy tell you?", a: ["The true size could be anywhere from 25.41 to 25.45 mm", "The last digit is exact", "It's accurate to 0.01 mm because that's what it shows", "Accuracy only matters above 200 mm"], why: "Resolution (0.01) is what it shows. Accuracy (±0.02) is what it can guarantee." },
      { k: "num", g: "mic", q: "Micrometer: sleeve 7.5 mm, thimble 0.28 mm, vernier 0.002 mm. Reading?", ans: 7.782, tol: 0.0005, unit: "mm", why: "7.5 + 0.28 + 0.002 = 7.782 mm. Same method as the Starrett example." },
      { k: "num", g: "tur", q: "Tolerance ±0.04 mm. At a 4:1 TUR, what is the largest measurement uncertainty you can accept?", ans: 0.01, tol: 0.0005, unit: "mm", why: "0.04 / 4 = 0.01 mm. Worked from the 4:1 rule." },
      { k: "mc", q: "A gage study gives 18% R&R. Verdict?", a: ["Conditionally acceptable", "Acceptable", "Unacceptable", "Can't say without ndc"], why: "10 to 30% is conditional." },
      { k: "num", q: "Reference temperature for length measurement, in °C?", ans: 20, tol: 0, unit: "°C", why: "ISO 1 sets 20 °C." },
    ] },
    { id: "c3", title: "Shop math and cutting", facts: [
      ["Spindle speed RPM = 12 × SFM / (π × D), about 3.82 × SFM / D in inches. The shortcut with 4 runs 4.7% fast. Metric: n = 1000 × Vc / (π × D).", "UPenn, Wikipedia"],
      ["Milling feed = RPM × number of teeth × chip load. Turning feed is given per revolution. Cut time Tc = length / feed rate.", SRC.rep],
      ["Radial chip thinning: RCTF = 1 / √(1 − (1 − 2ae/D)²). It is 1.155 at 25% stepover, 1.667 at 10% and 2.294 at 5%.", "Machining Doctor"],
      ["Taylor tool life: V × T^n = C. Typical carbide values are n ≈ 0.25, C ≈ 1500. Raising speed from 500 to 600 ft/min cuts life from about 81 to 39 minutes.", "Course slides, via the report (worked values)"],
      ["Turned finish: Rmax = f² / (8r) and Ra ≈ f² / (32r). Real finish is usually within twice the theoretical value.", "USPTO 6733365"],
      ["Tapping feed = S × pitch. CNMG 120408 is an ISO 1832 insert with a 0.8 mm nose radius (the 08). ISO 1832 has nine symbols, the first seven mandatory.", "ISO 1832"],
      ["AlTiN coating is not for aluminium. PCD dissolves in iron, so it isn't for steel. CBN is for steel harder than about 45 to 50 HRC. Climb milling starts with a thick chip.", "Tooling sources, via the report"],
    ], gap: "The research found no cutting-force (kc) tables, so spindle power and load are not taught or simulated yet.", qs: [
      { k: "num", g: "rpmIn", q: "600 SFM with a 0.5 in cutter. RPM? (Use 12 × SFM / (π × D).)", ans: 4584, tol: 3, unit: "RPM", why: "12 × 600 / (π × 0.5) = 4584 RPM. Worked from the formula." },
      { k: "num", g: "ipm", q: "4584 RPM, 3 teeth, 0.002 in per tooth. Feed in inches per minute?", ans: 27.5, tol: 0.1, unit: "ipm", why: "4584 × 3 × 0.002 = 27.5 ipm." },
      { k: "num", g: "rpmMm", q: "Metric: 200 m/min with a 10 mm cutter. RPM?", ans: 6366, tol: 3, unit: "RPM", why: "1000 × 200 / (π × 10) = 6366 RPM." },
      { k: "num", g: "rctf", q: "RCTF at 10% radial stepover?", ans: 1.667, tol: 0.002, unit: "", why: "1 / √(1 − 0.8²) = 1.667." },
      { k: "num", g: "taylor", q: "Carbide, n = 0.25, C = 1500. Tool life at 500 ft/min, in minutes?", ans: 81, tol: 0.5, unit: "min", why: "T = (1500/500)^4 = 81 min. Worked from Taylor's equation." },
      { k: "num", g: "rmax", q: "Feed 0.2 mm/rev, nose radius 0.8 mm. Rmax in µm?", ans: 6.25, tol: 0.01, unit: "µm", why: "0.2² / (8 × 0.8) = 0.00625 mm = 6.25 µm." },
      { k: "num", g: "tapM", q: "Tapping M8 × 1.25 at S100. Feed in mm/min?", ans: 125, tol: 0, unit: "mm/min", why: "F = S × pitch = 100 × 1.25 = 125." },
      { k: "mc", q: "Which pairing is wrong?", a: ["PCD for cutting steel", "CBN for hardened steel", "Uncoated carbide for aluminium", "AlTiN for steel"], why: "PCD dissolves in iron." },
    ] },
    { id: "c4", title: "Safety at the machine", facts: [
      ["OSHA 1910.212 requires machine guarding. OSHA 1910.147 sets lockout/tagout, with an inspection of the procedure at least once a year and a narrow minor-servicing exception.", "OSHA"],
      ["In the UK, PUWER regulation 11 starts the guarding hierarchy with fixed guards.", "HSE / PUWER"],
      ["The machine safety standards are ISO 23125:2015 for turning machines and ISO 16090-1:2022 for milling machines and machining centres.", "ISO"],
      ["NIOSH recommends a metalworking-fluid limit of 0.4 mg/m³ thoracic (0.5 mg/m³ total) over a 10-hour shift. OSHA has no MWF limit of its own.", "NIOSH"],
      ["HSE says a fluid dipslide of 10⁶ cfu/ml or more needs immediate action.", "HSE"],
    ], qs: [
      { k: "mc", q: "Which OSHA standard covers lockout/tagout?", a: ["1910.147", "1910.212", "1910.95", "1926.501"], why: "1910.147 is energy control. 1910.212 is guarding." },
      { k: "mc", q: "Under PUWER regulation 11, what comes first?", a: ["Fixed guards", "Training", "Warning signs", "Personal protective equipment"], why: "The hierarchy starts with fixed guards." },
      { k: "num", q: "NIOSH thoracic limit for metalworking fluid, in mg/m³?", ans: 0.4, tol: 0.001, unit: "mg/m³", why: "0.4 thoracic, 0.5 total." },
      { k: "mc", q: "Which standard covers milling machine safety?", a: ["ISO 16090-1", "ISO 23125", "ISO 841", "ISO 2768-1"], why: "ISO 23125 is for turning; ISO 841 is axis naming." },
      { k: "mc", q: "How often must a lockout procedure be inspected under OSHA 1910.147?", a: ["At least once a year", "Every shift", "Every five years", "Only after an accident"], why: "Periodic inspection at least annually." },
    ] },
    { id: "c5", title: "Axes, offsets and G-code", facts: [
      ["ISO 841 (2001, reconfirmed 2023): a right-handed system, Z parallel to the spindle, and A, B, C rotating about X, Y, Z. You program as if the tool moves.", "ISO 841"],
      ["A Haas mill's machine zero is at the upper right with Z all the way up, so most Z moves are negative.", "Haas"],
      ["Lathe X is a diameter on Fanuc and Haas. LinuxCNC starts in G8 radius mode; G7 switches to diameter.", "Haas, LinuxCNC"],
      ["Work offsets G54 to G59. G43 H applies tool length and G49 cancels it, as in G43 H01 Z1. M08. Lathes pick tool and offset together, as in T0101.", "Haas, LinuxCNC"],
      ["G41 and G42 turn on cutter compensation with a D word; G40 cancels it. The lead-in move must be at least one cutter radius.", SRC.rep],
      ["G02 is clockwise seen from the + end of the axis at right angles to the plane. R-format arcs between 165° and 195° are numerically risky.", "LinuxCNC, NIST"],
      ["On the Fanuc 0i-F lathe, parameter 3401 bits 6 and 7 select G-code system A, B or C, and the same G number can mean different things. Haas lathes match system A.", "Fanuc 0i-F lathe manual"],
    ], qs: [
      { k: "mc", q: "Which letter is rotation about the X axis?", a: ["A", "B", "C", "U"], why: "A, B and C rotate about X, Y and Z." },
      { k: "num", g: "xRad", q: "A Fanuc lathe tool sits at X2.0. How far is the tip from the centreline, in inches?", ans: 1, tol: 0, unit: "in", why: "X is a diameter, so the tip is 1.0 from the centre." },
      { k: "type", q: "Write the code that cancels cutter compensation.", ans: ["G40"], why: "G40 cancels G41 and G42." },
      { k: "type", q: "Write the line that applies tool length offset 1, moves to Z1. and turns the coolant on.", ans: ["G43 H01 Z1. M08"], why: "G43 H01 picks up the length, Z1. is the move, M08 is coolant." },
      { k: "mc", q: "On a system A lathe, what is G90?", a: ["The OD turning cycle", "Absolute positioning", "Feed per minute", "Coordinate setting"], why: "In system A, G90 is the OD cycle and U/W give incremental moves. In system B, G90 is absolute." },
      { k: "sim", q: "On the mill: rapid to X1 Y1, then Z0.1, start the spindle at S2000 clockwise, and feed down to Z-0.1 at F10.", cfg: MILL_Q, start: "G20 G17 G40 G49 G80 G90 G94\n", goal: (r) => (visits(r, [1, 1, -0.1]) && r.segs.some((s) => s.type === "feed") ? null : "The tool never fed to X1 Y1 Z-0.1."), why: "G00 X1. Y1. / Z0.1 / S2000 M03 / G01 Z-0.1 F10." },
      { k: "sim", q: "The tool is at X0 Y1, Z-0.1. Cut a clockwise quarter arc to X1 Y0 with its centre at X0 Y0, at F10.", cfg: MILL_Q, start: "G20 G17 G90 G94\nG00 X0. Y1. S2000 M03\nG01 Z-0.1 F10.\n", goal: (r) => (r.segs.some((s) => s.type === "feed" && s.pts.length > 4) && visits(r, [1, 0, -0.1]) ? null : "No arc ends at X1 Y0."), why: "G02 X1. Y0. I0. J-1. The centre is 1 below the start, so J-1." },
    ] },
  ];

  const BR = {
    ops: { title: "Running the machine", gap: "The research found no primary definitions of dry run, single block, optional stop or the overrides, so they are not taught yet.", facts: [
      ["CNC tool operators (O*NET 51-9161) sit in Job Zone 1 to 2: anything from a few days to a year of training.", SRC.onet],
      ["Lathe X is a diameter, so a part 0.002 in oversize on diameter needs the X wear offset moved by 0.002, not 0.001.", "Worked from the X-is-diameter rule"],
      ["On a Haas, M00 stops the program and also the spindle and coolant. In LinuxCNC, M0 only pauses.", "Haas, LinuxCNC"],
    ], qs: [
      { k: "num", g: "wearX", q: "A turned diameter measures 0.003 in oversize. By how much do you change the X wear offset? (Sign matters.)", ans: -0.003, tol: 0.00001, unit: "in", why: "X is a diameter, so the full 0.003 comes off. Worked from the X-is-diameter rule." },
      { k: "mc", q: "What does M00 do on a Haas?", a: ["Stops the program, the spindle and the coolant", "Only pauses; the spindle keeps turning", "Ends the program and rewinds", "Nothing unless optional stop is on"], why: "Haas M00 stops the spindle and coolant too. LinuxCNC M0 only pauses." },
    ] },
    setup: { title: "Setting up a job", gap: "No standard separates a Setup Technician from a Setup Machinist, and prove-out steps have no primary source yet.", facts: [
      ["3-2-1 location: three points on the primary face, two on the secondary, one on the tertiary. A rigid part has six degrees of freedom; some texts count twelve, as plus and minus.", SRC.rep],
      ["A LinuxCNC mill safe-start line: G17 G20 G40 G49 G54 G80 G90 G94. A Haas lathe safe-start line: G18 G20 G40 G54 G80 G97 G99.", "LinuxCNC, Haas"],
      ["A Haas mill's machine zero is upper right with Z up, so most Z moves are negative.", "Haas"],
    ], qs: [
      { k: "num", q: "How many locating points does a 3-2-1 setup use in total?", ans: 6, tol: 0, unit: "", why: "3 + 2 + 1 = 6." },
      { k: "type", q: "Write a LinuxCNC mill safe-start line (plane XY, inch, comp off, length offset off, G54, cycles off, absolute, feed per minute).", ans: ["G17 G20 G40 G49 G54 G80 G90 G94"], why: "Order doesn't matter to the control." },
    ] },
    mill: { title: "Milling cycles and comp", facts: [
      ["LinuxCNC canned cycles: G81 drill, G82 drill with dwell, G83 peck, G73 chip-break, G84 tap, G85 bore and feed out, G86 bore with spindle stop, G89 bore with dwell.", "LinuxCNC"],
      ["G98 returns to the initial Z after each hole; G99 returns to the R plane. G80, G00 or G01 cancels the cycle.", "Haas"],
      ["Chip thinning: at 25% stepover RCTF = 1.155, so the programmed chip load goes up to keep the real chip the same.", "Machining Doctor"],
      ["Climb milling starts with a thick chip, so the heat leaves with the chip.", "WashU machine shop"],
    ], qs: [
      { k: "sim", q: "Drill holes at X1 Y1 and X2 Y1 to Z-0.5 with G81, R0.1, F5, returning to R between holes. Spindle S2000 M03. Start from the line given.", cfg: MILL_Q, start: "G20 G17 G40 G49 G80 G90 G94\nG00 X1. Y1. S2000 M03\nZ1.\n", goal: (r) => { const h = (x, y) => r.holes.some((o) => near(o.x, x) && near(o.y, y) && near(o.z, -0.5)); return h(1, 1) && h(2, 1) ? null : "Both holes need to reach Z-0.5 at X1 Y1 and X2 Y1."; }, why: "G99 G81 X1. Y1. Z-0.5 R0.1 F5. / X2. / G80" },
      { k: "mc", q: "Moving between holes over a clamp. Which return code keeps you above it?", a: ["G98, back to the initial Z", "G99, back to R", "G80", "G91"], why: "G98 returns to where the cycle started, usually above the clamps." },
      { k: "num", g: "tapP", q: "Tapping with a 1.0 mm pitch at S500 in per-minute mode. F in mm/min?", ans: 500, tol: 0, unit: "mm/min", why: "F = S × pitch." },
    ] },
    turn: { title: "Turning cycles and CSS", facts: [
      ["Fanuc G71 rough turning takes two blocks: G71 U(depth) R(retract), then G71 P Q U W F. Haas uses one: G71 P Q U W D F. Haas G70 to G73 need N numbers.", "Fanuc 0i-F, Haas"],
      ["G70 P Q finishes along the same contour using the F and S inside it, then rapids back to the start point.", "Fanuc 0i-F"],
      ["G96 holds surface speed, so RPM rises as the diameter shrinks. Clamp it with G50 S (system A, Haas) or G92 S (B, C).", "Fanuc 0i-F, Haas"],
      ["The 08 in CNMG 120408 is a 0.8 mm nose radius. Finish: Rmax = f² / (8r).", "ISO 1832, USPTO 6733365"],
    ], qs: [
      { k: "num", g: "g96", q: "G96 S500 (SFM) at a 2.0 in diameter. RPM?", ans: 955, tol: 1, unit: "RPM", why: "12 × 500 / (π × 2) = 955." },
      { k: "sim", q: "System A lathe at X2.1 Z0.1. Turn the diameter to X1.0 from Z0.1 to Z-1.0 with one G90 cycle at F0.01. The spindle is already on.", cfg: LATHE_Q, start: "G18 G20 G40 G97 G99\nS1000 M03\nG00 X2.1 Z0.1\n", goal: (r) => (visits(r, [-1, 0.5]) ? null : "No cut reaches X1.0 at Z-1.0."), why: "G90 X1.0 Z-1.0 F0.01" },
      { k: "num", g: "rmax", q: "Feed 0.1 mm/rev, nose radius 0.4 mm. Rmax in µm?", ans: 3.125, tol: 0.005, unit: "µm", why: "0.1² / (8 × 0.4) = 0.003125 mm. Worked from the formula." },
    ] },
    cam: { title: "CAM, posts and dialects", facts: [
      ["A post-processor converts the CAM system's cutter-location data into code for one specific control.", SRC.rep],
      ["Adaptive roughing has a name in every CAM system: Mastercam Dynamic, SolidCAM iMachining, hyperMILL MAXX, Esprit ProfitMilling, NX Trochoidal, Fusion Adaptive.", SRC.rep],
      ["Conversational controls include Mazatrol, Haas IPS, Hurco WinMax and Heidenhain Klartext. VERICUT checks code on a digital twin.", SRC.rep],
      ["Fanuc lathe systems: inch is G20 in A and B but G70 in C. The OD cycle is G90 in A, G77 in B, G20 in C.", "Fanuc 0i-F lathe manual"],
    ], qs: [
      { k: "mc", q: "On a system B lathe, what does G90 mean?", a: ["Absolute positioning", "The OD turning cycle", "Inch units", "Feed per revolution"], why: "B and C use G90/G91 for absolute and incremental." },
      { k: "type", q: "On a system C lathe, which code selects inch units?", ans: ["G70"], why: "System C moves units to G70/G71." },
      { k: "mc", q: "What does a post-processor do?", a: ["Turns CL data into code for one control", "Checks the part with a CMM", "Simulates the machine", "Converts G-code to CAD"], why: "One post per control." },
    ] },
    grind: { title: "Grinding", facts: [
      ["ANSI B74.13 wheel marking order: abrasive, grain size, grade, structure, bond. A46-H12V is aluminium oxide, 46 grit, grade H, structure 12, vitrified bond.", "ANSI B74.13"],
      ["Structure runs 1 to 16. Bonds include V (vitrified), B (resinoid) and R (rubber). Grit 12 to 24 is coarse, 30 to 70 medium, 80 to 220 fine.", "ANSI B74.13"],
      ["Centerless grinding supports the work on a rest blade against a regulating wheel, tilted about 3° for through-feed.", SRC.rep],
    ], qs: [
      { k: "mc", q: "In A46-H12V, what is H?", a: ["The grade", "The grit", "The bond", "The structure"], why: "Abrasive, grain, grade, structure, bond." },
      { k: "mc", q: "A 60 grit wheel is...", a: ["Medium", "Coarse", "Fine", "Very fine"], why: "30 to 70 is medium." },
      { k: "num", q: "Roughly how many degrees is the regulating wheel tilted for through-feed?", ans: 3, tol: 0.5, unit: "°", why: "About 3°." },
    ] },
    "5ax": { title: "5-axis work", gap: "The research found no sourced 5-axis syntax (G68.2, TCPM), so 5-axis programming is not taught yet.", facts: [
      ["A, B and C are rotations about X, Y and Z (ISO 841).", "ISO 841"],
      ["3+2 machining tilts the rotary axes, locks them, and cuts with three axes. Simultaneous 5-axis moves all five at once.", "Okuma"],
    ], qs: [
      { k: "mc", q: "Which letter rotates about Y?", a: ["B", "A", "C", "V"], why: "A about X, B about Y, C about Z." },
      { k: "mc", q: "In 3+2 machining, the rotary axes...", a: ["Position, lock, then three axes cut", "Move all through the cut", "Aren't used", "Only move during tool changes"], why: "That's the difference from simultaneous." },
    ] },
    swiss: { title: "Swiss-type turning", gap: "The research found no Swiss-type programming manual, so Swiss programming is not taught yet.", facts: [
      ["A Swiss-type lathe feeds bar through a guide bushing on a sliding headstock, so the cut always happens next to the support.", "MMS Online"],
      ["It suits parts longer than about 3 times their diameter, and the medical industry is a major user. Bushless mode suits short parts.", "MMS Online"],
    ], qs: [
      { k: "mc", q: "Why does a Swiss-type lathe use a guide bushing?", a: ["To support slender work right at the cut", "To cool the bar", "To index the turret", "To measure the diameter"], why: "Support at the cut lets long thin parts hold size." },
      { k: "num", q: "Above roughly what length-to-diameter ratio does Swiss-type turning start to pay off? (x:1)", ans: 3, tol: 0, unit: ": 1", why: "About 3:1." },
    ] },
    edm: { title: "EDM", facts: [
      ["EDM only works on electrically conductive workpieces.", SRC.rep],
      ["Wire EDM uses a continuously fed wire in deionized water. Sinker EDM uses graphite or copper electrodes in oil.", SRC.rep],
      ["Both leave a recast layer on the surface. NIMS Level II has EDM Plunge and EDM 2-Axis Wire credentials.", "NIMS, via the report"],
    ], qs: [
      { k: "mc", q: "Which can't be cut by EDM?", a: ["A non-conductive ceramic", "Hardened tool steel", "Titanium", "Copper"], why: "No conduction, no spark." },
      { k: "mc", q: "Wire EDM's dielectric is usually...", a: ["Deionized water", "Oil", "Air", "Coolant emulsion"], why: "Sinker EDM uses oil." },
      { k: "mc", q: "What surface layer does EDM leave?", a: ["A recast layer", "A chrome layer", "A nitrided case", "Nothing"], why: "Melted and re-solidified metal." },
    ] },
    die: { title: "Dies and clearance", facts: [
      ["Published punch-to-die clearance is about 20% of thickness per side for mild steel, 15% for aluminium and brass and 25% for stainless. Shop practice is often 10%. Treat it as a range and check the source you work to.", "Sources disagree, via the report"],
      ["Tool and die makers (O*NET 51-4111): apprenticeships are 8,000 hours in Massachusetts and 10,000 hours in Washington.", "State apprenticeship standards"],
    ], qs: [
      { k: "num", g: "clear", q: "Using the 10% shop rule, what's the per-side clearance for 2 mm mild steel, in mm?", ans: 0.2, tol: 0.001, unit: "mm", why: "10% × 2 mm = 0.2 mm per side. The 20% figure would give 0.4." },
      { k: "mc", q: "Which needs the most clearance in the published figures?", a: ["Stainless steel", "Aluminium", "Brass", "Mild steel"], why: "About 25% per side." },
    ] },
    fix: { title: "Fixtures and location", facts: [
      ["3-2-1: three points define the primary plane, two the secondary, one the tertiary. Clamps hold; locators locate.", SRC.rep],
      ["A rigid part has six degrees of freedom. Some texts count twelve (each direction separately), so check which count a question uses.", "Sources disagree, via the report"],
    ], qs: [
      { k: "mc", q: "How many points go on the primary datum face in 3-2-1?", a: ["3", "2", "1", "6"], why: "Three points define a plane." },
      { k: "num", q: "Degrees of freedom of a rigid part, counting each axis once?", ans: 6, tol: 0, unit: "", why: "Three moves, three rotations." },
    ] },
    mold: { title: "Mold making", facts: [
      ["Plastic flows from the sprue through runners and a gate into the cavity. The core and cavity form the part; ejector pins push it out.", SRC.rep],
    ], qs: [
      { k: "mc", q: "Order the melt's path.", a: ["Sprue, runner, gate, cavity", "Gate, runner, sprue, cavity", "Runner, sprue, cavity, gate", "Cavity, gate, runner, sprue"], why: "In through the sprue, out into the cavity." },
      { k: "mc", q: "What pushes the finished part out of the mold?", a: ["Ejector pins", "The gate", "The sprue", "The runner"], why: "Ejector pins." },
    ] },
    lean: { title: "Lean and OEE", facts: [
      ["OEE = Availability × Performance × Quality. The 85% world-class figure is Nakajima's 90% × 95% × 99.9%. Most plants run near 60%.", SRC.rep],
      ["SMED splits setup into internal steps (machine stopped) and external steps (machine running), aiming for under 10 minutes.", SRC.rep],
      ["TWI Job Instruction teaches a job in four steps: prepare the worker, present the operation, try out performance, follow up.", "TWI Job Instruction"],
    ], qs: [
      { k: "num", g: "oee", q: "Availability 0.80, performance 0.90, quality 0.95. OEE in %?", ans: 68.4, tol: 0.1, unit: "%", why: "0.8 × 0.9 × 0.95 = 0.684." },
      { k: "mc", q: "In SMED, an external setup step is done...", a: ["While the machine is still running", "Only by maintenance", "After the first part", "With the machine locked out"], why: "Moving steps to external is the whole idea." },
    ] },
    plan: { title: "Process planning", facts: [
      ["The AIAG-VDA FMEA handbook (2019) has seven steps, and Action Priority replaces the RPN number.", "AIAG-VDA"],
      ["The AIAG Control Plan 1st edition took effect on 1 March 2024.", "AIAG"],
      ["SME certifications: CMfgT needs 4 years of education or experience; CMfgE needs 8.", "SME"],
    ], qs: [
      { k: "mc", q: "In the 2019 AIAG-VDA FMEA, what replaced RPN?", a: ["Action Priority", "Cpk", "OEE", "Severity alone"], why: "AP tables replaced RPN." },
      { k: "num", q: "How many steps does the AIAG-VDA FMEA have?", ans: 7, tol: 0, unit: "", why: "Seven." },
    ] },
    stats: { title: "Capability and SPC", gap: "The research didn't source the control-chart rules, so they are not taught yet.", facts: [
      ["Cp = (USL − LSL) / 6σ. Cpk = the smaller of (USL − mean) and (mean − LSL), divided by 3σ.", "NIST Engineering Statistics Handbook"],
      ["PPAP expects Ppk above 1.67 in initial studies and Cpk of at least 1.33 ongoing.", "AIAG PPAP, via the report"],
      ["Worked case: USL 10.05, LSL 9.95, mean 10.01, s 0.01 gives Cp 1.67 and Cpk 1.33.", "Worked from the NIST formulas"],
    ], qs: [
      { k: "num", q: "USL 20.10, LSL 19.90, mean 20.05, s 0.02. Cpk?", ans: 0.833, tol: 0.002, unit: "", why: "min(0.05, 0.15) / 0.06 = 0.833. The process is off centre." },
      { k: "num", q: "Same numbers. Cp?", ans: 1.667, tol: 0.002, unit: "", why: "0.20 / 0.12 = 1.667." },
    ] },
    quality: { title: "Quality systems", gap: "The research didn't source NCR handling or the full PPAP element list.", facts: [
      ["AS9100D is ISO 9001:2015 plus aerospace requirements. AS9102 Rev C first article inspection uses Forms 1, 2 and 3. 8D is a method for corrective action.", SRC.rep],
      ["ASQ: CQI needs 3 years and has 110 questions; CQT needs 4 years, 110 questions; CQE needs 8 years, 175 questions in 5 h 18 min.", "ASQ"],
    ], qs: [
      { k: "num", q: "How many forms does an AS9102 first article inspection use?", ans: 3, tol: 0, unit: "", why: "Forms 1 to 3." },
      { k: "mc", q: "AS9100D is built on...", a: ["ISO 9001:2015", "ISO 14001", "IATF 16949", "ISO 17025"], why: "ISO 9001:2015 plus aerospace." },
    ] },
    cal: { title: "Calibration", facts: [
      ["U = k × uc. Combine independent components by root-sum-square: uc = √(0.003² + 0.004²) = 0.005, so U at k = 2 is 0.010.", "JCGM GUM (worked)"],
      ["Calibration technologists and technicians (O*NET 17-3028) earn a median $67,820.", SRC.onet],
      ["Gauge blocks: ISO 3650 grades K, 0, 1, 2. Reference temperature 20 °C.", "ISO 3650, ISO 1"],
    ], qs: [
      { k: "num", g: "rss", q: "Components 0.006 and 0.008 (independent). uc?", ans: 0.01, tol: 0.0001, unit: "", why: "√(0.006² + 0.008²) = 0.010." },
      { k: "num", g: "expU", q: "uc 0.004, k = 2. Expanded uncertainty U?", ans: 0.008, tol: 0.0001, unit: "", why: "U = k × uc." },
    ] },
    cmm: { title: "CMM programming", facts: [
      ["Qualify the probe on a reference sphere, then align the part 3-2-1 before measuring. DMIS 5.3 is the neutral CMM language.", SRC.rep],
    ], qs: [
      { k: "mc", q: "What do you qualify a CMM probe against?", a: ["A reference sphere", "A gauge block stack", "The part", "A surface plate corner"], why: "The reference sphere." },
      { k: "mc", q: "DMIS is...", a: ["A neutral CMM programming language", "A Fanuc alarm", "A wheel marking", "A tolerance class"], why: "DMIS 5.3." },
    ] },
    maint: { title: "Machine maintenance", facts: [
      ["Haas lathes: grease the ballscrews weekly.", "Haas service manual"],
      ["A Renishaw QC20 ballbar runs the ISO 230-4 circle test in 10 to 20 minutes. Backlash shows as steps where the axes reverse. A small radius exposes servo mismatch; a large radius exposes squareness.", "Renishaw"],
      ["Industrial machinery mechanics (49-9041): median $64,520, outlook +18% for 2025-35.", SRC.bls],
    ], qs: [
      { k: "mc", q: "A ballbar plot shows steps where the axes reverse. Likely cause?", a: ["Backlash", "Squareness", "Thermal growth", "Spindle runout"], why: "Steps at reversals are backlash." },
      { k: "mc", q: "To check squareness, use a ballbar radius that is...", a: ["Large", "Small", "Zero", "It doesn't matter"], why: "Large radii expose squareness; small ones servo mismatch." },
    ] },
    lead: { title: "Leading a shop", facts: [
      ["First-line supervisors (O*NET 51-1011): median $74,450, projected growth 1 to 2%.", SRC.onet],
      ["Industrial production managers (11-3051): median $126,060, usually a bachelor's degree and 5 years' experience. Job Zone 4.", SRC.bls],
      ["TWI Job Instruction's four steps: prepare the worker, present the operation, try out performance, follow up.", "TWI Job Instruction"],
    ], qs: [
      { k: "mc", q: "What is the first step of TWI Job Instruction?", a: ["Prepare the worker", "Present the operation", "Try out performance", "Follow up"], why: "Prepare, present, try out, follow up." },
      { k: "num", q: "OEE at 90% availability, 95% performance and 99.9% quality, in %?", ans: 85.4, tol: 0.1, unit: "%", why: "The world-class figure." },
    ] },
  };

  const OCC = {
    "51-9161": "CNC Tool Operators", "51-4041": "Machinists", "51-9162": "CNC Tool Programmers", "51-4111": "Tool and Die Makers",
    "17-2112.03": "Manufacturing Engineers", "17-2112": "Industrial Engineers", "49-9041": "Industrial Machinery Mechanics",
    "51-1011": "First-Line Supervisors of Production Workers", "11-3051": "Industrial Production Managers", "17-3028": "Calibration Technologists and Technicians",
    "51-9061": "Inspectors, Testers, Sorters, Samplers and Weighers",
  };
  const PAY = {
    "51-9161": "median pay $50,690; outlook −9% for 2025-35", "51-4041": "median pay $58,750; machinists and tool and die makers together −1%, about 30,400 openings a year",
    "51-4111": "median pay $64,050", "51-9162": "median pay $68,120; outlook +6%", "49-9041": "median pay $64,520; outlook +18%",
    "51-9061": "median pay $48,570; outlook +3%", "17-2112": "median pay $102,440; outlook +12%", "17-2112.03": "industrial engineers' median pay $102,440; outlook +12%",
    "11-3051": "median pay $126,060", "51-1011": "median pay $74,450 (O*NET); growth 1-2%", "17-3028": "median pay $67,820 (O*NET)",
  };
  const CRED = {
    mach: "US machinist apprenticeships run about 8,000 hours (about 4 years). The UK route is ST1305 Machining Technician. NIMS Level I covers measurement, benchwork, milling, turning and CNC operations.",
    tool: "Tool and die apprenticeships: 8,000 hours in Massachusetts, 10,000 in Washington. UK: Toolmaker (OCC0457K) within ST0457, 42 to 48 months at Make UK.",
    prog: "The NIMS CNC Mill Programming, Setup and Operations credential pairs an 82-question theory exam with a performance project.",
    eng: "SME CMfgT needs 4 years; CMfgE needs 8 years.",
    qual: "ASQ: CQI (3 years, 110 questions), CQT (4 years, 110 questions), CQE (8 years, 175 questions).",
    op: "NIMS Level I starts with measurement, materials and safety, then CNC mill and lathe operations.",
  };
  // name, O*NET code (or null), branch summary, branches, credential, own question, gap
  const ROLES = [
    ["CNC Machinist", "51-4041", "Full mill and lathe programming, setup and inspection", ["mill", "turn"], "mach",
      { k: "sim", q: "On the mill, drill one hole at X0.5 Y0.5 to Z-0.25 with G81, R0.1 and F8, cancel the cycle, and end the program.", cfg: MILL_Q, start: "G20 G17 G40 G49 G80 G90 G94\nG00 X0.5 Y0.5 S2500 M03\nZ1.\n", goal: (r) => (r.holes.some((h) => near(h.x, 0.5) && near(h.y, 0.5) && near(h.z, -0.25)) ? (r.ended ? (r.final.cyc ? "Cancel the cycle with G80." : null) : "End the program with M30.") : "No hole reached Z-0.25 at X0.5 Y0.5."), why: "G81 X0.5 Y0.5 Z-0.25 R0.1 F8. / G80 / M30" }],
    ["CNC Operator", "51-9161", "Loading and unloading, offset adjustments, first-piece checks", ["ops"], "op",
      { k: "mc", q: "A caliper reads to 0.01 mm. Its accuracy is ±0.02 mm. A ±0.01 mm tolerance comes up. What do you do?", a: ["Use a better instrument, like a micrometer", "Use the caliper, it shows 0.01", "Measure twice with the caliper", "Round the reading"], why: "The caliper can't guarantee better than ±0.02." }],
    ["CNC Setup Technician", "51-9161", "Workholding, touch-off and prove-out", ["setup", "ops"], "op",
      { k: "num", q: "In a 3-2-1 setup, how many points sit on the secondary face?", ans: 2, tol: 0, unit: "", why: "3 primary, 2 secondary, 1 tertiary." }],
    ["CNC Setup Machinist", "51-4041", "Setup plus program edits", ["setup", "mill"], "mach",
      { k: "type", q: "Write the line that picks up tool length offset 2 at Z1. with the coolant on.", ans: ["G43 H02 Z1. M08"], why: "G43 H02 Z1. M08" }],
    ["CNC Programmer", "51-9162", "CAM, post-processors and controller dialects", ["cam", "mill", "turn"], "prog",
      { k: "mc", q: "You post a lathe program for system A and run it on a system B control. What happens to G90?", a: ["It becomes absolute mode instead of the OD cycle", "Nothing, G codes are universal", "It becomes inch mode", "It becomes feed per minute"], why: "Same number, different meaning." }],
    ["CNC Applications Engineer", null, "Cycle-time studies, runoffs and customer training; job postings mention 25 to 50% travel", ["cam", "lean"], "eng",
      { k: "num", g: "cutTime", q: "A 90 mm cut at 450 mm/min. Cut time in minutes?", ans: 0.2, tol: 0.001, unit: "min", why: "Tc = length / feed = 90 / 450." }],
    ["CNC Manufacturing Engineer", "17-2112.03", "Process planning, FMEA and control plans", ["plan", "lean", "stats"], "eng",
      { k: "mc", q: "Which date did the AIAG Control Plan 1st edition take effect?", a: ["1 March 2024", "1 January 2019", "1 June 2021", "1 March 2026"], why: "1 March 2024." }],
    ["CNC Process Engineer", "17-2112", "Capability studies and DMAIC", ["stats", "lean"], "eng",
      { k: "num", g: "cpk", q: "USL 10.05, LSL 9.95, mean 10.01, s 0.01. Cpk?", ans: 1.333, tol: 0.002, unit: "", why: "min(0.04, 0.06) / 0.03 = 1.33." }],
    ["CNC Production Engineer", null, "Throughput and OEE (inferred, not sourced)", ["lean"], "eng",
      { k: "mc", q: "Where do most plants' OEE figures land?", a: ["Around 60%", "Around 85%", "Around 99%", "Around 30%"], why: "85% is the world-class benchmark; most plants are near 60%." }, "The research found no sourced duties for Production Engineer. This lesson teaches the closest sourced skills."],
    ["CNC Maintenance Technician", "49-9041", "PM intervals, ballbar tests and lockout/tagout", ["maint"], null,
      { k: "mc", q: "Before you open a guard to work on a machine, which OSHA standard applies?", a: ["1910.147 lockout/tagout", "1910.212 guarding", "ISO 2768-1", "Z540.3"], why: "Energy control before servicing." }],
    ["CNC Machine Technician", "49-9041", "Machine repair and alignment (a loose title)", ["maint"], null,
      { k: "mc", q: "A small-radius ballbar test is best at showing...", a: ["Servo mismatch", "Squareness", "Coolant contamination", "Tool wear"], why: "Small radius, servo mismatch. Large radius, squareness." }],
    ["CNC Turning Specialist", "51-4041", "G71, G70 and G76 cycles, CSS and inserts", ["turn"], "mach",
      { k: "sim", q: "System A lathe: clamp the spindle at 3000 RPM, then start constant surface speed at 400 SFM clockwise.", cfg: LATHE_Q, start: "G18 G20 G40 G99\n", goal: (r) => (r.final.clamp === 3000 && r.final.css && r.final.spindle === 3 && r.final.S === 400 ? null : "Need G50 S3000, then G96 S400 M03."), why: "G50 S3000 / G96 S400 M03" }],
    ["CNC Milling Specialist", "51-4041", "Canned cycles, cutter comp and chip thinning", ["mill"], "mach",
      { k: "num", g: "rctf", q: "RCTF at 25% radial stepover?", ans: 1.155, tol: 0.002, unit: "", why: "1 / √(1 − 0.5²) = 1.155." }],
    ["CNC Lathe Operator", "51-9161", "Turret T-word offsets and diameter X", ["ops", "turn"], "op",
      { k: "type", q: "Write the T word for turret station 3 with offset 3.", ans: ["T0303"], why: "Tool and offset together." }],
    ["CNC Grinding Specialist", "51-4041", "Wheel marking and centerless setup", ["grind"], "mach",
      { k: "mc", q: "In A46-H12V, what is 12?", a: ["The structure", "The grit", "The grade", "The bond"], why: "Abrasive, grain, grade, structure, bond." }],
    ["5-Axis CNC Machinist", "51-4041", "3+2 versus simultaneous work and rotary axes", ["5ax", "mill"], "mach",
      { k: "mc", q: "Which letter is the rotary axis about Z?", a: ["C", "A", "B", "W"], why: "C about Z." }],
    ["Swiss-Type CNC Machinist", "51-4041", "Guide bushing and sliding headstock", ["swiss", "turn"], "mach",
      { k: "mc", q: "For a very short part on a Swiss-type, you might run...", a: ["Bushless mode", "Without a spindle", "In G17", "With a longer bar"], why: "Bushless mode suits short parts." }],
    ["EDM Machinist", "51-4041", "Wire and sinker physics and recast", ["edm"], "mach",
      { k: "mc", q: "Sinker EDM electrodes are usually...", a: ["Graphite or copper", "Carbide", "Ceramic", "Brass wire"], why: "Graphite or copper, in oil." }],
    ["Wire EDM Programmer", "51-9162", "Wire path programming", ["edm", "cam"], "prog",
      { k: "mc", q: "A wire EDM part must be...", a: ["Electrically conductive", "Softer than 30 HRC", "Non-magnetic", "Under 50 mm thick"], why: "EDM needs conduction." }],
    ["Die-Sinking EDM Technician", "51-4111", "Electrode design and wear", ["edm", "die"], "tool",
      { k: "mc", q: "Sinker EDM runs in...", a: ["Oil", "Deionized water", "Air", "Coolant mist"], why: "Wire uses deionized water; sinker uses oil." }],
    ["Manual Machinist", "51-4041", "Manual lathe and mill, layout and benchwork", ["turn", "mill"], "mach",
      { k: "num", g: "rpmDrill", q: "HSS drill, 100 SFM, 0.5 in diameter. RPM?", ans: 764, tol: 1, unit: "RPM", why: "12 × 100 / (π × 0.5) = 764." }],
    ["Precision Machinist", "51-4041", "Tight tolerances and deeper metrology", ["cal", "stats"], "mach",
      { k: "num", g: "tur", q: "Tolerance ±0.01 mm at 4:1 TUR. Largest acceptable uncertainty, in mm?", ans: 0.0025, tol: 0.0001, unit: "mm", why: "0.01 / 4." }],
    ["Toolmaker", "51-4111", "Fixtures, gauges and hardened steel", ["fix", "die"], "tool",
      { k: "mc", q: "Which insert grade family suits steel above about 50 HRC?", a: ["CBN", "PCD", "Uncoated HSS", "AlTiN-coated for aluminium"], why: "CBN for hardened steel; PCD dissolves in iron." }],
    ["Tool and Die Maker", "51-4111", "Die clearance and punch and die sets", ["die", "fix"], "tool",
      { k: "num", q: "Washington tool and die apprenticeship, in hours?", ans: 10000, tol: 0, unit: "h", why: "10,000 in Washington, 8,000 in Massachusetts." }],
    ["Jig and Fixture Maker", "51-4111", "3-2-1 location and clamping", ["fix"], "tool",
      { k: "mc", q: "A clamp's job is to...", a: ["Hold the part against the locators", "Locate the part", "Measure the part", "Replace a locator"], why: "Locators locate, clamps hold." }],
    ["Mold Maker", "51-4111", "Sprue, runner, gate, core and cavity, ejection", ["mold", "edm"], "tool",
      { k: "mc", q: "Which part of a mold controls where plastic enters the cavity?", a: ["The gate", "The sprue", "The ejector pin", "The core"], why: "The gate is the cavity's entry." }],
    ["Production Machinist", "51-4041", "Cycle time, tool life and SPC at the machine", ["lean", "stats"], "mach",
      { k: "num", g: "taylor", q: "Carbide, n = 0.25, C = 1500. Tool life at 600 ft/min, in minutes?", ans: 39, tol: 0.5, unit: "min", why: "(1500/600)^4 = 39 min. A 20% speed-up halves the life." }],
    ["Prototype Machinist", "51-4041", "One-off setups", ["setup", "mill"], "mach",
      { k: "sim", q: "On the mill, starting above X0 Y0 at Z0.1 with the spindle on: feed to Z-0.1 at F10 and cut a 1 in square, X0 Y0 to X1 Y0 to X1 Y1 to X0 Y1 and back.", cfg: MILL_Q, start: "G20 G17 G40 G49 G80 G90 G94\nG00 X0. Y0. S2000 M03\nZ0.1\n", goal: (r) => ([[1, 0], [1, 1], [0, 1]].every(([x, y]) => visits(r, [x, y, -0.1])) ? null : "The path must reach X1 Y0, X1 Y1 and X0 Y1 at Z-0.1."), why: "G01 Z-0.1 F10. / X1. / Y1. / X0. / Y0." }, "The research found no sourced duties for Prototype Machinist. This lesson teaches the closest sourced skills."],
    ["Manufacturing Technician", null, "Undefined; treated as a generalist", ["ops", "lean"], null,
      { k: "mc", q: "SMED tries to turn internal setup steps into...", a: ["External steps", "Inspection steps", "Maintenance steps", "Night-shift steps"], why: "External steps happen while the machine runs." }, "The research found no sourced duties for Manufacturing Technician. This lesson teaches a generalist base."],
    ["Machining Supervisor", "51-1011", "Scheduling, TWI and safety enforcement", ["lead", "lean"], null,
      { k: "mc", q: "In TWI Job Instruction, which step comes after presenting the operation?", a: ["Try out performance", "Prepare the worker", "Follow up", "Present again"], why: "Prepare, present, try out, follow up." }],
    ["Production Supervisor", "51-1011", "Scheduling, TWI and safety, plant-wide", ["lead", "lean"], null,
      { k: "mc", q: "Which of these is the HSE's trigger for immediate action on metalworking fluid?", a: ["A dipslide of 10⁶ cfu/ml", "A pH of 7", "A fluid level below half", "Any visible foam"], why: "10⁶ cfu/ml or more." }],
    ["Manufacturing Manager", "11-3051", "Budgets, OEE and lean", ["lean", "lead"], "eng",
      { k: "mc", q: "OEE is...", a: ["Availability × Performance × Quality", "Output ÷ hours", "Uptime ÷ planned time", "Good parts ÷ all parts"], why: "Three factors multiplied." }],
    ["Machine Shop Manager", "11-3051", "Quoting, capacity and staffing", ["lean", "lead"], "eng",
      { k: "num", g: "cutTime", q: "Quoting a 300 mm cut at 150 mm/min. Cut time in minutes?", ans: 2, tol: 0, unit: "min", why: "Tc = 300 / 150." }],
    ["Metrology Technician", "17-3028", "Calibration, uncertainty and traceability", ["cal"], "qual",
      { k: "mc", q: "Traceability to NIST means...", a: ["An unbroken chain of calibrations, each with stated uncertainty", "The gauge was made in the US", "The gauge was checked once", "The reading is exact"], why: "Unbroken chain with uncertainties." }],
    ["CMM Programmer", null, "Probe qualification and DMIS", ["cmm", "cal"], "qual",
      { k: "mc", q: "Before measuring, a CMM program usually aligns the part...", a: ["3-2-1, like a fixture", "By eye", "Only on one face", "After the report"], why: "Same logic as 3-2-1 location." }],
    ["Quality Control Technician", "51-9061", "Inspection, gauges and SPC", ["stats", "cal"], "qual",
      { k: "mc", q: "A gage study shows 35% R&R. Verdict?", a: ["Unacceptable", "Acceptable", "Conditional", "Excellent"], why: "Over 30% is unacceptable." }],
    ["Manufacturing Quality Engineer", "17-2112", "PPAP, FAI, 8D and Cpk", ["quality", "stats"], "qual",
      { k: "mc", q: "PPAP expects initial studies to show...", a: ["Ppk above 1.67", "Cpk above 1.00", "Cp of exactly 1.33", "Zero defects"], why: "Ppk > 1.67 initial, Cpk ≥ 1.33 ongoing." }],
  ];
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function roleUnit(name) {
    const r = ROLES.find((x) => x[0] === name);
    if (!r) return null;
    const [, code, focus, br, cred, own, gap] = r;
    const facts = [];
    if (code) facts.push([`Closest O*NET occupation: ${code} ${OCC[code] || OCC[code.split(".")[0]] || ""}.${PAY[code] ? ` ${PAY[code][0].toUpperCase() + PAY[code].slice(1)}.` : ""}`, PAY[code] ? `${SRC.onet}; ${SRC.bls}` : SRC.onet]);
    else facts.push(["This title has no O*NET occupation of its own. It is an employer job title.", SRC.onet]);
    facts.push([`What this role adds on top of the shared core: ${focus}.`, SRC.rep]);
    if (cred) facts.push([CRED[cred], SRC.rep]);
    const others = ROLES.filter((x) => x[0] !== name && x[2] !== focus).map((x) => x[2]);
    const qs = [
      code
        ? { k: "mc", q: `Which O*NET occupation is the closest match for ${name}?`, a: [`${code} ${OCC[code] || OCC[code.split(".")[0]]}`, ...shuffle(Object.keys(OCC).filter((c) => c !== code && OCC[c] !== OCC[code])).slice(0, 3).map((c) => `${c} ${OCC[c]}`)], why: `The report anchors ${name} to ${code}.` }
        : { k: "mc", q: `Does ${name} have its own O*NET occupation?`, a: ["No, it's an employer job title", "Yes, 51-4041", "Yes, 17-2112", "Yes, 51-9161"], why: "The report found no O*NET code for it." },
      { k: "mc", q: `What does ${name} go deeper into than the shared core?`, a: [focus, ...shuffle(others).slice(0, 3)], why: focus + "." },
      own,
    ];
    return { id: "r-" + slug(name), title: name, facts, qs, gap: gap || BR[br[0]]?.gap && null, branches: br };
  }
  function unitsFor(role) {
    const ru = roleUnit(role);
    const list = [];
    if (ru) list.push(ru);
    list.push(...CORE);
    for (const b of ru ? ru.branches : []) list.push({ id: "b-" + b, ...BR[b] });
    return list;
  }

  // ---------- fresh numbers ----------
  // A worked-math question tagged with g gets new inputs each time it is built. Only the
  // inputs change: the formula, any stated constants (Taylor's n and C, the 4:1 rule, the
  // 10% clearance rule) and the ISO coarse pitches stay as the source gives them. Questions
  // that read a table (ISO 2768, fits) keep their numbers, because a new size needs a new
  // table row.
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const int = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const fx = (n, dp = 3) => String(+(+n).toFixed(dp));
  const ins = (n) => n.toFixed(3).replace(/^0/, "");
  const rpm = (k, v, d) => Math.round((k * v) / (Math.PI * d));
  const GEN = {
    rpmIn() { const v = pick([300, 400, 500, 600, 700, 800]), d = pick([0.25, 0.375, 0.5, 0.75, 1]), a = rpm(12, v, d);
      return { q: `${v} SFM with a ${d} in cutter. RPM? (Use 12 × SFM / (π × D).)`, ans: a, tol: 3, why: `12 × ${v} = ${12 * v}. π × ${d} = ${fx(Math.PI * d, 3)}. ${12 * v} / ${fx(Math.PI * d, 3)} = ${a} RPM. Worked from the formula.` }; },
    g96() { const v = pick([300, 400, 500, 600]), d = pick([1, 1.5, 2, 2.5, 3, 4]), a = rpm(12, v, d);
      return { q: `G96 S${v} (SFM) at a ${d.toFixed(1)} in diameter. RPM?`, ans: a, tol: 1, why: `12 × ${v} / (π × ${d}) = ${a}.` }; },
    rpmDrill() { const d = pick([0.25, 0.375, 0.5, 0.625, 0.75]), a = rpm(12, 100, d);
      return { q: `HSS drill, 100 SFM, ${d} in diameter. RPM?`, ans: a, tol: 1, why: `12 × 100 / (π × ${d}) = ${a}.` }; },
    rpmMm() { const v = pick([100, 150, 200, 250, 300]), d = pick([6, 8, 10, 12, 16, 20]), a = rpm(1000, v, d);
      return { q: `Metric: ${v} m/min with a ${d} mm cutter. RPM? (Use 1000 × Vc / (π × D).)`, ans: a, tol: 3, why: `1000 × ${v} = ${1000 * v}. π × ${d} = ${fx(Math.PI * d, 2)}. ${1000 * v} / ${fx(Math.PI * d, 2)} = ${a} RPM.` }; },
    ipm() { const n = pick([2000, 2500, 3000, 3500, 4000, 4500, 5000]), z = pick([2, 3, 4]), f = pick([0.001, 0.0015, 0.002, 0.003]), a = n * z * f;
      return { q: `${n} RPM, ${z} teeth, ${f} in per tooth. Feed in inches per minute?`, ans: +a.toFixed(2), tol: 0.1, why: `RPM × teeth × chip load = ${n} × ${z} × ${f} = ${fx(a, 2)} ipm.` }; },
    rctf() { const p = pick([5, 10, 15, 20, 25, 30, 40]), x = 1 - (2 * p) / 100, a = 1 / Math.sqrt(1 - x * x);
      return { q: `RCTF at ${p}% radial stepover?`, ans: +a.toFixed(3), tol: 0.002, why: `1 / √(1 − ${fx(x, 2)}²) = ${fx(a, 3)}.` }; },
    taylor() { const v = pick([300, 375, 500, 600, 750]), a = (1500 / v) ** 4;
      return { q: `Carbide, n = 0.25, C = 1500. Tool life at ${v} ft/min, in minutes?`, ans: +a.toFixed(1), tol: 0.5, why: `T = (1500/${v})^4 = ${fx(a, 1)} min. Worked from Taylor's equation.` }; },
    rmax() { const f = pick([0.05, 0.1, 0.15, 0.2, 0.25, 0.3]), r = pick([0.2, 0.4, 0.8, 1.2]), a = ((f * f) / (8 * r)) * 1000;
      return { q: `Feed ${f} mm/rev, nose radius ${r} mm. Rmax in µm?`, ans: +a.toFixed(3), tol: Math.max(0.005, +(a * 0.002).toFixed(3)), why: `${f}² / (8 × ${r}) = ${fx(a / 1000, 6)} mm = ${fx(a, 3)} µm.` }; },
    tapM() { const [m, p] = pick([[3, 0.5], [4, 0.7], [5, 0.8], [6, 1], [8, 1.25], [10, 1.5], [12, 1.75]]), s = pick([100, 200, 250, 300, 400, 500]), a = +(s * p).toFixed(2);
      return { q: `Tapping M${m} × ${p} at S${s}. Feed in mm/min?`, ans: a, tol: 0.01, why: `F = S × pitch = ${s} × ${p} = ${a}.` }; },
    tapP() { const p = pick([0.5, 0.7, 0.8, 1, 1.25, 1.5, 2]), s = pick([200, 300, 400, 500, 600, 800]), a = +(s * p).toFixed(2);
      return { q: `Tapping with a ${p} mm pitch at S${s} in per-minute mode. F in mm/min?`, ans: a, tol: 0.01, why: `F = S × pitch = ${s} × ${p} = ${a}.` }; },
    cutTime(q) { const L = pick([60, 90, 120, 150, 200, 240, 300, 360, 450]), F = pick([100, 120, 150, 180, 200, 240, 300, 450, 600]), a = L / F;
      return { q: `${/^Quoting/.test(q.q) ? "Quoting a" : "A"} ${L} mm cut at ${F} mm/min. Cut time in minutes?`, ans: +a.toFixed(2), tol: 0.01, why: `Tc = length / feed = ${L} / ${F} = ${fx(a, 2)} min.` }; },
    tur() { const t = pick([0.01, 0.02, 0.04, 0.05, 0.08, 0.1, 0.2]), a = t / 4;
      return { q: `Tolerance ±${t} mm. With the 4:1 rule (TUR, the test uncertainty ratio), what is the largest measurement uncertainty you can accept, in mm?`, ans: +a.toFixed(4), tol: 0.0001, why: `${t} / 4 = ${fx(a, 4)} mm. Worked from the 4:1 rule.` }; },
    mic() { const sl = int(2, 49) / 2, th = int(0, 49) / 100, ve = int(0, 9) / 1000, a = sl + th + ve;
      return { q: `Micrometer: sleeve ${sl.toFixed(1)} mm, thimble ${th.toFixed(2)} mm, vernier ${ve.toFixed(3)} mm. Reading?`, ans: +a.toFixed(3), tol: 0.0005,
        why: `${sl.toFixed(1)} + ${th.toFixed(2)} + ${ve.toFixed(3)} = ${a.toFixed(3)} mm. Same method as the Starrett example.` }; },
    mmc() { const pos = pick([0.005, 0.01, 0.014, 0.02]), m = pick([0.25, 0.375, 0.49, 0.5, 0.625]), b = int(1, 9) / 1000;
      return { q: `Position ${ins(pos)} at MMC on a hole with MMC ${ins(m)}. The hole measures ${ins(m + b)}. Total allowed position tolerance?`, ans: +(pos + b).toFixed(3), tol: 0.0002,
        why: `Bonus = ${ins(m + b)} − ${ins(m)} = ${ins(b)}. Total = ${ins(pos)} + ${ins(b)} = ${ins(pos + b)}. Worked from the bonus rule.` }; },
    xRad() { const x = pick([1, 1.5, 2, 2.5, 3, 4, 5]);
      return { q: `A Fanuc lathe tool sits at X${x.toFixed(1)}. How far is the tip from the centre line, in inches?`, ans: x / 2, tol: 0.0001, why: `X is the diameter, the full width, so the tip is half of it: ${x} / 2 = ${fx(x / 2, 2)} from the centre.` }; },
    wearX() { const d = int(1, 6) / 1000, over = Math.random() < 0.5;
      return { q: `A turned diameter measures ${d.toFixed(3)} in ${over ? "oversize" : "undersize"}. By how much do you change the X wear offset? (Sign matters.)`, ans: over ? -d : d, tol: 0.00001,
        why: `X is a diameter, so the full ${d.toFixed(3)} ${over ? "comes off" : "goes back on"}. Worked from the X-is-diameter rule.` }; },
    cpk() { const mean = pick([9.97, 9.98, 9.99, 10, 10.01, 10.02, 10.03]), s = pick([0.005, 0.01, 0.015, 0.02]), up = 10.05 - mean, lo = mean - 9.95, a = Math.min(up, lo) / (3 * s);
      return { q: `USL 10.05, LSL 9.95, mean ${mean.toFixed(2)}, s ${s}. Cpk?`, ans: +a.toFixed(3), tol: 0.002, why: `min(${up.toFixed(2)}, ${lo.toFixed(2)}) / ${fx(3 * s, 3)} = ${fx(a, 3)}.` }; },
    oee() { const av = pick([0.75, 0.8, 0.85, 0.9, 0.95]), pf = pick([0.8, 0.85, 0.9, 0.95]), ql = pick([0.9, 0.95, 0.98, 0.99]), a = av * pf * ql * 100;
      return { q: `Availability ${av.toFixed(2)}, performance ${pf.toFixed(2)}, quality ${ql.toFixed(2)}. OEE in %?`, ans: +a.toFixed(1), tol: 0.1, why: `${av} × ${pf} × ${ql} = ${fx(a / 100, 4)}.` }; },
    rss() { const [x, y] = pick([[0.003, 0.004], [0.006, 0.008], [0.005, 0.012], [0.008, 0.015], [0.002, 0.005], [0.004, 0.007]]), a = Math.hypot(x, y);
      return { q: `Components ${x} and ${y} (independent). uc?`, ans: +a.toFixed(4), tol: 0.0001, why: `√(${x}² + ${y}²) = ${fx(a, 4)}.` }; },
    expU() { const u = int(2, 9) / 1000;
      return { q: `uc ${u}, k = 2. Expanded uncertainty U?`, ans: +(2 * u).toFixed(3), tol: 0.0001, why: `U = k × uc = 2 × ${u} = ${fx(2 * u, 3)}.` }; },
    clear() { const t = pick([1, 1.5, 2, 3, 4, 5]), a = +(t * 0.1).toFixed(2);
      return { q: `Using the 10% shop rule, what's the per-side clearance for ${t} mm mild steel, in mm?`, ans: a, tol: 0.001, why: `10% × ${t} mm = ${a} mm per side.` }; },
    in2mm() { const v = pick([0.25, 0.5, 0.75, 1, 1.5, 2, 3]), a = +(v * 25.4).toFixed(3); return { q: `A drawing says ${v.toFixed(3)} in. How many millimetres is that?`, ans: a, tol: 0.001, why: `Inches to mm: multiply by 25.4. ${v} × 25.4 = ${a} mm.` }; },
    mm2in() { const v = pick([6.35, 12.7, 19.05, 25.4, 38.1, 50.8]), a = +(v / 25.4).toFixed(4); return { q: `A part is ${v} mm long. How many inches is that?`, ans: a, tol: 0.0005, why: `mm to inches: divide by 25.4. ${v} / 25.4 = ${a.toFixed(3)} in.` }; },
    tolHi() { const n = pick([20, 40, 50, 60, 80]), t = pick([0.1, 0.2, 0.3]), lo = Math.random() < 0.5, a = +(lo ? n - t : n + t).toFixed(3);
      return { q: `The size is ${n} ± ${t} mm. What is the ${lo ? "smallest" : "largest"} good size, in mm?`, ans: a, tol: 0.0001, why: `± means plus or minus, so the ${lo ? "smallest" : "largest"} good size is ${n} ${lo ? "−" : "+"} ${t} = ${a} mm.` }; },
  };
  const fresh = (q) => (q.g && GEN[q.g] ? { ...q, ...GEN[q.g](q) } : q);
  // A small stable hash, so each role gets its own picks that stay put between visits.
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // ---------- role track ----------
  // The five units on the lessons screen, built from the same facts and questions as the kit
  // so nothing new is claimed. They play in the main lesson player: facts become worked
  // cards (two to a card, each with its source), questions become choice or typed answers.
  // Simulator questions stay in the kit, where the simulator is.
  const TRACK_KEY = (role) => "track:cnc:" + slug(role);
  function trackUnits(role) {
    const ru = roleUnit(role);
    if (!ru) return null;
    const core = Object.fromEntries(CORE.map((u) => [u.id, u]));
    const br = ru.branches.map((b) => BR[b]).filter(Boolean);
    const key = TRACK_KEY(role);
    const build = (u, parts, extra = []) => {
      const out = [];
      let n = 0;
      const id = () => `${key}:${u}:${n++}`;
      for (const p of parts) {
        for (let i = 0; i < p.facts.length; i += 2) {
          const two = p.facts.slice(i, i + 2);
          out.push({ id: id(), kind: "learn", prompt: p.title, points: two.map(([t, s]) => ({ t, s })), explain: "" });
        }
        if (p.gap) out.push({ id: id(), kind: "learn", gap: true, prompt: `Not taught yet: ${p.title.toLowerCase()}`, explain: p.gap });
        // Ids are given in source order, so a card's SRS history follows its question,
        // then the questions are dealt in a new order each time.
        // A "Same numbers" question stays right after the one it leans on.
        const groups = [];
        for (const q of p.qs) {
          const e = convert(q, id);
          if (!e) continue;
          if (/^Same /.test(q.q) && groups.length) groups[groups.length - 1].push({ ...e, dep: true }); else groups.push([e]);
        }
        out.push(...shuffle(groups).flat());
      }
      for (const q of extra) { const e = convert(q, id, q.step); if (e) out.push(e); }
      return out;
    };
    const roleFacts = { title: role, facts: ru.facts, qs: ru.qs.slice(0, 2), gap: ru.gap };
    // Step 5 runs one job in shop order and reuses a question from each core unit, then the
    // role's own question. It is review in a sequence, not a new duty list: the research
    // has no sourced day-to-day duties for several roles.
    // Each role gets its own question per step (a stable pick), and worked-math ones get
    // fresh numbers, so this unit isn't a replay of the earlier ones.
    const firstQ = (u) => { const c = core[u].qs.filter((q) => q.k !== "sim"); return c[hash(role + u) % c.length]; };
    const steps = [["c1", "The print"], ["c5", "Set the machine"], ["c3", "Work out the cut"], ["c4", "Run it safely"], ["c2", "Measure the part"]]
      .map(([u, s]) => ({ ...firstQ(u), step: s }));
    const job = { title: "One job, start to finish", facts: [
      ["This unit takes one part through the shop in order: read the print, set the machine, work out the cut, run it safely and measure it. Each step asks a question from the earlier units.", SRC.rep],
      [`It ends with the work ${role} adds on top of the core: ${ru.facts[1][0].replace(/^What this role adds on top of the shared core: /, "").replace(/\.$/, "")}.`, SRC.rep],
    ], qs: [] };
    return { key, units: [
      build(0, [roleFacts, core.c1]),
      build(1, [core.c5, ...br.slice(0, 1)]),
      build(2, [core.c3, ...br.slice(1, 2)]),
      build(3, [core.c4, core.c2]),
      build(4, [job, ...br.slice(2)], [...steps, { ...ru.qs[2], step: `What ${role} adds` }]),
    ] };
  }
  function convert(q, id, step) {
    if (!q || q.k === "sim") return null;
    q = fresh(q);
    const prompt = step ? `${step}. ${q.q}` : q.q;
    // About a third of the time a multiple-choice question comes as one answer to judge,
    // right or wrong, so the same fact gets asked a second way.
    if (q.k === "mc" && Math.random() < 0.35) {
      const shown = Math.random() < 0.5 ? q.a[0] : pick(q.a.slice(1));
      const right = shown === q.a[0];
      return { id: id(), kind: "choice", fixed: true, prompt, claim: shown, options: ["Right", "Wrong"], answer: right ? 0 : 1,
        explain: right ? q.why : `The answer is "${q.a[0]}". ${q.why}` };
    }
    if (q.k === "mc") {
      const options = shuffle(q.a);
      return { id: id(), kind: "choice", prompt, options, answer: options.indexOf(q.a[0]), explain: q.why };
    }
    if (q.k === "order") return { id: id(), kind: "parsons", order: true, prompt, lines: q.lines, explain: q.why };
    if (q.k === "num") {
      return { id: id(), kind: "type", prompt, num: q.ans, tol: q.tol, unit: q.unit, answers: [`${q.ans}${q.unit ? " " + q.unit : ""}`],
        label: "Answer", term: q.unit ? `answer (${q.unit})` : "answer", explain: q.why };
    }
    if (q.k === "type") {
      return { id: id(), kind: "type", prompt, gcode: true, answers: q.ans, label: "One way that works", term: "G-code", mono: true, explain: q.why };
    }
    return null;
  }

  // ---------- before you start ----------
  // For learners who picked "I'm new to it": six short units that explain the basics from
  // scratch, plus the intro video. Each unit gives the idea, then a worked example to follow
  // step by step, then questions that make you use it, aimed at the usual beginner traps
  // (inches mixed with millimetres, resolution taken for accuracy, radius for diameter).
  // Facts come from the sources the core units already use, plus O*NET 51-4041 and 51-9161.
  const OSHA_LOTO = "OSHA 29 CFR 1910.147";
  const BEGIN = [
    { title: "What CNC machinists do", sub: "The job, in O*NET's words", facts: [
      ["CNC means computer numerical control: a computer moves the machine by following the numbers in a program. A CNC operator (O*NET 51-9161) sets up and runs these machines, which cut metal or plastic. That means fitting the cutting tools, the holders that grip the part (fixtures) and the part itself (the workpiece), lining them up, and checking the finished sizes.", "O*NET 51-9161.00"],
      ["A machinist (O*NET 51-4041) works out sizes and how far off each one may be (the tolerance), using micrometers and calipers, which are precise measuring tools. Machinists cut parts to the drawing on lathes (the part spins), mills (the cutter spins) and grinders, then check them.", "O*NET 51-4041.00"],
      ["O*NET sorts jobs into Job Zones by how much preparation they need, from 1 (little or none) to 5 (a lot). Operators are in Zone 1 to 2: a few days to a year of training. Machinists are in Zone 3, often through an apprenticeship, which is paid training on the job.", SRC.onet],
      ["Every CNC role builds on the same five things: units, measuring, speeds and feeds, axes and code, and safety. These six units teach them from scratch. The role track comes after.", SRC.rep],
    ], qs: [
      { k: "mc", q: "A part comes off the machine. What does O*NET say an operator does next?", a: ["Checks its sizes with precise measuring tools", "Ships it straight away", "Rewrites the program", "Orders new metal"], why: "O*NET 51-9161 lists checking finished sizes with precision measuring instruments." },
      { k: "mc", q: "Which tools does O*NET name for a machinist working out sizes and tolerances?", a: ["Micrometers and calipers", "Tape measures and spirit levels", "Multimeters", "Torque wrenches"], why: "O*NET 51-4041: calculate dimensions and tolerances using micrometers or vernier calipers." },
      { k: "mc", q: "Fitting and lining up the tools, the fixtures and the workpiece is part of…", a: ["Setting up the machine", "Writing the program", "Inspecting the finished part", "Drawing the part"], why: "O*NET 51-9161 lists mounting and aligning tools, fixtures and workpieces as setup work." },
      { k: "mc", q: "Which job usually needs less training to start?", a: ["CNC operator (51-9161)", "Machinist (51-4041)", "They need the same", "Tool and die maker (51-4111)"], why: "Operators are in Job Zone 1 to 2; machinists and tool and die makers in Zone 3." },
    ] },
    { title: "Inches, millimetres and tolerances", sub: "Reading the numbers on a drawing", facts: [
      ["One inch (in) is exactly 25.4 millimetres (mm). Shops use both, so the first thing to check on a drawing or a program is which one it uses.", "NIST, the international inch"],
      ["To turn inches into mm, multiply by 25.4: a drawing that says 2.000 in means 2 × 25.4 = 50.8 mm. To go back, divide: 12.7 mm / 25.4 = 0.500 in.", "Worked from 1 in = 25.4 mm"],
      ["No part comes out exactly to size, so the drawing says how far off it may be: the tolerance. ± means plus or minus, so 50 ± 0.3 mm allows 0.3 mm over or under. Where a size has no tolerance written next to it, a general rule book (a standard) such as ISO 2768-1 sets one. In its medium class, called m, a 50 mm length may be ±0.3 mm.", "ISO 2768-1, via the report"],
      ["Worked example: 50 ± 0.3 mm means anything from 49.7 (50 − 0.3) to 50.3 (50 + 0.3) is a good part. 50.35 is scrap, a part that can't be used, even though it is close.", "Worked from ISO 2768-1 class m"],
      ["A drawing shows the part from several sides, called views. They can be laid out in two ways. ISO, the international standards body, uses first-angle by default; ASME, the American one, uses third-angle. A small symbol on the drawing says which, so check it before you read a view.", SRC.rep],
    ], qs: [
      { k: "num", g: "in2mm", q: "A drawing says 2.000 in. How many millimetres is that?", ans: 50.8, tol: 0.001, unit: "mm", why: "2 × 25.4 = 50.8 mm." },
      { k: "num", g: "mm2in", q: "A part is 12.7 mm long. How many inches is that?", ans: 0.5, tol: 0.0005, unit: "in", why: "12.7 / 25.4 = 0.500 in." },
      { k: "num", g: "tolHi", q: "The size is 50 ± 0.3 mm. What is the largest good size, in mm?", ans: 50.3, tol: 0.0001, unit: "mm", why: "50 + 0.3 = 50.3 mm." },
      { k: "mc", q: "A part should be 50 ± 0.3 mm and measures 50.35 mm. Is it good?", a: ["No, it is over 50.3", "Yes, it is close enough", "Yes, because 0.35 rounds to 0.3", "Only if it is a hole"], why: "The largest good size is 50.3. Close is not inside." },
      { k: "mc", q: "An ISO drawing has no note about how its views are laid out. Which layout should you assume?", a: ["First-angle", "Third-angle", "Isometric", "There is no default"], why: "ISO defaults to first-angle. ASME defaults to third-angle." },
    ] },
    { title: "Measuring a part", sub: "Calipers, micrometers and what a reading means", facts: [
      ["A caliper measures by closing two jaws on the part. A digital one that shows 0.01 mm steps may only be accurate to ±0.02 mm. The smallest step it shows is its resolution. How close to the true size it is promised to be is its accuracy. They are not the same.", "Mitutoyo"],
      ["Worked example: the caliper reads 25.43 mm, accurate to ±0.02. The true size is somewhere from 25.41 (25.43 − 0.02) to 25.45 (25.43 + 0.02) mm.", "Worked from the Mitutoyo specification"],
      ["A micrometer measures by turning a fine screw. You add up three scales: the sleeve (the fixed barrel, in 0.5 mm steps), the thimble (the part you turn, in 0.01 mm steps) and the vernier (a fine scale, in 0.001 mm steps). 6 + 0.21 + 0.003 = 6.213 mm.", "Starrett"],
      ["Uncertainty is how far a measurement might be from the true size. Your measuring tool should be at least four times better than the tolerance: its uncertainty a quarter of the tolerance or less. This is the 4:1 rule.", "Mitutoyo / ANSI Z540.3"],
      ["Length is defined at 20 °C. Metal grows a little when it is warm, so a part straight off the machine measures bigger than it will be once it cools.", "ISO 1"],
    ], qs: [
      { k: "mc", q: "A caliper shows 0.01 mm steps. Can you trust it to 0.01 mm?", a: ["No, its accuracy is ±0.02 mm", "Yes, that's what it shows", "Yes, if the battery is new", "Only above 200 mm"], why: "Resolution is the smallest step it shows. Accuracy is how close it is promised to be." },
      { k: "num", g: "mic", q: "Micrometer: sleeve 7.5 mm, thimble 0.28 mm, vernier 0.002 mm. Reading?", ans: 7.782, tol: 0.0005, unit: "mm", why: "7.5 + 0.28 + 0.002 = 7.782 mm." },
      { k: "num", g: "tur", q: "Tolerance ±0.04 mm. With the 4:1 rule, what is the largest measurement uncertainty you can accept?", ans: 0.01, tol: 0.0005, unit: "mm", why: "0.04 / 4 = 0.01 mm." },
      { k: "mc", q: "At what temperature is length defined?", a: ["20 °C", "0 °C", "25 °C", "Whatever the shop is"], why: "ISO 1 sets 20 °C." },
      { k: "order", q: "Put a micrometer reading together in order.", lines: ["Read the sleeve", "Add the thimble", "Add the vernier", "Write the total"], why: "Sleeve first, then thimble, then vernier, then add them up." },
    ] },
    { title: "Speed and feed", sub: "How fast it spins, how fast it moves", facts: [
      ["The spindle is the part of the machine that spins. Its speed is in RPM, revolutions (turns) per minute. Cutting speed is how fast the cutting edge passes the metal: SFM, surface feet per minute, or m/min in metric.", "UPenn, Wikipedia"],
      ["RPM comes from cutting speed: RPM = 12 × SFM / (π × D). D is the cutter's diameter, its width across, in inches. π (pi) is about 3.14. The 12 turns feet into inches. In metric: RPM = 1000 × Vc / (π × D), with Vc in m/min and D in mm.", "UPenn, Wikipedia"],
      ["Worked example: 600 SFM with a 0.5 in cutter. 12 × 600 = 7200. π × 0.5 = 1.571. 7200 / 1.571 = 4584 RPM. A smaller cutter needs more RPM for the same speed.", "Worked from the formula"],
      ["Feed is how fast the cutter moves through the metal, here in inches per minute (ipm). Each tooth takes a small bite, the chip load. Feed = RPM × number of teeth × chip load. 4584 RPM, 3 teeth, 0.002 in per tooth: 4584 × 3 × 0.002 = 27.5 ipm.", SRC.rep],
      ["Cut time = length / feed rate. 120 mm at 240 mm/min takes 0.5 minutes.", SRC.rep],
    ], qs: [
      { k: "num", g: "rpmIn", q: "600 SFM with a 0.5 in cutter. RPM? (Use 12 × SFM / (π × D).)", ans: 4584, tol: 3, unit: "RPM", why: "12 × 600 = 7200. π × 0.5 = 1.571. 7200 / 1.571 = 4584 RPM." },
      { k: "num", g: "rpmMm", q: "Metric: 200 m/min with a 10 mm cutter. RPM? (Use 1000 × Vc / (π × D).)", ans: 6366, tol: 3, unit: "RPM", why: "1000 × 200 = 200000. π × 10 = 31.42. 200000 / 31.42 = 6366 RPM." },
      { k: "num", g: "ipm", q: "4584 RPM, 3 teeth, 0.002 in per tooth. Feed in inches per minute?", ans: 27.5, tol: 0.1, unit: "ipm", why: "4584 × 3 × 0.002 = 27.5 ipm." },
      { k: "mc", q: "Same cutting speed, but a cutter half the diameter. The RPM…", a: ["Doubles", "Halves", "Stays the same", "Goes up four times"], why: "D is on the bottom of the formula, so half the D gives twice the RPM." },
      { k: "mc", q: "Someone puts 12.7 into the inch formula for a 12.7 mm cutter. What happens?", a: ["The RPM comes out about 25 times too low", "Nothing, it's the same cutter", "The RPM comes out 25 times too high", "The feed doubles"], why: "The inch formula wants 0.5 in. 12.7 is 25.4 times bigger, so the RPM is 25.4 times too small." },
    ] },
    { title: "Axes and your first G-code", sub: "X, Y, Z and the codes that move them", facts: [
      ["An axis is a direction the machine can move in. ISO 841 names them: Z runs along the spindle, and X and Y are at right angles to it. A, B and C are turns around X, Y and Z. You write the program as if the tool moves, even when the table moves the part instead.", "ISO 841"],
      ["A CNC program, called G-code, is lines of short codes: a letter and a number. G00 is a rapid move through the air. G01 is a straight cut at the feed rate F. S sets the spindle speed, M03 starts it turning clockwise, and M08 turns on the coolant, the liquid that cools the cut.", "Haas, LinuxCNC"],
      ["The machine must know where the part is. A work offset such as G54 stores where the part's zero point is. G43 H01 adds the length of tool 1, so Z means the tip of the tool.", "Haas, LinuxCNC"],
      ["On a lathe, X is the diameter, the full width across the part (on Fanuc-style and Haas controls). So a tool at X2.0 is 1.0 from the centre line.", "Haas"],
      ["Worked example: G00 X1. Y1., then Z0.1, then S2000 M03, then G01 Z-0.1 F10. That means: rapid over the spot, rapid to just above the part, start the spindle, then feed 0.1 into the metal.", "Worked from the code meanings above"],
    ], qs: [
      { k: "mc", q: "Which axis runs along the spindle?", a: ["Z", "X", "Y", "A"], why: "ISO 841: Z is parallel to the spindle." },
      { k: "mc", q: "What is the difference between G00 and G01?", a: ["G00 moves at rapid; G01 cuts at the feed rate", "G00 cuts; G01 moves at rapid", "G00 is for lathes only", "They are the same"], why: "G00 is a rapid move through the air. G01 is a straight cut at the feed rate F." },
      { k: "num", g: "xRad", q: "A lathe tool sits at X2.0. How far is the tip from the centre line, in inches?", ans: 1, tol: 0, unit: "in", why: "X is the diameter, the full width, so the tip is half of it: 1.0 from the centre." },
      { k: "type", q: "Write the code that starts the spindle clockwise.", ans: ["M03"], why: "M03 is spindle on, clockwise." },
      { k: "order", q: "Put these lines in order for a first cut.", lines: ["G00 X1. Y1.", "Z0.1", "S2000 M03", "G01 Z-0.1 F10."], why: "Rapid over the spot, rapid down close, spindle on, then feed into the part. Never feed into metal with the spindle stopped." },
    ] },
    { title: "Safety at the machine", sub: "Guards, lockout and the coolant mist", facts: [
      ["A guard is a cover or barrier that keeps hands out of the cutting zone. OSHA, the US workplace safety agency, requires machines to be guarded (rule 1910.212). In the UK, PUWER, the work equipment regulations, puts fixed guards first in regulation 11.", "OSHA, HSE / PUWER"],
      ["Lockout means cutting a machine off from its energy (electricity, air, oil pressure, springs) and fitting your own padlock, so nobody can start it while you work. OSHA's six steps: prepare, shut down, isolate, apply lockout devices, relieve stored energy, verify.", OSHA_LOTO],
      ["A stop button is not a lock: someone else can press start. A tag is a warning only. Each lock is removed by the person who put it on.", OSHA_LOTO],
      ["Coolant (metalworking fluid) can make a fine mist that harms your lungs. NIOSH, the US agency that researches work safety, recommends keeping it below 0.4 mg/m³ over a 10-hour shift. mg/m³ means milligrams in each cubic metre of air; this limit counts the part that reaches the chest (thoracic).", "NIOSH"],
    ], qs: [
      { k: "order", q: "Put OSHA's six lockout steps in order.", lines: ["Prepare for shutdown", "Shut the machine down", "Isolate it from its energy", "Apply lockout devices", "Relieve stored energy", "Verify the isolation"], why: "Prepare, shut down, isolate, lock out, relieve stored energy, verify. Verifying last proves it before anyone reaches in." },
      { k: "mc", q: "A chip wraps around the tool. The spindle is stopped with the stop button. Can you reach in now?", a: ["No, lock out its energy first", "Yes, it's stopped", "Yes, if you're quick", "Only with gloves on"], why: "A stop button isn't a lock. Someone can press start." },
      { k: "mc", q: "Under PUWER regulation 11, what comes first?", a: ["Fixed guards", "Training", "Warning signs", "Personal protective equipment"], why: "The order starts with fixed guards." },
      { k: "num", q: "NIOSH limit for metalworking fluid mist (thoracic), in mg/m³?", ans: 0.4, tol: 0.001, unit: "mg/m³", why: "0.4 thoracic, 0.5 total, over a 10-hour shift." },
      { k: "mc", q: "Who may take off your lock?", a: ["Only you", "Your supervisor", "Anyone on the next shift", "Whoever needs the machine"], why: "Under 1910.147(e)(3) each device is removed by the person who applied it, with one written exception for when they can't be reached." },
    ] },
  ];
  const BEGIN_KEY = "begin:cnc";
  function beginnerUnits() {
    return BEGIN.map((u, k) => {
      let n = 0;
      const id = () => `${BEGIN_KEY}:${k}:${n++}`;
      const out = [];
      for (let i = 0; i < u.facts.length; i += 2) {
        out.push({ id: id(), kind: "learn", prompt: u.title, points: u.facts.slice(i, i + 2).map(([t, s]) => ({ t, s })), explain: "" });
      }
      const qs = [];
      for (const q of u.qs) { const e = convert(q, id); if (e) qs.push(e); }
      return out.concat(shuffle(qs));
    });
  }

  // ---------- code-answer normaliser ----------
  // Comments go, and words split on their letters, so "G43H01Z1.M08" equals "G43 H01 Z1. M08".
  const normCode = (s) => (String(s).toUpperCase().replace(/\([^)]*\)?/g, " ").replace(/;.*$/gm, " ").match(/[A-Z][+-]?[\d.]*/g) || [])
    .map((w) => { const m = w.match(/^([A-Z])([+-]?)0*(\d*)(\.?)(\d*)$/); if (!m) return w; let [, L, sg, a, , f] = m; f = f.replace(/0+$/, ""); return L + sg + (a || "0") + (f ? "." + f : ""); })
    .sort().join(" ");

  // ---------- your own machines ----------
  // A machine is a set of limits the simulator checks a program against, a simple
  // frame drawn in 3D, and an optional imported model (STL or OBJ).
  const MAX_TRIS = 1500000;
  const uf = (from, to) => (from === to ? 1 : from === "inch" ? 25.4 : 1 / 25.4);
  const r2 = (v) => Math.round(v * 100) / 100;
  const num = (v, lo, hi, d) => { const n = Number(v); return isFinite(n) && n >= lo && n <= hi ? n : d; };
  const uName = (u) => (u === "inch" ? "in" : "mm");
  function newMachine(type, units) {
    const k = units === "mm" ? 25 : 1;
    const base = { id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, units: units === "mm" ? "mm" : "inch", frame: true, model: null };
    return type === "mill"
      ? { ...base, name: "My mill", dialect: "haas", travel: { x: 20 * k, y: 16 * k, z: 20 * k }, maxRpm: 8000, maxFeed: 400 * k, tools: 20 }
      : { ...base, name: "My lathe", dialect: "fanuc-a", maxDia: 10 * k, travel: { z: 20 * k }, maxRpm: 4000, tools: 12 };
  }
  function cleanModel(o) {
    if (!o || typeof o !== "object" || !/^[0-9a-f]{16}$/.test(o.id)) return null;
    const v3 = (a, lo, d) => (Array.isArray(a) && a.length === 3 ? a.map((v) => num(v, lo, 1e9, d)) : [d, d, d]);
    return {
      id: o.id, name: String(o.name || "model").slice(0, 80), units: o.units === "inch" ? "inch" : "mm", up: o.up === "y" ? "y" : "z",
      turn: [0, 90, 180, 270].includes(+o.turn) ? +o.turn : 0, scale: num(o.scale, 1e-4, 1e4, 1),
      ox: num(o.ox, -1e9, 1e9, 0), oy: num(o.oy, -1e9, 1e9, 0), oz: num(o.oz, -1e9, 1e9, 0),
      tris: Math.round(num(o.tris, 0, MAX_TRIS, 0)), min: v3(o.min, -1e9, 0), size: v3(o.size, 0, 0),
      color: /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : "#8d949b",
    };
  }
  function cleanMachine(o) {
    if (!o || typeof o !== "object" || (o.type !== "mill" && o.type !== "lathe")) return null;
    const m = newMachine(o.type, o.units), big = m.units === "mm" ? 100000 : 4000;
    m.name = String(o.name || "").slice(0, 60).trim() || m.name;
    if (DIALECTS[m.type].some((d) => d.id === o.dialect)) m.dialect = o.dialect;
    for (const ax of Object.keys(m.travel)) m.travel[ax] = num(o.travel?.[ax], 0.01, big, m.travel[ax]);
    if (m.type === "lathe") m.maxDia = num(o.maxDia, 0.01, big, m.maxDia);
    else m.maxFeed = num(o.maxFeed, 0.01, big * 100, m.maxFeed);
    m.maxRpm = num(o.maxRpm, 1, 200000, m.maxRpm);
    m.tools = Math.round(num(o.tools, 1, 999, m.tools));
    m.frame = o.frame !== false;
    m.model = cleanModel(o.model);
    return m;
  }

  // STL (binary or ASCII) and OBJ to a flat list of triangles, 9 floats each.
  function parseSTL(buf) {
    const dv = new DataView(buf);
    if (buf.byteLength >= 84) {
      const n = dv.getUint32(80, true);
      if (84 + n * 50 === buf.byteLength) {
        if (n > MAX_TRIS) throw new Error(`This model has ${n} triangles. The limit is ${MAX_TRIS}.`);
        const out = new Float32Array(n * 9);
        for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) out[i * 9 + j] = dv.getFloat32(84 + i * 50 + 12 + j * 4, true);
        return out;
      }
    }
    const txt = new TextDecoder().decode(buf), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g, v = [];
    let m;
    while ((m = re.exec(txt))) { v.push(+m[1], +m[2], +m[3]); if (v.length > MAX_TRIS * 9) throw new Error(`This model has more than ${MAX_TRIS} triangles.`); }
    if (!v.length || v.length % 9) throw new Error("This doesn't look like an STL file.");
    return new Float32Array(v);
  }
  function parseOBJ(txt) {
    const vs = [], out = [];
    for (const raw of txt.split("\n")) {
      const p = raw.trim().split(/\s+/);
      if (p[0] === "v") vs.push([+p[1], +p[2], +p[3]]);
      else if (p[0] === "f") {
        const ix = p.slice(1).map((t) => { const i = parseInt(t, 10); return i < 0 ? vs.length + i : i - 1; });
        for (let i = 1; i + 1 < ix.length; i++) for (const k of [ix[0], ix[i], ix[i + 1]]) {
          const q = vs[k]; if (!q) throw new Error("A face in this OBJ points at a vertex that isn't there.");
          out.push(q[0], q[1], q[2]);
        }
        if (out.length > MAX_TRIS * 9) throw new Error(`This model has more than ${MAX_TRIS} triangles.`);
      }
    }
    if (!out.length) throw new Error("No faces found in this OBJ file.");
    return new Float32Array(out);
  }
  function bbox(f) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < f.length; i++) { const a = i % 3, v = f[i]; if (!isFinite(v)) throw new Error("The model has points that aren't numbers."); if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
    return { min: lo, size: hi.map((v, a) => v - lo[a]) };
  }
  function toB64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function fromB64(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  async function upload(f32) {
    const r = await fetch("/api/models", { method: "POST", body: new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength) });
    if (!r.ok) throw new Error((await r.text()) || "The model couldn't be saved.");
    return (await r.json()).id;
  }

  // Checks against the machine's limits. Travel is checked as the distance the
  // tool covers on each axis, since where part zero sits on the table isn't known.
  function machineIssues(res, cfg, m, program) {
    const out = [], f = uf(cfg.units, m.units), mu = uName(m.units), su = uName(cfg.units);
    const mill = m.type === "mill", home = homeOf(cfg);
    const hp = mill ? [home.x, home.y, home.z] : [home.z, home.x];
    const isHome = (p) => p.every((v, i) => Math.abs(v - hp[i]) < 1e-6);
    const axes = mill ? [["X", 0, m.travel.x], ["Y", 1, m.travel.y], ["Z", 2, m.travel.z]] : [["Z", 0, m.travel.z]];
    for (const [name, i, trav] of axes) {
      let lo = Infinity, hi = -Infinity, loL = 0, hiL = 0;
      for (const sg of res.segs) {
        if (sg.type === "contour") continue;
        for (const p of sg.pts) { if (isHome(p)) continue; if (p[i] < lo) { lo = p[i]; loL = sg.line; } if (p[i] > hi) { hi = p[i]; hiL = sg.line; } }
      }
      const span = (hi - lo) * f;
      if (isFinite(span) && span > trav + 1e-6) out.push({ level: "warn", line: Math.max(loL, hiL), msg: `The tool moves ${r2(span)} ${mu} along ${name}, but ${m.name} has ${r2(trav)} ${mu} of ${name} travel.` });
    }
    if (!mill) {
      let r = 0, rl = 0;
      for (const sg of res.segs) if (sg.type !== "contour") for (const p of sg.pts) if (!isHome(p) && Math.abs(p[1]) > r) { r = Math.abs(p[1]); rl = sg.line; }
      if (2 * r * f > m.maxDia + 1e-6) out.push({ level: "warn", line: rl, msg: `The tool reaches ${r2(2 * r * f)} ${mu} diameter, but ${m.name} turns up to ${r2(m.maxDia)} ${mu}.` });
      if (cfg.stock.dia * f > m.maxDia + 1e-6) out.push({ level: "warn", line: 1, msg: `The stock is ${r2(cfg.stock.dia)} ${su} across, more than ${m.name}'s ${r2(m.maxDia)} ${mu} maximum diameter.` });
    }
    const fast = res.snaps.find((sn) => isFinite(sn.S) && sn.S > m.maxRpm + 0.5);
    if (fast) out.push({ level: "warn", line: fast.line, msg: `This asks for ${Math.round(fast.S)} RPM${fast.css ? " (constant surface speed)" : ""}, but ${m.name}'s spindle tops out at ${m.maxRpm}. The cut won't run at the speed you planned.` });
    if (mill) {
      const sg = res.segs.find((x) => x.type !== "rapid" && x.type !== "contour" && x.fm === "PERMIN" && x.F * uf(x.pin ? "inch" : "mm", m.units) > m.maxFeed + 1e-6);
      if (sg) out.push({ level: "warn", line: sg.line, msg: `F${sg.F} is ${r2(sg.F * uf(sg.pin ? "inch" : "mm", m.units))} ${mu}/min, faster than ${m.name}'s ${r2(m.maxFeed)} ${mu}/min maximum feed.` });
    }
    String(program || "").split("\n").forEach((ln, i) => {
      const code = ln.replace(/\([^)]*\)/g, "").replace(/;.*/, "");
      for (const t of code.matchAll(/T(\d+)/gi)) {
        const n = !mill && t[1].length === 4 ? parseInt(t[1].slice(0, 2), 10) : parseInt(t[1], 10);
        if (n > m.tools) { out.push({ level: "warn", line: i + 1, msg: `T${t[1]} calls ${mill ? "tool" : "station"} ${n}, but ${m.name} has ${m.tools} ${mill ? "tool pockets" : "turret stations"}.` }); return; }
      }
    });
    return out;
  }

  // A plain frame around the work, sized from the machine's travel. It shows where
  // things are, not what a particular machine looks like.
  const IRON = "#8d949b", DARK = "#5d646b", STEEL = "#b4bac0";
  function frameProps(cfg, m, pos) {
    const kk = cfg.units === "inch" ? 1 : 0.1, f = uf(m.units, cfg.units), s = cfg.stock;
    const bx = (x, y, z, sx, sy, sz, color) => ({ shape: "box", x: x * kk, y: y * kk, z: z * kk, sx: sx * kk, sy: sy * kk, sz: sz * kk, color });
    if (m.type === "mill") {
      const b = stockBox(cfg), Tx = m.travel.x * f, Ty = m.travel.y * f, Tz = m.travel.z * f;
      const Lt = cfg.units === "inch" ? 2 : 50, th = Math.max(Tz * 0.06, s.h * 0.3);
      const tw = Tx * 1.2, td = Ty * 0.7, ty = -s.h - th / 2;
      const baseH = Tz * 0.35, baseY = -s.h - th - baseH / 2;
      const colD = Ty * 0.35, colZ = -b.cy - td / 2 - colD / 2 - Ty * 0.1;
      const colBottom = -s.h - th - baseH, colTop = Math.max(pos.z + Lt, 0) + Tz * 0.5;
      const hw = Math.max(Tx * 0.12, (s.tool || 0.5) * 3), hh = Tz * 0.25, hy = pos.z + Lt + hh / 2;
      const ramFront = -pos.y, ramBack = colZ + colD / 2, ramD = Math.max(ramFront - ramBack, 0.01);
      return [
        bx(b.cx, ty, -b.cy, tw, th, td, STEEL),
        bx(b.cx, baseY, -b.cy - Ty * 0.15, Tx * 0.9, baseH, Ty * 1.1, DARK),
        bx(b.cx, (colBottom + colTop) / 2, colZ, Tx * 0.45, colTop - colBottom, colD, IRON),
        bx(pos.x, hy, -pos.y, hw, hh, hw, IRON),
        bx(pos.x, hy, ramBack + ramD / 2, hw * 0.8, hh * 0.6, ramD, IRON),
      ];
    }
    const D = m.maxDia * f, Tz = m.travel.z * f, cl = Math.max(s.dia * 0.5, D * 0.12), cd = Math.max(s.dia * 1.4, D * 0.35);
    const hw = Math.max(Tz * 0.2, cl * 2), x0 = -s.len - cl - hw, bedH = D * 0.25, ts = D * 0.18;
    return [
      { shape: "cylinder", x: (-s.len - cl / 2) * kk, y: 0, z: 0, sx: cd * kk, sy: cl * kk, sz: cd * kk, rz: 90, color: STEEL },
      bx(x0 + hw / 2, 0, 0, hw, D * 0.8, D * 0.7, IRON),
      bx(x0 + (Tz + hw + cl) / 2, -D * 0.5 - bedH / 2, 0, Tz + hw + cl, bedH, D * 0.6, DARK),
      bx(pos.z, pos.x + ts * 0.5 + (cfg.units === "inch" ? 0.3 : 8), 0, ts, ts, ts, IRON),
    ];
  }
  // Model placement: rotate so the model's up axis is up, turn about it, then
  // offset (in the model's own units, along the machine's axes) from part zero.
  function modelXf(cfg, m) {
    const md = m.model, kk = cfg.units === "inch" ? 1 : 0.1, gu = uf(md.units, cfg.units) * kk, sc = gu * md.scale;
    const rot = md.up === "z" ? { rx: -90, ry: 0, rz: md.turn } : { rx: 0, ry: md.turn, rz: 0 };
    const pos = m.type === "mill" ? [md.ox, md.oz, -md.oy] : [md.oz, md.ox, -md.oy];
    return { gu, sc, rot, pos: pos.map((v) => v * gu) };
  }
  function modelProp(cfg, m) {
    const x = modelXf(cfg, m);
    return { shape: "mesh", mesh: m.model.id, x: x.pos[0], y: x.pos[1], z: x.pos[2], ...x.rot, sx: x.sc, sy: x.sc, sz: x.sc, color: m.model.color };
  }
  // Offsets that put the middle of the model's box on part zero.
  function centreModel(cfg, m) {
    const md = m.model, x = modelXf(cfg, m), t = (md.turn * PI) / 180, c = md.min.map((v, i) => v + md.size[i] / 2);
    let e;
    if (md.up === "z") { const a = c[0] * Math.cos(t) - c[1] * Math.sin(t), b = c[0] * Math.sin(t) + c[1] * Math.cos(t); e = [a, c[2], -b]; }
    else e = [c[0] * Math.cos(t) + c[2] * Math.sin(t), c[1], -c[0] * Math.sin(t) + c[2] * Math.cos(t)];
    const T = e.map((v) => (-v * x.sc) / x.gu);
    if (m.type === "mill") Object.assign(md, { ox: r2(T[0]), oz: r2(T[1]), oy: r2(-T[2]) });
    else Object.assign(md, { oz: r2(T[0]), ox: r2(T[1]), oy: r2(-T[2]) });
  }

  // ---------- mount ----------
  function mount(eng, host, opt) {
    const P = (eng.project.cnc ||= defaults("mill"));
    P.done ||= {};
    const side = host.querySelector(".eng-side");
    const guide = side.querySelector(".eng-guide");
    const wrap = document.createElement("div");
    P.machines ||= [];
    P.machineId ||= "generic-" + P.machine;
    const cur = () => P.machines.find((m) => m.id === P.machineId) || null;
    let result = null, stepAt = -1, anim = 0, preview = null;
    // cutCur is the cut model at block cutN of cutRes, carved forward as playback moves on.
    let cutRes = null, cutN = -1, cutSeg = 0, cutCur = null, shownCut = null, lastMesh = 0, speed = 1, chMsg = "", chBad = null, offC = null;
    P.saved ||= [];
    P.parts ||= {};
    const k = () => (P.units === "inch" ? 1 : 0.1);
    const toEng = (p, cfg) => (cfg.machine === "mill" ? [p[0] * kOf(cfg), p[2] * kOf(cfg), -p[1] * kOf(cfg)] : [p[0] * kOf(cfg), p[1] * kOf(cfg), 0]);
    const kOf = (cfg) => (cfg.units === "inch" ? 1 : 0.1);

    function entity(name, base) {
      let e = eng.project.entities.find((x) => x.name === name);
      if (!e) { e = eng.add({ name, ...base }); eng.select(null); }
      return e;
    }
    function syncScene(cfg = P, toolPos) {
      const kk = kOf(cfg), s = cfg.stock;
      eng.project.plane2d = cfg.machine === "mill" ? "top" : "front";
      eng.gridNote = cfg.units === "inch" ? "1 square = 1 in" : "1 square = 10 mm";
      eng.viewNote = cfg.machine === "mill" ? `top view  X→  Y↑  ${eng.gridNote}` : `lathe  Z→  X↑ (radius)  G2 draws clockwise in this view  ${eng.gridNote}`;
      const stock = entity("cnc stock", { id: 900001, shape: "box", color: "#b9c0c7" });
      const tool = entity("cnc tool", { id: 900002, shape: "cylinder", color: "#ffc21a" });
      if (cfg.machine === "mill") {
        const b = stockBox(cfg);
        Object.assign(stock, { shape: "box", x: b.cx * kk, y: (-s.h / 2) * kk, z: -b.cy * kk, sx: s.w * kk, sy: s.h * kk, sz: s.d * kk, rx: 0, ry: 0, rz: 0 });
        const Lt = cfg.units === "inch" ? 2 : 50, p = toolPos || homeOf(cfg);
        Object.assign(tool, { shape: "cylinder", x: p.x * kk, y: (p.z + Lt / 2) * kk, z: -p.y * kk, sx: (s.tool || 0.5) * kk, sz: (s.tool || 0.5) * kk, sy: Lt * kk, rx: 0, ry: 0, rz: 0 });
      } else {
        Object.assign(stock, { shape: "cylinder", x: (-s.len / 2) * kk, y: 0, z: 0, sx: s.dia * kk, sz: s.dia * kk, sy: s.len * kk, rx: 0, ry: 0, rz: 90 });
        const sz = cfg.units === "inch" ? 0.2 : 0.5, p = toolPos || homeOf(cfg);
        Object.assign(tool, { shape: "box", x: p.z * kk, y: p.x * kk + sz * 0.7071, z: 0, sx: sz, sy: sz, sz: sz, rx: 0, ry: 0, rz: 45 });
      }
      const m = cur();
      const props = m && cfg === P && m.type === cfg.machine ? [...(m.frame ? frameProps(cfg, m, toolPos || homeOf(cfg)) : []), ...(m.model && eng.geoms[m.model.id] ? [modelProp(cfg, m)] : [])] : [];
      // Once something is cut, the cut model stands in for the plain stock block.
      props.push(...viseProps(cfg));
      const showCut = !!(shownCut && shownCut.cfg === cfg && eng.geoms["cnc-cut"]);
      stock.hide3d = showCut;
      if (showCut) props.push({ shape: "mesh", mesh: "cnc-cut", color: "#b9c0c7" });
      eng.setProps(props);
      eng.need = true;
    }
    const COLORS = { feed: "#2f86cf", rapid: "#db4453", drill: "#44a61c", thread: "#2f86cf", contour: "#2f86cf" };
    function overlaysUpTo(res, cfg, n) {
      const out = [];
      for (const s of res.segs) {
        if (s.si > n) break;
        out.push({ pts: s.pts.map((p) => toEng(p, cfg)), color: COLORS[s.type], dash: s.type === "rapid" || s.type === "contour", width: s.type === "thread" ? 3 : 2 });
        if (s.crash) {
          const c = toEng(s.crash, cfg), d = 0.18;
          const off = cfg.machine === "mill" ? [[-d, 0, -d], [d, 0, d], [-d, 0, d], [d, 0, -d]] : [[-d, -d, 0], [d, d, 0], [-d, d, 0], [d, -d, 0]];
          const at = (o) => c.map((v, i) => v + o[i]);
          out.push({ pts: [at(off[0]), at(off[1])], color: "#db4453", width: 3 }, { pts: [at(off[2]), at(off[3])], color: "#db4453", width: 3 });
        }
      }
      return out;
    }
    function cutAt(res, cfg, n) {
      if (res !== cutRes || n < cutN || !cutCur) { cutRes = res; cutCur = makeCut(cfg); cutSeg = 0; }
      const segs = res.segs;
      while (cutSeg < segs.length && segs[cutSeg].si <= n) { const sg = segs[cutSeg++]; if (CARVES[sg.type]) cutCur.stamp(sg.pts); }
      cutN = n;
      return cutCur;
    }
    // quick: called many times a second, so the 3D cut mesh is rebuilt at most every 120 ms.
    function show(res, cfg, n, quick) {
      eng.setOverlays(overlaysUpTo(res, cfg, n));
      const i = Math.min(n, res.snaps.length - 1), sn = res.snaps[i];
      const c = cutAt(res, cfg, n), now = performance.now();
      if (!quick || now - lastMesh > 120) { lastMesh = now; shownCut = { cut: c, cfg }; eng.geoms["cnc-cut"] = cutMesh(c, kOf(cfg)); }
      syncScene(cfg, sn ? sn.pos : undefined);
      drawCut(c, cfg, res === result && i === res.snaps.length - 1 ? chBad : null);
      readout(res, cfg, sn, c, i);
      const sc = $('[data-p="scrub"]');
      if (res === result) { sc.disabled = false; sc.max = Math.max(0, res.snaps.length - 1); sc.value = Math.max(0, i); }
    }
    function rapidTo(res, i) {
      if (!res._rap) {
        const a = new Float64Array(res.snaps.length + 1);
        for (const sg of res.segs) if (sg.type === "rapid") {
          let l = 0; for (let k = 1; k < sg.pts.length; k++) l += Math.hypot(...sg.pts[k].map((v, j) => v - sg.pts[k - 1][j]));
          a[Math.min(sg.si, res.snaps.length)] += l;
        }
        for (let k = 1; k < a.length; k++) a[k] += a[k - 1];
        res._rap = a;
      }
      return res._rap[Math.max(0, i)];
    }
    // The cut view: a top-view depth map on a mill, the turned profile on a lathe. bad marks
    // the cells a part challenge found wrong.
    function drawCut(c, cfg, bad) {
      const cv = $(".cnc-cutview"), note = $(".cnc-cutnote");
      if (!c) { cv.hidden = true; note.textContent = ""; return; }
      cv.hidden = false;
      const W = Math.max(200, cv.clientWidth || 320), dpr = devicePixelRatio || 1;
      const H = c.mill ? Math.round(Math.min(240, Math.max(90, (W * c.ny) / c.nx))) : 130;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      cv.style.height = H + "px";
      const g = cv.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const u = cfg.units === "inch" ? "in" : "mm", top = [185, 192, 199], low = [36, 66, 104], red = [219, 68, 83];
      if (c.mill) {
        const { nx, ny, h } = c; let deep = 0;
        offC ||= document.createElement("canvas");
        offC.width = nx; offC.height = ny;
        const og = offC.getContext("2d"), img = og.createImageData(nx, ny), d = img.data;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const k = j * nx + i, z = h[k], t = Math.min(1, -z / c.depth);
          if (z < deep) deep = z;
          const col = bad && bad[k] ? red : top.map((v, q) => v + (low[q] - v) * t), o = ((ny - 1 - j) * nx + i) * 4;
          d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
        }
        og.putImageData(img, 0, 0);
        const sc = Math.min(W / nx, H / ny), w = nx * sc, hh = ny * sc;
        g.imageSmoothingEnabled = false;
        g.drawImage(offC, (W - w) / 2, (H - hh) / 2, w, hh);
        note.textContent = deep < 0 ? `Top view of the cut, front edge at the bottom. Darker is deeper. Deepest: ${fmt(-deep, 3)} ${u}.` : "Top view of the stock. Nothing is cut yet.";
      } else {
        const { N, r, b } = c, sx = W / N, mid = H / 2, sy = (H / 2 - 6) / b.r;
        let min = b.r;
        g.fillStyle = "rgba(185,192,199,0.3)"; g.fillRect(0, mid - b.r * sy, W, 2 * b.r * sy);
        for (let i = 0; i < N; i++) {
          const y = r[i] * sy, off = bad && bad[i];
          if (r[i] < min) min = r[i];
          g.fillStyle = off ? "rgb(219,68,83)" : "rgb(120,128,138)";
          g.fillRect(i * sx, mid - y, sx + 0.6, 2 * y);
          if (off) g.fillRect(i * sx, mid - b.r * sy - 4, sx + 0.6, 4);
        }
        g.strokeStyle = "rgba(0,0,0,0.35)"; g.setLineDash([6, 4]);
        g.beginPath(); g.moveTo(0, mid + 0.5); g.lineTo(W, mid + 0.5); g.stroke(); g.setLineDash([]);
        note.textContent = min < b.r - 1e-6 ? `Side view of the part, face (Z0) on the right. Smallest diameter: ${fmt(2 * min, 3)} ${u}.` : "Side view of the bar. Nothing is cut yet.";
      }
    }

    wrap.innerHTML = `
      <section class="gd-card cnc-card"><div class="gd-card__body">
        <h2 class="gd-card__title t-heading">CNC simulator</h2>
        <div class="cnc-row">
          <label class="eng-field">Machine<select data-c="mach"></select></label>
          <label class="eng-field">Control<select data-c="dialect"></select></label>
          <label class="eng-field">Stock units<select data-c="units"><option value="inch">inch</option><option value="mm">mm</option></select></label>
        </div>
        <p class="t-small cnc-dnote" hidden></p>
        <div class="cnc-row cnc-stock"></div>
        <label class="eng-field">Program<textarea class="eng-script mono cnc-prog" rows="12" spellcheck="false" data-c="program"></textarea></label>
        <p class="cnc-explain t-small" aria-live="polite"></p>
        <label class="cnc-check t-small"><input type="checkbox" data-c="blockDelete"> Block delete on (skip lines that start with /)</label>
        <div class="cnc-row">
          <button type="button" class="gd-btn gd-btn--sm" data-a="run"><span class="gd-btn__label">Run</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="step"><span class="gd-btn__label">Step</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="reset"><span class="gd-btn__label">Reset</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="sample"><span class="gd-btn__label">Load sample</span></button>
        </div>
        <div class="cnc-row">
          <label class="eng-field cnc-scrub">Block<input type="range" min="0" max="0" value="0" step="1" data-p="scrub" disabled></label>
          <label class="eng-field">Speed<select data-p="speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
          <label class="eng-field"><span class="cnc-rlab">Rapid rate</span><input type="number" step="any" min="0" placeholder="not timed" data-p="rapid"></label>
        </div>
        <p class="cnc-read mono t-small" aria-live="polite"></p>
        <canvas class="cnc-cutview" hidden></canvas>
        <p class="t-small cnc-cutnote"></p>
        <ul class="cnc-issues"></ul>
        <details class="cnc-lib">
          <summary class="t-small">Saved programs<span class="cnc-libcount"></span></summary>
          <div class="cnc-row">
            <label class="eng-field">Name<input type="text" maxlength="60" placeholder="From the program comment" data-lib="name"></label>
            <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="lsave"><span class="gd-btn__label">Save</span></button>
          </div>
          <div class="cnc-row">
            <label class="eng-field">Saved<select data-lib="pick"></select></label>
            <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="lload"><span class="gd-btn__label">Load</span></button>
            <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="ldel"><span class="gd-btn__label">Remove</span></button>
          </div>
          <div class="cnc-row">
            <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="export"><span class="gd-btn__label">Export .nc</span></button>
            <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="import"><span class="gd-btn__label">Open a file</span></button>
            <input type="file" accept=".nc,.ngc,.tap,.gcode,.cnc,.txt" hidden data-lib="file">
          </div>
        </details>
      </div></section>
      <section class="gd-card cnc-card"><div class="gd-card__body cnc-mach"></div></section>
      <section class="gd-card cnc-card"><div class="gd-card__body cnc-lessons"></div></section>
      <section class="gd-card cnc-card"><div class="gd-card__body cnc-ch"></div></section>
      <section class="gd-card cnc-card"><div class="gd-card__body">
        <h2 class="gd-card__title t-heading">Speeds and feeds</h2>
        <div class="cnc-row">
          <label class="eng-field">Material<select data-f="mat">${SFM.map((m, i) => `<option value="${i}">${esc(m[0])}</option>`).join("")}</select></label>
          <label class="eng-field">Tool<select data-f="tool"><option value="1">Carbide</option><option value="2">HSS</option></select></label>
        </div>
        <div class="cnc-row">
          <label class="eng-field">Diameter (in)<input type="number" step="any" min="0" value="0.5" data-f="d"></label>
          <label class="eng-field">Teeth<input type="number" step="1" min="1" value="3" data-f="z"></label>
          <label class="eng-field">Chip load (in)<input type="number" step="any" min="0" value="0.002" data-f="cl"></label>
          <label class="eng-field">Stepover %<input type="number" step="any" min="1" max="100" value="50" data-f="ae"></label>
        </div>
        <p class="cnc-calc mono t-small"></p>
        <p class="t-small">Starting speeds from UPenn's table. Where it says 600+, the calculator uses 600. Tune from there.</p>
      </div></section>`;
    // Each card becomes a tab in the side panel, so nothing needs a long scroll.
    const panes = [...wrap.children].map((card) => { const d = document.createElement("div"); d.appendChild(card); return d; });
    if (eng.addTab) {
      eng.holdTab = true;
      [["cnc", "Simulator"], ["cncmach", "Machine"], ["cnclessons", "Lessons"], ["cncparts", "Parts"], ["cncfeeds", "Feeds"]].forEach(([id, label], i) => eng.addTab(id, label, panes[i], i === 0));
    } else { wrap.className = "cnc-kit"; panes.forEach((d) => wrap.appendChild(d)); guide.after(wrap); }
    const $ = (s) => { for (const d of panes) { const e = d.querySelector(s); if (e) return e; } return null; };
    const on = (ev, fn) => panes.forEach((d) => d.addEventListener(ev, fn));
    const prog = $(".cnc-prog");

    function renderControls() {
      $('[data-c="mach"]').innerHTML = `<option value="generic-mill">Generic mill (no limits)</option><option value="generic-lathe">Generic lathe (no limits)</option>` +
        P.machines.map((m) => `<option value="${m.id}">${esc(m.name)} (${m.type})</option>`).join("");
      $('[data-c="mach"]').value = cur() ? P.machineId : "generic-" + P.machine;
      $('[data-c="units"]').value = P.units;
      $('[data-c="blockDelete"]').checked = !!P.blockDelete;
      const ds = DIALECTS[P.machine];
      if (!ds.some((d) => d.id === P.dialect)) P.dialect = ds[0].id;
      $('[data-c="dialect"]').innerHTML = ds.map((d) => `<option value="${d.id}" ${d.id === P.dialect ? "selected" : ""}>${esc(d.name)}</option>`).join("");
      const note = ds.find((d) => d.id === P.dialect)?.note;
      $(".cnc-dnote").hidden = !note; $(".cnc-dnote").textContent = note || "";
      const u = P.units === "inch" ? "in" : "mm", s = P.stock;
      const f = (key, label, v) => `<label class="eng-field">${label} (${u})<input type="number" step="any" min="0.01" value="${v}" data-s="${key}"></label>`;
      $(".cnc-stock").innerHTML = P.machine === "mill"
        ? f("w", "Width X", s.w) + f("d", "Depth Y", s.d) + f("h", "Height Z", s.h) + `<label class="eng-field">Zero<select data-s="zero"><option value="corner" ${s.zero === "corner" ? "selected" : ""}>Front left corner</option><option value="center" ${s.zero === "center" ? "selected" : ""}>Centre</option></select></label>` + f("tool", "Cutter dia", s.tool)
        : f("dia", "Stock dia", s.dia) + f("len", "Length", s.len);
      if (prog.value !== P.program) prog.value = P.program;
      $(".cnc-rlab").textContent = `Rapid rate (${u}/min)`;
      $('[data-p="rapid"]').value = P.rapid || "";
      renderLib();
    }
    function save() { eng.dirty(true, "cnc"); }

    function readout(res, cfg, sn, c, i) {
      const el = $(".cnc-read");
      if (!res || !sn) { el.textContent = preview ? "Showing a lesson program. Press Run to go back to yours." : "Press Run to simulate the program."; return; }
      const mill = cfg.machine === "mill", p = sn.pos;
      const pos = mill ? `X${fmt(p.x)} Y${fmt(p.y)} Z${fmt(p.z)}` : `X${fmt(p.x * 2)} (dia) Z${fmt(p.z)}`;
      const rt = cfg === P && P.rapid > 0 ? rapidTo(res, i ?? 0) / P.rapid : null;
      const t = sn.t + (rt || 0), mm = Math.floor(t), ss = ((t - mm) * 60).toFixed(1).padStart(4, "0");
      const vol = c ? c.removed() : 0;
      const cut = vol > 1e-9 ? `   removed ${cfg.units === "inch" ? vol.toFixed(3) + " in³" : (vol / 1000).toFixed(2) + " cm³"}` : "";
      el.textContent = `${preview ? "Lesson program. " : ""}Line ${sn.line}   ${pos}   F${sn.F} S${isFinite(sn.S) ? Math.round(sn.S) : "max"}${sn.css ? " (CSS)" : ""}   ${mm}:${ss} ${rt != null ? "with rapids" : "feed time, rapids not timed"}${cut}`;
    }
    function renderIssues(res) {
      const L = { error: "Error", crash: "Crash", warn: "Warning", info: "Note" };
      $(".cnc-issues").innerHTML = (res?.issues || []).map((i, n) =>
        `<li><button type="button" class="cnc-issue cnc-issue--${i.level}" data-line="${i.line}" data-n="${n}"><span class="gd-chip">${L[i.level]}</span> <span class="mono">line ${i.line}</span> ${esc(i.msg)}</button></li>`).join("")
        || (res ? `<li class="t-small">No problems found.</li>` : "");
    }
    function selectLine(n) {
      const lines = prog.value.split("\n"); let a = 0;
      for (let i = 0; i < n - 1 && i < lines.length; i++) a += lines[i].length + 1;
      prog.focus(); prog.setSelectionRange(a, a + (lines[n - 1] || "").length);
      explainLine(n);
    }
    function explainLine(n) {
      const h = explain(prog.value.split("\n")[n - 1] ?? "", preview || P);
      $(".cnc-explain").innerHTML = h ? `<span class="mono">Line ${n}</span> ${h}` : "";
    }
    const caretLine = () => prog.value.slice(0, prog.selectionStart).split("\n").length;
    ["keyup", "click", "focus"].forEach((ev) => prog.addEventListener(ev, () => explainLine(caretLine())));
    function simulate() {
      if (eng.playing) eng.stop();
      preview = null; chBad = null;
      result = run(P.program, P);
      const m = cur();
      if (m && m.type === P.machine) result.issues.push(...machineIssues(result, P, m, P.program));
      renderIssues(result);
      return result;
    }
    function animateRun() {
      cancelAnimationFrame(anim);
      const res = simulate(), n = res.snaps.length;
      if (!n) { show(res, P, 0); eng.dirty(true, "cnc"); return; }
      if (res.stopped) sfx("wrong"); else sfx("tap");
      if (reduced()) { stepAt = n - 1; finished(res); show(res, P, stepAt); save(); return; }
      const dur = Math.min(8000, Math.max(3000, n * 150)) / speed, t0 = performance.now();
      let last = -2;
      const tick = (now) => {
        if (!host.isConnected) return;
        const f = Math.min(1, (now - t0) / dur);
        stepAt = Math.min(n - 1, Math.floor(f * n));
        if (f >= 1) finished(res);
        if (stepAt !== last || f >= 1) { last = stepAt; show(res, P, stepAt, f < 1); }
        if (f < 1) anim = requestAnimationFrame(tick); else save();
      };
      anim = requestAnimationFrame(tick);
    }
    function step() {
      cancelAnimationFrame(anim);
      if (!result || preview) { simulate(); stepAt = -1; }
      if (stepAt >= result.snaps.length - 1) { sfx("unselect"); return; }
      stepAt++;
      if (stepAt === result.snaps.length - 1) finished(result);
      show(result, P, stepAt);
      selectLine(result.snaps[stepAt].line);
      sfx("tap");
    }
    function reset() {
      cancelAnimationFrame(anim); stepAt = -1; preview = null; result = null;
      shownCut = null; cutRes = null; cutCur = null; chBad = null; drawCut(null);
      const sc = $('[data-p="scrub"]'); sc.disabled = true; sc.max = 0; sc.value = 0;
      eng.setOverlays([]); syncScene(); readout(); renderIssues(null);
    }

    on("click", (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      const a = b.dataset.a;
      if (a === "run") { animateRun(); eng.guideFlag?.("cncRun"); }
      else if (a === "step") { step(); eng.guideFlag?.("cncStep"); }
      else if (a === "reset") { reset(); sfx("unselect"); }
      else if (a === "sample") { eng.guideFlag?.("cncSample"); P.program = sample(P.machine, P.dialect); if (P.machine === "mill" && P.units === "inch") Object.assign(P.stock, { w: 4, d: 3, h: 1, zero: "corner" }); if (P.machine === "lathe" && P.units === "inch") Object.assign(P.stock, { dia: 2, len: 3 }); renderControls(); reset(); save(); sfx("select"); if (P.units !== "inch") showNote("The samples are written in inches (G20), so they draw at the right size on mm stock too, converted."); }
      else if (a === "lsave") libSave();
      else if (a === "lload") libLoad();
      else if (a === "ldel") libDel();
      else if (a === "export") libExport();
      else if (a === "import") $('[data-lib="file"]').click();
      else if (a === "chal") startChallenge(b.dataset.ch);
      else if (a === "chstop") { P.challenge = null; chMsg = ""; chBad = null; renderChallenges(); save(); sfx("unselect"); }
      else if (b.dataset.line) { selectLine(+b.dataset.line); }
      else if (b.dataset.unit) openLesson(b.dataset.unit);
    });
    function showNote(t) { const r = $(".cnc-read"); r.textContent = t; }
    on("change", (ev) => {
      const t = ev.target;
      if (t.dataset.p === "speed") speed = +t.value || 1;
      else if (t.dataset.p === "rapid") { const v = parseFloat(t.value); P.rapid = v > 0 && isFinite(v) ? v : 0; save(); if (result && stepAt >= 0) show(result, P, stepAt); }
      else if (t.dataset.p === "scrub") { if (result) show(result, P, stepAt); }
      else if (t.dataset.lib === "file") libImport(t);
      else if (t.dataset.c === "mach") { useMachine(t.value); renderBar(); sfx("select"); }
      else if (t.dataset.c === "dialect") { P.dialect = t.value; if (cur()) cur().dialect = t.value; renderControls(); result = null; save(); sfx("select"); }
      else if (t.dataset.m) machField(t);
      else if (t.dataset.c === "units") {
        const f = t.value === "mm" ? 25.4 : 1 / 25.4; P.units = t.value;
        for (const key of Object.keys(P.stock)) if (typeof P.stock[key] === "number") P.stock[key] = +(P.stock[key] * f).toFixed(3);
        if (P.rapid) P.rapid = +(P.rapid * f).toFixed(1);
        renderControls(); reset(); save();
      } else if (t.dataset.c === "blockDelete") { P.blockDelete = t.checked; save(); }
      else if (t.dataset.s) { const v = t.dataset.s === "zero" ? t.value : parseFloat(t.value); if (t.dataset.s === "zero" || (v > 0 && isFinite(v))) { P.stock[t.dataset.s] = v; shownCut = null; result = null; drawCut(null); syncScene(); save(); } }
      else if (t.dataset.f) calc();
    });
    on("input", (ev) => {
      if (ev.target === prog) { P.program = prog.value; result = null; eng.guideFlag?.("cncEdit"); clearTimeout(prog._t); prog._t = setTimeout(save, 600); }
      else if (ev.target.dataset.f) calc();
      else if (ev.target.dataset.p === "scrub" && result) {
        cancelAnimationFrame(anim);
        stepAt = +ev.target.value;
        show(result, P, stepAt, true);
        const sn = result.snaps[stepAt]; if (sn) explainLine(sn.line);
      }
    });

    // ---------- saved programs ----------
    function renderLib() {
      const sel = $('[data-lib="pick"]'), has = P.saved.length > 0;
      sel.innerHTML = has ? P.saved.map((x, i) => `<option value="${i}">${esc(x.name)} (${x.machine})</option>`).join("") : `<option value="">Nothing saved yet</option>`;
      sel.disabled = !has; $('[data-a="lload"]').disabled = !has; $('[data-a="ldel"]').disabled = !has;
      $(".cnc-libcount").textContent = has ? ` (${P.saved.length})` : "";
    }
    const progName = (src) => { const m = src.match(/^\s*O\d+\s*\(([^)]+)\)/m) || src.match(/\(([^)]+)\)/); return m ? m[1].trim().slice(0, 60) : ""; };
    function stash(name) {
      const item = { name, machine: P.machine, dialect: P.dialect, program: P.program }, at = P.saved.findIndex((x) => x.name === name);
      if (at >= 0) P.saved[at] = item; else P.saved.unshift(item);
      if (P.saved.length > 50) P.saved.length = 50;
      renderLib(); save();
    }
    function libSave() {
      if (!P.program.trim()) return showNote("There's no program to save yet.");
      const inp = $('[data-lib="name"]'), name = inp.value.trim() || progName(P.program) || `Program ${P.saved.length + 1}`;
      stash(name); inp.value = ""; showNote(`Saved as "${name}".`); sfx("select");
    }
    function libLoad() {
      const x = P.saved[+$('[data-lib="pick"]').value]; if (!x) return;
      if (x.machine !== P.machine) useMachine("generic-" + x.machine);
      if (DIALECTS[P.machine].some((d) => d.id === x.dialect)) P.dialect = x.dialect;
      P.program = x.program; renderControls(); reset(); save(); showNote(`Loaded "${x.name}". Press Run.`); sfx("select");
    }
    function libDel() {
      const i = +$('[data-lib="pick"]').value, x = P.saved[i]; if (!x) return;
      P.saved.splice(i, 1); renderLib(); save(); showNote(`Removed "${x.name}" from the list.`); sfx("unselect");
    }
    function libExport() {
      if (!P.program.trim()) return showNote("There's no program to export yet.");
      const a = document.createElement("a"), url = URL.createObjectURL(new Blob([P.program], { type: "text/plain" }));
      a.href = url; a.download = (slug(progName(P.program)) || "program") + ".nc"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    function libImport(inp) {
      const f = inp.files && inp.files[0]; inp.value = ""; if (!f) return;
      if (f.size > 2e6) return showNote("That file is over 2 MB, which is more than the simulator takes.");
      f.text().then((t) => { P.program = t.replace(/\r\n?/g, "\n"); stash(f.name.replace(/\.[^.]+$/, "")); renderControls(); reset(); save(); showNote(`Opened ${f.name}. Press Run.`); sfx("select"); });
    }

    // ---------- part challenges ----------
    function renderChallenges() {
      const on = CHALLENGES.find((c) => c.id === P.challenge), u = P.units === "inch" ? "" : " Sizes are in inches. On mm stock they're converted.";
      $(".cnc-ch").innerHTML = `<h2 class="gd-card__title t-heading">Make this part</h2>
        <p class="t-small">Start one and the stock is set up for you. Write the moves, press Run, and the simulator checks what's left against the drawing.${u}</p>
        <p class="t-small">${CHALLENGES.filter((c) => P.parts[c.id]).length} of ${CHALLENGES.length} made.</p>
        <ul class="cnc-chlist">${CHALLENGES.map((c) => `<li class="cnc-chal${on === c ? " is-on" : ""}">
          <div class="cnc-row"><strong>${esc(c.title)}</strong> <span class="gd-chip">${c.type}</span>${P.parts[c.id] ? ` <span class="gd-chip">Made</span>` : ""}</div>
          <p class="t-small">${esc(c.brief)}</p>
          ${on === c ? `<p class="t-small mono cnc-chres" aria-live="polite">${esc(chMsg || "Set up. Write the program in the Simulator tab, then press Run.")}</p>` : ""}
          <div class="cnc-row"><button type="button" class="gd-btn gd-btn--sm${on === c ? " gd-btn--secondary" : ""}" data-a="chal" data-ch="${c.id}"><span class="gd-btn__label">${on === c ? "Start over" : "Start"}</span></button>
          ${on === c ? `<button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-a="chstop"><span class="gd-btn__label">Stop</span></button>` : ""}</div></li>`).join("")}</ul>`;
    }
    function startChallenge(id) {
      const ch = CHALLENGES.find((c) => c.id === id); if (!ch) return;
      // Keep whatever was in the editor, so starting a part never loses work.
      if (P.program.trim() && !P.saved.some((x) => x.program === P.program)) stash(`Before "${ch.title}"`);
      if (P.machine !== ch.type) useMachine("generic-" + ch.type);
      const f = P.units === "inch" ? 1 : 25.4, st = ch.stock;
      P.stock = ch.type === "mill" ? { w: st.w * f, d: st.d * f, h: st.h * f, tool: +(st.tool * f).toFixed(2), zero: "corner" } : { dia: st.dia * f, len: st.len * f };
      P.challenge = id; chMsg = ""; chBad = null;
      P.program = starter(ch, P.dialect);
      renderControls(); reset(); save(); renderChallenges();
      eng.showTab?.("cnc");
      showNote(`"${ch.title}" is set up. Write the moves where the program says, then press Run.`);
      sfx("select");
    }
    function finished(res) {
      const ch = CHALLENGES.find((c) => c.id === P.challenge);
      if (!ch || preview || res !== result) return;
      if (ch.type !== P.machine) { chMsg = `This part needs a ${ch.type}. Press Start over to set it up again.`; return renderChallenges(); }
      const r = checkChallenge(ch, res.cut, P), tol = P.units === "inch" ? "0.01 in" : "0.25 mm";
      chBad = r.pass ? null : r.bad;
      if (r.pass) {
        chMsg = `Made it. Every checked spot is within ${tol} of the drawing.`;
        if (!P.parts[ch.id]) { P.parts[ch.id] = Date.now(); sfx("complete"); save(); }
      } else chMsg = `${r.pct}% of the area that should be cut is right, within ${tol}.${r.gouge ? ` ${r.gouge} spot${r.gouge === 1 ? " is" : "s are"} cut too deep or where the drawing has no cut.` : ""}${res.stopped ? " The program stopped early." : ""} Red on the cut view shows where.`;
      renderChallenges();
    }

    function calc() {
      const g = (n) => parseFloat($(`[data-f="${n}"]`).value);
      const m = SFM[+$('[data-f="mat"]').value], tool = +$('[data-f="tool"]').value;
      const sfm = m[tool], d = g("d"), z = g("z"), cl = g("cl"), ae = Math.min(100, Math.max(1, g("ae") || 50));
      if (!(d > 0) || !(z > 0) || !(cl > 0)) { $(".cnc-calc").textContent = "Enter a diameter, teeth and chip load above zero."; return; }
      const rpm = (12 * sfm) / (PI * d), f = rctf(ae);
      $(".cnc-calc").innerHTML = `${esc(m[0])}, ${tool === 1 ? "carbide" : "HSS"}: ${sfm}${m[3] && tool === 1 ? "+" : ""} SFM<br>RPM = 12 × ${sfm} / (π × ${d}) = ${Math.round(rpm)}<br>Feed = ${Math.round(rpm)} × ${z} × ${cl} = ${(rpm * z * cl).toFixed(1)} ipm` +
        (ae < 50 ? `<br>At ${ae}% stepover RCTF = ${f.toFixed(3)}: chip load ${(cl * f).toFixed(4)} keeps the same real chip, feed ${(rpm * z * cl * f).toFixed(1)} ipm` : "");
    }

    // ---------- machine card ----------
    function useMachine(id) {
      const m = P.machines.find((x) => x.id === id) || null;
      const type = m ? m.type : id === "generic-lathe" ? "lathe" : "mill";
      if (type !== P.machine) {
        const d = defaults(type);
        Object.assign(P, { machine: type, dialect: d.dialect, stock: d.stock, program: "" });
        if (P.units === "mm") P.stock = type === "mill" ? { w: 100, d: 75, h: 25, zero: "corner", tool: 12 } : { dia: 50, len: 75 };
      }
      P.machineId = m ? m.id : "generic-" + type;
      if (m) P.dialect = m.dialect;
      renderControls(); renderMachine(); reset(); save();
    }
    function addMachine(m) { P.machines.push(m); useMachine(m.id); }
    function renderMachine() {
      const m = cur(), el = $(".cnc-mach");
      const head = `<h2 class="gd-card__title t-heading">Machine</h2>
        <div class="cnc-row">
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-mk="new-mill"><span class="gd-btn__label">New mill</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-mk="new-lathe"><span class="gd-btn__label">New lathe</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-mk="import"><span class="gd-btn__label">Import</span></button>
          ${m ? `<button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-mk="export"><span class="gd-btn__label">Export</span></button>` : ""}
        </div>
        <input type="file" accept=".json,.stl,.obj" data-mk="file" hidden>
        <p class="t-small cnc-mmsg" aria-live="polite"></p>`;
      if (!m) {
        el.innerHTML = head + `<p class="t-small">The generic ${P.machine} has no limits. Make your own machine, or import one, and the simulator checks each program against its travel, spindle speed, ${P.machine === "mill" ? "feed and tool pockets" : "diameter and turret stations"}. Import takes a machine file exported from Codelingo, or an STL or OBJ model of your machine.</p>`;
        return;
      }
      const u = uName(m.units), md = m.model;
      const fld = (key, label, v, step = "any") => `<label class="eng-field">${label}<input type="number" step="${step}" min="0" value="${v}" data-m="${key}"></label>`;
      const axes = m.type === "mill" ? [["x", "X"], ["y", "Y"], ["z", "Z"]] : [["z", "Z"]];
      const offs = m.type === "mill" ? [["ox", "X"], ["oy", "Y"], ["oz", "Z"]] : [["oz", "Z"], ["ox", "X (radius)"], ["oy", "Depth"]];
      el.innerHTML = head + `
        <label class="eng-field">Name<input type="text" maxlength="60" value="${esc(m.name)}" data-m="name"></label>
        <div class="cnc-row">
          <label class="eng-field">Units<select data-m="units"><option value="inch" ${m.units === "inch" ? "selected" : ""}>inch</option><option value="mm" ${m.units === "mm" ? "selected" : ""}>mm</option></select></label>
          ${axes.map(([k, n]) => fld("t" + k, `${n} travel (${u})`, r2(m.travel[k]))).join("")}
          ${m.type === "lathe" ? fld("maxDia", `Max diameter (${u})`, r2(m.maxDia)) : ""}
        </div>
        <div class="cnc-row">
          ${fld("maxRpm", "Max RPM", m.maxRpm, "1")}
          ${m.type === "mill" ? fld("maxFeed", `Max feed (${u}/min)`, r2(m.maxFeed)) : ""}
          ${fld("tools", m.type === "mill" ? "Tool pockets" : "Turret stations", m.tools, "1")}
        </div>
        <p class="t-small">These start as round numbers, not a real machine's. Set them from your machine's spec sheet. Travel is checked as how far the tool goes on each axis, because Codelingo doesn't know where part zero sits on the table.</p>
        <label class="cnc-check t-small"><input type="checkbox" data-m="frame" ${m.frame ? "checked" : ""}> Show a frame in the 3D view</label>
        <h3 class="gd-card__title">Model</h3>
        ${md ? `<p class="t-small">${esc(md.name)}: ${md.tris.toLocaleString()} triangles, ${md.size.map((v) => r2(v)).join(" × ")} ${uName(md.units)}. ${eng.geoms[md.id] ? "Shown in the 3D view." : "Loading..."}</p>
          <div class="cnc-row">
            <label class="eng-field">File units<select data-m="munits"><option value="mm" ${md.units === "mm" ? "selected" : ""}>mm</option><option value="inch" ${md.units === "inch" ? "selected" : ""}>inch</option></select></label>
            <label class="eng-field">Up axis<select data-m="up"><option value="z" ${md.up === "z" ? "selected" : ""}>Z up</option><option value="y" ${md.up === "y" ? "selected" : ""}>Y up</option></select></label>
            <label class="eng-field">Turn<select data-m="turn">${[0, 90, 180, 270].map((d) => `<option value="${d}" ${md.turn === d ? "selected" : ""}>${d}°</option>`).join("")}</select></label>
            ${fld("scale", "Scale", md.scale)}
          </div>
          <div class="cnc-row">${offs.map(([k, n]) => `<label class="eng-field">${n} offset (${uName(md.units)})<input type="number" step="any" value="${md[k]}" data-m="${k}"></label>`).join("")}</div>
          <div class="cnc-row">
            <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-mk="centre"><span class="gd-btn__label">Centre on part zero</span></button>
            <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-mk="unmodel"><span class="gd-btn__label">Remove model</span></button>
          </div>
          <p class="t-small">STL files don't store units. If the model looks far too big or small, change File units.</p>`
        : `<p class="t-small">Add a 3D model of your machine (STL or OBJ, up to ${MAX_TRIS.toLocaleString()} triangles) with Import. It's drawn in the 3D view around the part.</p>`}
        <div class="cnc-row"><button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-mk="delete"><span class="gd-btn__label">Delete this machine</span></button></div>`;
    }
    function mmsg(t) { const e = $(".cnc-mmsg"); if (e) e.textContent = t; }
    function machChanged() { syncScene(); if (result && !preview) simulate(); save(); }
    function machField(t) {
      const m = cur(); if (!m) return;
      const k = t.dataset.m, v = parseFloat(t.value), md = m.model;
      if (k === "name") { m.name = t.value.trim().slice(0, 60) || m.name; renderControls(); }
      else if (k === "units") {
        const f = uf(m.units, t.value); m.units = t.value;
        for (const a of Object.keys(m.travel)) m.travel[a] = r2(m.travel[a] * f);
        if (m.maxDia) m.maxDia = r2(m.maxDia * f);
        if (m.maxFeed) m.maxFeed = r2(m.maxFeed * f);
        renderMachine();
      }
      else if (k === "frame") m.frame = t.checked;
      else if (k[0] === "t" && k.length === 2) { if (v > 0) m.travel[k[1]] = v; }
      else if (k === "maxDia" || k === "maxFeed" || k === "maxRpm") { if (v > 0) m[k] = v; }
      else if (k === "tools") { if (v >= 1) m.tools = Math.round(v); }
      else if (md && k === "munits") { md.units = t.value; renderMachine(); }
      else if (md && k === "up") md.up = t.value;
      else if (md && k === "turn") md.turn = +t.value;
      else if (md && k === "scale") { if (v > 0) md.scale = v; }
      else if (md && /^o[xyz]$/.test(k)) { if (isFinite(v)) md[k] = v; }
      machChanged();
    }
    async function loadGeom(id) {
      if (eng.geoms[id]) return true;
      const r = await fetch(`/api/models/${id}`).catch(() => null);
      if (!r || !r.ok) return false;
      eng.geoms[id] = new Float32Array(await r.arrayBuffer());
      return true;
    }
    async function importFile(file) {
      const name = file.name.replace(/\.[^.]+$/, ""), ext = (file.name.match(/\.([^.]+)$/) || [])[1]?.toLowerCase();
      mmsg(`Reading ${file.name}...`);
      try {
        if (ext === "json") {
          const o = JSON.parse(await file.text());
          if (o?.format !== "codelingo-cnc-machine") throw new Error("This isn't a Codelingo machine file.");
          const m = cleanMachine(o.machine); if (!m) throw new Error("The machine in this file is missing its type.");
          if (o.geometry && m.model) {
            const u8 = fromB64(o.geometry);
            if (u8.length % 36) throw new Error("The model in this file is damaged.");
            const f32 = new Float32Array(u8.buffer);
            m.model.id = await upload(f32); eng.geoms[m.model.id] = f32;
          } else if (m.model && !(await loadGeom(m.model.id))) m.model = null;
          addMachine(m); mmsg(`Imported ${m.name}.`);
        } else if (ext === "stl" || ext === "obj") {
          const f32 = ext === "stl" ? parseSTL(await file.arrayBuffer()) : parseOBJ(await file.text());
          const bb = bbox(f32), id = await upload(f32);
          eng.geoms[id] = f32;
          if (!cur()) { const n = newMachine(P.machine, P.units); n.dialect = P.dialect; n.name = name.slice(0, 60) || n.name; P.machines.push(n); P.machineId = n.id; }
          const m = cur();
          m.model = cleanModel({ id, name, units: "mm", up: "z", turn: 0, scale: 1, tris: f32.length / 9, min: bb.min, size: bb.size });
          centreModel(P, m);
          renderControls(); renderMachine(); machChanged(); mmsg(`Loaded ${file.name}.`);
        } else throw new Error("Import takes a .json machine file, or an .stl or .obj model.");
        sfx("correct");
      } catch (e) { mmsg(e.message || "That file couldn't be read."); sfx("wrong"); }
    }
    function exportMachine() {
      const m = cur(); if (!m) return;
      const g = m.model && eng.geoms[m.model.id];
      const data = { format: "codelingo-cnc-machine", version: 1, machine: m, geometry: g ? toB64(new Uint8Array(g.buffer, g.byteOffset, g.byteLength)) : null };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
      a.download = (m.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "machine") + ".cncmachine.json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      mmsg(`Saved ${a.download}.`);
    }
    on("click", (ev) => {
      const b = ev.target.closest("[data-mk]"); if (!b || b.tagName === "INPUT") return;
      const k = b.dataset.mk, m = cur();
      if (k === "new-mill" || k === "new-lathe") { const t = k.slice(4), n = newMachine(t, P.units); if (t === P.machine) n.dialect = P.dialect; addMachine(n); sfx("select"); }
      else if (k === "import") $('[data-mk="file"]').click();
      else if (k === "export") exportMachine();
      else if (k === "centre" && m?.model) { centreModel(P, m); renderMachine(); machChanged(); sfx("tap"); }
      else if (k === "unmodel" && m) { m.model = null; renderMachine(); machChanged(); sfx("unselect"); }
      else if (k === "delete" && m && confirm(`Delete ${m.name}? This can't be undone.`)) { P.machines = P.machines.filter((x) => x !== m); useMachine("generic-" + m.type); sfx("unselect"); }
    });
    on("change", (ev) => { if (ev.target.dataset.mk === "file" && ev.target.files[0]) { importFile(ev.target.files[0]); ev.target.value = ""; } });

    // ---------- lessons card ----------
    function renderLessons() {
      const units = unitsFor(opt.role), done = units.filter((u) => P.done[u.id] != null).length;
      $(".cnc-lessons").innerHTML = `
        <h2 class="gd-card__title t-heading">Lessons for ${esc(opt.role)}</h2>
        <div class="gd-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${units.length}" aria-valuenow="${done}" aria-label="Units done"><div class="gd-progress__fill" style="width:${(done / units.length) * 100}%"></div></div>
        <p class="t-small">${done} of ${units.length} units done. Your role's unit first, then the core every CNC role shares, then your branches.</p>
        <ul class="cnc-units">${units.map((u) => `<li><button type="button" class="cnc-unit" data-unit="${u.id}">
          <span class="cnc-unit__t">${esc(u.title)}</span>
          <span class="t-small">${P.done[u.id] != null ? `Best ${Math.round(P.done[u.id] * 100)}%` : "Not started"}${u.gap ? ` <span class="gd-chip cnc-gap">Research gap</span>` : ""}</span></button></li>`).join("")}</ul>`;
    }
    host.querySelector('[data-eng="role"]')?.addEventListener("change", () => setTimeout(renderLessons, 0));

    // ---------- lesson drawer ----------
    let drawer = null;
    function openLesson(id) {
      const unit = unitsFor(opt.role).find((u) => u.id === id);
      if (!unit) return;
      drawer?.remove();
      cancelAnimationFrame(anim);
      const d = (drawer = document.createElement("div"));
      d.className = "cnc-modal gd-card"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", unit.title); d.tabIndex = -1;
      document.body.appendChild(d);
      const S = { phase: "facts", queue: unit.qs.map((_, i) => i), miss: new Set(), seen: new Set(), wrongs: 0, total: unit.qs.length };
      const close = () => { d.remove(); drawer = null; document.removeEventListener("keydown", onKey); renderLessons(); };
      const onKey = (e) => { if (e.key === "Escape") close(); };
      document.addEventListener("keydown", onKey);
      sfx("whoosh");

      const head = () => `<div class="cnc-modal__head"><p class="t-heading">${esc(unit.title)}</p><button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-l="close"><span class="gd-btn__label">Close</span></button></div>
        <div class="gd-progress"><div class="gd-progress__fill" style="width:${S.phase === "facts" ? 0 : ((S.total - S.queue.length) / S.total) * 100}%"></div></div>`;
      function render() {
        if (S.phase === "facts") {
          d.innerHTML = head() + `${unit.gap ? `<p class="cnc-gapnote t-small"><span class="gd-chip cnc-gap">Research gap</span> ${esc(unit.gap)}</p>` : ""}
            <ul class="cnc-facts">${unit.facts.map(([t, s]) => `<li><p>${esc(t)}</p><p class="t-small">Source: ${esc(s)}</p></li>`).join("")}</ul>
            <button type="button" class="gd-btn gd-btn--block" data-l="start"><span class="gd-btn__label">Start questions</span></button>`;
        } else if (S.phase === "done") {
          const score = (S.total - S.miss.size) / S.total;
          P.done[unit.id] = Math.max(P.done[unit.id] ?? 0, score); save();
          d.innerHTML = head() + `<p class="t-heading">${Math.round(score * 100)}% right first time</p><p class="t-small">${S.miss.size ? `${S.miss.size} question${S.miss.size > 1 ? "s" : ""} took another try.` : "Every question right the first time."} Saved.</p>
            <div class="cnc-row"><button type="button" class="gd-btn" data-l="close"><span class="gd-btn__label">Done</span></button><button type="button" class="gd-btn gd-btn--secondary" data-l="again"><span class="gd-btn__label">Try again</span></button></div>`;
          sfx(score === 1 ? "goal" : "complete");
        } else renderQ();
        d.focus();
      }
      function renderQ() {
        const qi = S.queue[0], q = unit.qs[qi];
        let body = "";
        if (q.k === "mc") {
          q._order ||= shuffle(q.a.map((_, i) => i));
          body = `<div class="cnc-tiles" role="radiogroup">${q._order.map((i) => `<button type="button" class="gd-tile" role="radio" aria-checked="false" data-i="${i}">${esc(q.a[i])}</button>`).join("")}</div>`;
        } else if (q.k === "num") body = `<label class="eng-field">Answer${q.unit ? ` (${esc(q.unit)})` : ""}<input type="text" inputmode="decimal" autocomplete="off" data-in></label>`;
        else if (q.k === "type") body = `<label class="eng-field">Code<input type="text" class="mono" autocomplete="off" spellcheck="false" data-in></label>`;
        else body = `<label class="eng-field">Program (${esc(DIALECTS[q.cfg.machine].find((x) => x.id === q.cfg.dialect).name)}, inch)<textarea class="eng-script mono" rows="8" spellcheck="false" data-in>${esc(q.start || "")}</textarea></label>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-l="preview"><span class="gd-btn__label">Show in the view</span></button>`;
        d.innerHTML = head() + `<form class="cnc-q"><p class="cnc-q__text">${esc(q.q)}</p>${body}<div class="cnc-fb"></div>
          <button type="submit" class="gd-btn gd-btn--block" data-l="check"><span class="gd-btn__label">Check</span></button></form>`;
        d.querySelector("[data-in]")?.focus();
        const f = d.querySelector("form");
        f.addEventListener("submit", (e) => { e.preventDefault(); f.dataset.state === "answered" ? next() : check(q, qi); });
      }
      function grade(q) {
        const inp = d.querySelector("[data-in]");
        if (q.k === "mc") { const s = d.querySelector('.gd-tile[aria-checked="true"]'); if (!s) return { none: true }; return { ok: +s.dataset.i === 0, tile: s }; }
        const v = inp.value.trim(); if (!v) return { none: true };
        if (q.k === "num") { const n = parseFloat(v.replace(",", ".")); if (!isFinite(n)) return { ok: false, msg: "Enter a number." }; const diff = Math.abs(n - q.ans); return { ok: diff <= q.tol + 1e-9, close: diff <= Math.max(q.tol * 3, Math.abs(q.ans) * 0.05) }; }
        if (q.k === "type") return { ok: q.ans.some((a) => normCode(a) === normCode(v)) };
        const res = run(inp.value, q.cfg), bad = res.issues.find((i) => i.level === "error" || i.level === "crash");
        showPreview(res, q.cfg);
        if (bad) return { ok: false, msg: `Line ${bad.line}: ${bad.msg}` };
        const g = q.goal(res); return g ? { ok: false, msg: g } : { ok: true };
      }
      function check(q, qi) {
        const r = grade(q);
        if (r.none) { d.querySelector(".cnc-fb").innerHTML = `<p class="t-small">Pick or type an answer first.</p>`; return; }
        const fb = d.querySelector(".cnc-fb"), f = d.querySelector("form");
        f.dataset.state = "answered";
        const repeat = S.seen.has(qi); S.seen.add(qi);
        if (r.ok) sfx("correct"); else { sfx("wrong"); S.miss.add(qi); }
        if (q.k === "mc") d.querySelectorAll(".gd-tile").forEach((t) => { t.disabled = true; if (+t.dataset.i === 0) t.classList.add("gd-tile--correct"); else if (t === r.tile) t.classList.add("gd-tile--incorrect"); });
        const answer = q.k === "num" ? `The answer is ${q.ans}${q.unit && !q.unit.startsWith(":") ? " " + q.unit : ""}. ` : q.k === "type" ? `One answer: ${q.ans[0]}. ` : q.k === "sim" ? `One way: ${q.why} ` : "";
        const title = r.ok ? "Right." : r.close ? "Close." : repeat ? "Still not it." : "Not this one.";
        fb.innerHTML = `<div class="gd-feedback ${r.ok ? "" : "gd-feedback--incorrect"}" role="status"><span class="gd-feedback__badge" aria-hidden="true">${r.ok ? "✓" : "×"}</span>
          <div class="gd-feedback__text"><p class="gd-feedback__title">${title}</p><div class="gd-feedback__message">${r.msg ? esc(r.msg) + " " : ""}${r.ok ? esc(q.why) : esc(answer + (q.k === "sim" ? "" : q.why))}</div></div></div>`;
        f.querySelector('[data-l="check"] .gd-btn__label').textContent = "Continue";
        S.queue.shift();
        if (!r.ok) S.queue.push(qi);
      }
      function next() { if (!S.queue.length) S.phase = "done"; render(); }
      d.addEventListener("click", (ev) => {
        const b = ev.target.closest("button"); if (!b) return;
        const l = b.dataset.l;
        if (l === "close") return close();
        if (l === "start") { S.phase = "q"; sfx("learn"); return render(); }
        if (l === "again") { Object.assign(S, { phase: "q", queue: unit.qs.map((_, i) => i), miss: new Set(), seen: new Set() }); return render(); }
        if (l === "preview") { const q = unit.qs[S.queue[0]]; showPreview(run(d.querySelector("[data-in]").value, q.cfg), q.cfg); sfx("tap"); return; }
        if (b.classList.contains("gd-tile") && !b.disabled) {
          d.querySelectorAll(".gd-tile").forEach((t) => { t.classList.toggle("gd-tile--selected", t === b); t.setAttribute("aria-checked", t === b); });
          sfx("select");
        }
      });
      render();
    }
    function showPreview(res, cfg) {
      cancelAnimationFrame(anim);
      preview = cfg; result = null;
      const n = res.snaps.length - 1;
      eng.setOverlays(overlaysUpTo(res, cfg, Math.max(0, n)));
      const sn = res.snaps[n];
      shownCut = { cut: res.cut, cfg }; eng.geoms["cnc-cut"] = cutMesh(res.cut, kOf(cfg));
      syncScene(cfg, sn ? sn.pos : undefined);
      drawCut(res.cut, cfg);
      readout(res, cfg, sn, res.cut, n);
    }

    // ---------- field tools: presets in the toolbar ----------
    // Machine, stock, fixture and tool presets, in inches (converted for mm), plus a starting
    // scene: a block in a vise with a facing job. Sizes are common shop sizes, not sourced specs.
    const STOCKS = { mill: [["3x2x1", "Block 3 × 2 × 1 in", { w: 3, d: 2, h: 1 }], ["4x3x1", "Block 4 × 3 × 1 in", { w: 4, d: 3, h: 1 }], ["6x4x.5", "Plate 6 × 4 × 0.5 in", { w: 6, d: 4, h: 0.5 }]],
      lathe: [["1x2", "Bar Ø1 × 2 in", { dia: 1, len: 2 }], ["2x3", "Bar Ø2 × 3 in", { dia: 2, len: 3 }], ["3x4", "Bar Ø3 × 4 in", { dia: 3, len: 4 }]] };
    const TOOLS = [[0.25, "Ø1/4 in end mill"], [0.5, "Ø1/2 in end mill"], [0.75, "Ø3/4 in end mill"]];
    const inU = (v) => (P.units === "inch" ? v : +(v * 25.4).toFixed(2));
    const FACING = `%
O1002 (FACING JOB)
(BLOCK 3 X 2 X 1 IN IN A VISE, ZERO AT THE FRONT LEFT TOP CORNER)
(TAKES 0.020 OFF THE TOP WITH A 1/2 IN END MILL, 0.4 IN STEPOVER)
G20 G17 G40 G49 G80 G90 G94
T1 M06 (1/2 IN END MILL)
G54 G00 X-0.4 Y0.2 S3000 M03
G43 H01 Z1. M08
Z0.1
G01 Z-0.02 F10.
X3.4 F20.
Y0.6
X-0.4
Y1.
X3.4
Y1.4
X-0.4
Y1.8
X3.4
G00 Z1. M09
M05
M30
%`;
    // The vise: a base and two jaws either side of the block (3D view).
    function viseProps(cfg) {
      if (cfg.machine !== "mill" || P.fixture !== "vise") return [];
      const kk = kOf(cfg), b = stockBox(cfg), s = cfg.stock, j = Math.max(s.d * 0.18, cfg.units === "inch" ? 0.4 : 10), jh = s.h * 0.8, w = s.w + (cfg.units === "inch" ? 1.5 : 38);
      const bx = (x, y, z, sx, sy, sz, color) => ({ shape: "box", x: x * kk, y: y * kk, z: z * kk, sx: sx * kk, sy: sy * kk, sz: sz * kk, color });
      return [
        bx(b.cx, -s.h - jh * 0.35, -b.cy, w, jh * 0.7, s.d + j * 2.4, "#5d6670"),
        bx(b.cx, -s.h + jh / 2 - jh * 0.15, -(b.y0 - j / 2), w * 0.8, jh, j, "#7b858f"),
        bx(b.cx, -s.h + jh / 2 - jh * 0.15, -(b.y1 + j / 2), w * 0.8, jh, j, "#7b858f"),
      ];
    }
    function renderBar() {
      const k = eng.toolbar?.(`<label class="eng-kfield">Machine<select data-kt="mach"><option value="generic-mill">Mill</option><option value="generic-lathe">Lathe</option></select></label>
        <label class="eng-kfield">Stock<select data-kt="stock"><option value="">Custom</option>${STOCKS[P.machine].map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join("")}</select></label>
        ${P.machine === "mill" ? `<label class="eng-kfield">Fixture<select data-kt="fix"><option value="vise">Vise</option><option value="none">None</option></select></label>
        <label class="eng-kfield">Tool<select data-kt="tool"><option value="">Custom</option>${TOOLS.map(([d, n]) => `<option value="${d}">${esc(n)}</option>`).join("")}</select></label>` : ""}
        <button type="button" class="eng-kbtn" data-kt="facing">Facing job</button>
        <button type="button" class="eng-kbtn" data-kt="tows">Save program to workshop</button>`);
      if (!k) return;
      k.querySelector('[data-kt="mach"]').value = P.machine === "lathe" ? "generic-lathe" : "generic-mill";
      const st = STOCKS[P.machine].find(([, , v]) => Object.entries(v).every(([kk2, x]) => Math.abs(P.stock[kk2] - inU(x)) < 1e-6));
      k.querySelector('[data-kt="stock"]').value = st ? st[0] : "";
      const fx2 = k.querySelector('[data-kt="fix"]'); if (fx2) fx2.value = P.fixture || "vise";
      const tl = k.querySelector('[data-kt="tool"]'); if (tl) { const t = TOOLS.find(([d]) => Math.abs(inU(d) - P.stock.tool) < 1e-6); tl.value = t ? String(t[0]) : ""; }
      if (!k._on) {
        k._on = true;
        k.addEventListener("change", (ev) => {
          const t = ev.target.dataset.kt, v = ev.target.value;
          if (t === "mach") { useMachine(v); }
          else if (t === "stock") { const s = STOCKS[P.machine].find(([id]) => id === v); if (s) for (const [kk2, x] of Object.entries(s[2])) P.stock[kk2] = inU(x); }
          else if (t === "fix") P.fixture = v;
          else if (t === "tool" && v) P.stock.tool = inU(+v);
          shownCut = null; result = null; drawCut(null); renderControls(); reset(); renderBar(); save(); sfx("select");
        });
        k.addEventListener("click", (ev) => {
          if (ev.target.closest('[data-kt="facing"]')) facingJob();
          const b = ev.target.closest('[data-kt="tows"]');
          if (b) saveProgram(b);
        });
      }
    }
    // The program's O-number comment names it in the workshop, if it has one: O1002 (FACING JOB).
    async function saveProgram(b) {
      const t = (P.program || "").trim();
      const say = (m) => { b.textContent = m; setTimeout(() => (b.textContent = "Save program to workshop"), 2200); };
      if (!t) return say("No program to save");
      const m = t.match(/^O\d+\s*\(([^)]{1,60})\)/m), name = m ? m[1].trim().toLowerCase().replace(/^./, (c) => c.toUpperCase()) : `${P.machine === "lathe" ? "Lathe" : "Mill"} program`;
      try { await Engine.toWorkshop(P.program, { kind: "program", ext: "nc", name, field: "cnc" }); say("Saved to the workshop"); sfx("correct"); }
      catch (e) { say(e.message); sfx("wrong"); }
    }
    // Starting scene: switch to a mill in inches, a 3 × 2 × 1 block in the vise and the facing program.
    function facingJob() {
      if (P.program && P.program.trim() && !confirm("Replace your program with the facing job?")) return;
      if (P.machine !== "mill") useMachine("generic-mill");
      P.units = "inch"; P.fixture = "vise";
      Object.assign(P.stock, { w: 3, d: 2, h: 1, zero: "corner", tool: 0.5 });
      P.program = FACING;
      renderControls(); reset(); renderBar(); save(); sfx("select");
      if (eng.project.mode !== "3d") eng.setMode("3d");
    }

    // A new project starts on the vise with a facing job.
    if (!P.started) { P.started = 1; if (!P.program && P.machine === "mill" && P.units === "inch") { P.fixture = "vise"; Object.assign(P.stock, { w: 3, d: 2, h: 1, zero: "corner", tool: 0.5 }); P.program = FACING; } }
    P.fixture ||= "vise";
    // From the workshop: a program goes into the editor, a model or machine file is imported.
    eng.openFile = async (file, kind) => {
      if (kind !== "program") return importFile(file);
      const t = await file.text();
      if (P.program && P.program.trim() && !confirm(`Replace your program with ${file.name}?`)) return;
      P.program = t.slice(0, 500000); shownCut = null; result = null;
      renderControls(); reset(); renderBar(); save(); sfx("select");
    };
    renderControls(); calc(); renderLessons(); renderMachine(); renderChallenges();
    syncScene();
    eng.holdTab = false;
    renderBar();
    for (const m of P.machines) if (m.model) loadGeom(m.model.id).then((ok) => { if (ok && cur() === m) { syncScene(); renderMachine(); } });
    readout();
    if (P.program) { result = run(P.program, P); renderIssues(result); stepAt = result.snaps.length - 1; show(result, P, Math.max(0, stepAt)); }
  }

  window.Engine.kits.cnc = {
    // What each role does, for the role picker, and the role that covers the field as a whole.
    about: (name) => ROLES.find((r) => r[0] === name)?.[2] || "",
    general: "CNC Machinist",
    // The engine guide for this field: run a program and read it, no scripting needed.
    guide: [
      { t: "Load a program", d: "In the Simulator tab, press Load sample. The box fills with G-code: one instruction per line.", ok: (s) => s.cncSample || s.cncRun },
      { t: "Run it", d: "Press Run and watch the tool cut the block in the view. If something is wrong, such as a rapid move into the metal, the simulator lists it.", ok: (s) => s.cncRun },
      { t: "Read one line", d: "Press Step. The line under the program says in plain words what that line makes the machine do.", ok: (s) => s.cncStep },
      { t: "Change a number", d: "Change a number in the program, such as the F feed rate or a Z depth, then press Run again and see what changes.", ok: (s) => s.cncEdit },
    ],
    name: "CNC kit",
    tool: "the simulator",
    research: "CNC",
    next: "Next, write a program of your own in the Simulator tab, or make your own machine in the Machine tab. Your role's lessons are in the Lessons tab.",
    mount,
    unitsFor,
    trackUnits,
    normCode,
    // "Before you start" for new learners: the intro video and six units from scratch.
    beginner: { key: BEGIN_KEY, video: "cnc-intro", length: "1 min 12 s",
      // The video's words, for "Read it instead". Same text and sources as on screen.
      text: [
        ["p", "A CNC machine cuts metal by following numbers. CNC operators set it up, run it and check the parts."], ["src", "O*NET 51-9161.00, CNC Tool Operators"],
        ["p", "Every number has a unit. 1 inch is exactly 25.4 mm. A drawing that says 2.000 in means 50.8 mm."], ["src", "NIST; computed: 2 × 25.4 = 50.8"],
        ["p", "No part is perfect, so the drawing gives a tolerance. 50 ± 0.3 mm: anything from 49.7 to 50.3 is good."], ["p", "± means plus or minus: up to 0.3 mm over or under is good."], ["src", "ISO 2768-1 class m"],
        ["p", "A caliper may show 0.01 mm but only be accurate to ±0.02 mm. What it shows is not what it guarantees."], ["p", "±0.02 mm: the true size can be up to 0.02 mm bigger or smaller."], ["src", "Mitutoyo"],
        ["p", "Spindle speed comes from cutting speed: RPM = 12 × SFM / (π × D). 600 SFM with a 0.5 in cutter is 4584 RPM."], ["p", "RPM is turns per minute. SFM is how fast the cutting edge moves, in feet per minute."], ["p", "D is the cutter's diameter, in inches. π (pi) is about 3.14."], ["src", "Computed from the formula (UPenn)"],
        ["p", "The program moves the tool. Z runs along the spindle. G00 moves fast through the air. G01 cuts at the feed rate."], ["src", "ISO 841; LinuxCNC"],
        ["p", "Before you reach in, lock out its energy. A stop button is not a lock. The six steps: 1 Prepare, 2 Shut down, 3 Isolate, 4 Lock out, 5 Relieve energy, 6 Verify."], ["src", "OSHA 29 CFR 1910.147"],
        ["p", "Check the units. Measure honestly. Lock out first. Every beginner lesson builds on these three."],
      ],
      // Words and symbols in the video. The film explains ±, RPM, SFM, D and π on screen; this list repeats them with the rest.
      words: [
        ["CNC", "Computer numerical control: a computer moves the machine by following the numbers in a program."],
        ["in, mm", "Inches and millimetres. 1 in is exactly 25.4 mm."],
        ["tolerance", "How far a size may be off and the part still be good."],
        ["±", "Plus or minus. 50 ± 0.3 means anything from 49.7 to 50.3."],
        ["caliper", "A measuring tool with two jaws that close on the part."],
        ["accurate to", "How close to the true size the tool is promised to be. It can be coarser than the steps it shows."],
        ["spindle", "The part of the machine that spins the cutter (or, on a lathe, the part)."],
        ["RPM", "Revolutions per minute: how many turns the spindle makes each minute."],
        ["SFM", "Surface feet per minute: how fast the cutting edge moves past the metal."],
        ["π, D", "Pi is about 3.14. D is the cutter's diameter, its width across."],
        ["Z", "The axis that runs along the spindle. X and Y are at right angles to it."],
        ["G00, G01, F", "G00 is a rapid move through the air. G01 is a straight cut at the feed rate F, how fast the tool moves through the metal."],
        ["lock out", "Cut a machine off from its energy and fit your own padlock, so nobody can start it while you work."],
      ],
      titles: BEGIN.map((u) => [u.title, u.sub]), units: beginnerUnits },
    _test: { run, sample, normCode, unitsFor, ROLES, makeCut, cutMesh, checkChallenge, CHALLENGES, starter, explain, BEGIN, beginnerUnits, GEN },
  };
})();
