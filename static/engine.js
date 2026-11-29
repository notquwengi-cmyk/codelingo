// Codelingo engine core. One scene, drawn either flat (2D, front view, Canvas 2D) or in
// depth (3D, Three.js loaded on first use). Objects can carry a script, so the same scene
// is something to learn in and something to play. Category kits (CNC, circuits, PLCs...)
// plug in through Engine.kits in later stages; stage 1 ships the shared core only.
(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Colours come from the open engine's own element, so each field's look reaches the canvas too.
  let cssRoot = null;
  const css = (name) => getComputedStyle(cssRoot && cssRoot.isConnected ? cssRoot : document.documentElement).getPropertyValue(name).trim();
  const FX = window.FX || { sfx: new Proxy({}, { get: () => () => {} }) };
  const RAD = Math.PI / 180;
  const SHAPES = ["box", "sphere", "cylinder", "plane"];
  const PALETTE = ["#44a61c", "#2f86cf", "#ffc21a", "#db4453", "#925a2d", "#c8410c", "#8f8068"];
  const NUM = ["x", "y", "z", "rx", "ry", "rz", "sx", "sy", "sz", "vx", "vy", "vz"];

  let nextId = 1;
  function makeEntity(p = {}) {
    const e = { id: nextId++, name: "", shape: "box", color: PALETTE[0], x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, vx: 0, vy: 0, vz: 0, script: "", ...p };
    if (!e.name) e.name = `${e.shape}${e.id}`;
    return e;
  }

  // ---------- full screen ----------
  // One switch for every platform. The desktop app asks its window over IPC (window.ipc,
  // from wry); a browser uses the Fullscreen API, with the webkit names for older Safari.
  // iPhone Safari has neither for a page, so `real` is false there and callers fall back
  // to filling the page with CSS.
  const FULL = (() => {
    const d = document, fns = new Set();
    const ipc = () => window.ipc && typeof window.ipc.postMessage === "function";
    const el = () => d.fullscreenElement || d.webkitFullscreenElement;
    let on = false;
    const set = (v) => { if (v !== on) { on = v; fns.forEach((f) => f(on)); } };
    window.__clFull = (v) => set(!!v);
    for (const ev of ["fullscreenchange", "webkitfullscreenchange"]) d.addEventListener(ev, () => set(!!el()));
    return {
      get on() { return on; },
      real: () => ipc() || !!(d.fullscreenEnabled || d.webkitFullscreenEnabled),
      onChange: (f) => { fns.add(f); return () => fns.delete(f); },
      toggle(v = !on) {
        if (ipc()) { window.ipc.postMessage(v ? "fullscreen:on" : "fullscreen:off"); return; }
        const r = d.documentElement;
        try {
          if (v) (r.requestFullscreen || r.webkitRequestFullscreen)?.call(r)?.catch?.(() => {});
          else if (el()) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {});
        } catch {}
      },
    };
  })();
  window.CLFull = FULL;

  // Two fingers on a view: tracks the pointers and reports pinch scale and midpoint movement.
  function twoFinger(el, { start, move, end }) {
    const pts = new Map(); let g = null;
    const mid = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    el.addEventListener("pointerdown", (ev) => { pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); if (pts.size === 2) { g = mid(); start(); } }, true);
    el.addEventListener("pointermove", (ev) => {
      if (!pts.has(ev.pointerId)) return;
      pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (g && pts.size === 2) { const m = mid(); move(m.d / g.d, m.x - g.x, m.y - g.y); ev.stopImmediatePropagation(); }
    }, true);
    const up = (ev) => { pts.delete(ev.pointerId); if (g && pts.size < 2) { g = null; end?.(); } };
    el.addEventListener("pointerup", up, true); el.addEventListener("pointercancel", up, true);
    return () => pts.size;
  }
  const coarse = () => matchMedia("(any-pointer: coarse)").matches;

  // ---------- input ----------
  // Held keys and keys pressed since the last step. axis() reads arrows or WASD.
  function makeInput() {
    const held = new Set(), fresh = new Set();
    return {
      held, fresh,
      key: (k) => held.has(k),
      pressed: (k) => fresh.has(k),
      axis: (a) => a === "x"
        ? (held.has("ArrowRight") || held.has("d") ? 1 : 0) - (held.has("ArrowLeft") || held.has("a") ? 1 : 0)
        : (held.has("ArrowUp") || held.has("w") ? 1 : 0) - (held.has("ArrowDown") || held.has("s") ? 1 : 0),
    };
  }

  // Axis-aligned overlap test, ignoring rotation. Good enough for pickups and walls.
  const touching = (a, b) => a && b && a !== b
    && Math.abs(a.x - b.x) * 2 < a.sx + b.sx && Math.abs(a.y - b.y) * 2 < a.sy + b.sy && Math.abs(a.z - b.z) * 2 < a.sz + b.sz;

  // ---------- 2D view: front view, x right, y up, nearer z drawn on top ----------
  function make2D(eng) {
    const cv = document.createElement("canvas");
    cv.className = "eng-canvas";
    const g = cv.getContext("2d");
    const cam = eng.project.cam2d || (eng.project.cam2d = { x: 0, y: 0, s: 48 });
    let W = 0, H = 0, dpr = 1;
    const toScreen = (x, y) => [W / 2 + (x - cam.x) * cam.s, H / 2 - (y - cam.y) * cam.s];
    const toWorld = (px, py) => [(px - W / 2) / cam.s + cam.x, -(py - H / 2) / cam.s + cam.y];
    // plane2d "top" looks down the y axis (u = x, v = -z); the default "front" looks down z.
    const top = () => eng.project.plane2d === "top";
    const proj = (x, y, z) => (top() ? [x, -z] : [x, y]);
    const depth = (e) => (top() ? e.y : e.z);
    const turn = (e) => (top() ? e.ry : e.rz);
    const extent = (e) => top() ? [e.sx / 2, e.sz / 2] : [e.sx / 2, e.shape === "plane" ? 0.06 : e.sy / 2];

    function hit(px, py) {
      const [wx, wy] = toWorld(px, py);
      const list = eng.project.entities.slice().sort((a, b) => depth(b) - depth(a));
      return list.find((e) => {
        const c = Math.cos(turn(e) * RAD), s = Math.sin(turn(e) * RAD);
        const [ex, ey] = proj(e.x, e.y, e.z);
        const dx = wx - ex, dy = wy - ey;
        const lx = dx * c + dy * s, ly = -dx * s + dy * c;
        const [hx, hy] = extent(e);
        return e.shape === "sphere" ? (lx * lx) / (hx * hx) + (ly * ly) / (hy * hy) <= 1 : Math.abs(lx) <= hx && Math.abs(ly) <= Math.max(hy, 0.15);
      });
    }

    function draw() {
      const r = cv.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) {
        cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      }
      W = r.width; H = r.height;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = css("--paper-200"); g.fillRect(0, 0, W, H);
      // Grid: one line per unit, every fifth a little stronger, the axes strongest.
      const [x0, y1] = toWorld(0, 0), [x1, y0] = toWorld(W, H);
      const step = cam.s < 14 ? 5 : 1;
      g.lineWidth = 1;
      for (let x = Math.floor(x0 / step) * step; x <= x1; x += step) {
        const [sx] = toScreen(x, 0);
        g.strokeStyle = x === 0 ? css("--line") : x % 5 === 0 ? css("--stitch") : css("--paper-300");
        g.beginPath(); g.moveTo(Math.round(sx) + 0.5, 0); g.lineTo(Math.round(sx) + 0.5, H); g.stroke();
      }
      for (let y = Math.floor(y0 / step) * step; y <= y1; y += step) {
        const [, sy] = toScreen(0, y);
        g.strokeStyle = y === 0 ? css("--line") : y % 5 === 0 ? css("--stitch") : css("--paper-300");
        g.beginPath(); g.moveTo(0, Math.round(sy) + 0.5); g.lineTo(W, Math.round(sy) + 0.5); g.stroke();
      }
      const ink = css("--ink");
      for (const e of eng.project.entities.slice().sort((a, b) => depth(a) - depth(b))) {
        const [sx, sy] = toScreen(...proj(e.x, e.y, e.z));
        const [hx, hy] = extent(e);
        g.save();
        g.translate(sx, sy); g.rotate(-turn(e) * RAD);
        g.beginPath();
        const round = e.shape === "sphere" || (top() && e.shape === "cylinder" && !e.rx && !e.rz);
        if (round) g.ellipse(0, 0, hx * cam.s, hy * cam.s, 0, 0, Math.PI * 2);
        else if (e.shape === "cylinder") g.roundRect(-hx * cam.s, -hy * cam.s, hx * 2 * cam.s, hy * 2 * cam.s, Math.min(hx * cam.s, 6));
        else g.rect(-hx * cam.s, -hy * cam.s, hx * 2 * cam.s, Math.max(hy * 2 * cam.s, 2));
        g.fillStyle = e.color; g.fill();
        g.lineWidth = 2; g.strokeStyle = "rgba(0,0,0,.28)"; g.stroke();
        if (e.id === eng.sel) {
          g.setLineDash([5, 4]); g.lineWidth = 2; g.strokeStyle = css("--focus");
          g.strokeRect(-hx * cam.s - 5, -hy * cam.s - 5, hx * 2 * cam.s + 10, Math.max(hy * 2 * cam.s, 2) + 10);
          g.setLineDash([]);
        }
        g.restore();
      }
      // Overlays: lines a kit draws over the scene (toolpaths), not saved with it.
      for (const o of eng.overlays) {
        if (!o.pts || o.pts.length < 2) continue;
        g.beginPath();
        o.pts.forEach((p, i) => { const [qx, qy] = toScreen(...proj(p[0], p[1], p[2])); i ? g.lineTo(qx, qy) : g.moveTo(qx, qy); });
        g.setLineDash(o.dash ? [6, 5] : []); g.lineWidth = o.width || 2; g.strokeStyle = o.color || ink; g.stroke();
      }
      g.setLineDash([]);
      if (!eng.project.entities.length && !eng.overlays.length) {
        g.fillStyle = css("--ink-muted"); g.font = "600 15px system-ui, sans-serif"; g.textAlign = "center";
        g.fillText("Empty scene. Add an object from the panel.", W / 2, H / 2 - 24);
      }
      g.fillStyle = ink; g.globalAlpha = 0.5; g.font = "600 12px ui-monospace, Consolas, monospace"; g.textAlign = "left";
      g.fillText(eng.viewNote || `${top() ? "top view  x→  -z↑" : "front view  x→  y↑"}   ${eng.gridNote || "1 square = 1 unit"}`, 10, H - 10); g.globalAlpha = 1;
    }

    // Left drag moves the picked object, or pans when nothing is picked. Wheel zooms.
    let drag = null;
    cv.addEventListener("pointerdown", (ev) => {
      const r = cv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
      const e = ev.button === 0 && !eng.playing ? hit(px, py) : null;
      eng.select(e ? e.id : null);
      const [wx, wy] = toWorld(px, py);
      const [ex, ey] = e ? proj(e.x, e.y, e.z) : [0, 0];
      drag = e ? { e, ox: ex - wx, oy: ey - wy, moved: false } : { pan: true, px, py, cx: cam.x, cy: cam.y };
      cv.setPointerCapture(ev.pointerId);
    });
    cv.addEventListener("pointermove", (ev) => {
      if (!drag) return;
      const r = cv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
      if (drag.pan) { cam.x = drag.cx - (px - drag.px) / cam.s; cam.y = drag.cy + (py - drag.py) / cam.s; eng.dirty(false); return; }
      const [wx, wy] = toWorld(px, py);
      // Snap to a quarter unit unless Shift is held, so positions stay readable.
      const snap = (v) => (ev.shiftKey ? +v.toFixed(2) : Math.round(v * 4) / 4);
      drag.e.x = snap(wx + drag.ox);
      if (top()) drag.e.z = -snap(wy + drag.oy); else drag.e.y = snap(wy + drag.oy);
      drag.moved = true;
      eng.dirty(true, "move");
    });
    cv.addEventListener("pointerup", () => { if (drag?.moved) eng.emit("moved"); drag = null; });
    cv.addEventListener("pointercancel", () => { if (drag?.moved) eng.emit("moved"); drag = null; });
    // Pinch zooms and two fingers pan. A one-finger drag that turns into a pinch stops moving the object.
    let pz = null;
    twoFinger(cv, {
      start: () => { if (drag?.moved) eng.emit("moved"); drag = null; pz = { s: cam.s, x: cam.x, y: cam.y }; },
      move: (k, dx, dy) => { cam.s = Math.min(240, Math.max(6, pz.s * k)); cam.x = pz.x - dx / cam.s; cam.y = pz.y + dy / cam.s; eng.dirty(false); },
      end: () => { pz = null; },
    });
    cv.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      cam.s = Math.min(240, Math.max(6, cam.s * (ev.deltaY < 0 ? 1.12 : 1 / 1.12)));
      eng.dirty(false);
    }, { passive: false });
    return { el: cv, draw, dispose() {} };
  }

  // ---------- 3D view: Three.js, orbit with drag, zoom with wheel, click to pick ----------
  let threeP = null;
  const loadThree = () => (threeP ||= import("/vendor/three.module.js"));

  async function make3D(eng) {
    const THREE = await loadThree();
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.domElement.className = "eng-canvas";
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 500);
    scene.add(new THREE.HemisphereLight(0xfffaf0, 0x8f8068, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(4, 8, 6); scene.add(sun);
    let grid = null;
    const orbit = eng.project.orbit || (eng.project.orbit = { yaw: 35, pitch: 25, dist: 12, tx: 0, ty: 0, tz: 0 });
    const geos = {
      box: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(0.5, 32, 16),
      cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 32),
      plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    };
    const meshes = new Map();
    const helper = new THREE.BoxHelper(undefined, 0x1769b0);
    scene.add(helper);
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const lines = new THREE.Group(); scene.add(lines);
    let linesVer = -1;
    function syncLines() {
      if (linesVer === eng.overlayVer) return;
      linesVer = eng.overlayVer;
      for (const l of lines.children) { l.geometry.dispose(); l.material.dispose(); }
      lines.clear();
      for (const o of eng.overlays) {
        if (!o.pts || o.pts.length < 2) continue;
        const geo = new THREE.BufferGeometry().setFromPoints(o.pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
        const opt = { color: new THREE.Color(o.color || "#333"), depthTest: false, transparent: true };
        const mat = o.dash ? new THREE.LineDashedMaterial({ ...opt, dashSize: 0.25, gapSize: 0.18 }) : new THREE.LineBasicMaterial(opt);
        const line = new THREE.Line(geo, mat);
        if (o.dash) line.computeLineDistances();
        line.renderOrder = 10; lines.add(line);
      }
    }

    // Props: 3D-only scenery a kit draws (a machine frame, an imported model).
    // Not saved, not selectable, not in 2D. Mesh props take positions from eng.geoms.
    const props = new THREE.Group(); scene.add(props);
    const meshGeos = new Map();
    let propsVer = -1;
    function geoFor(pr) {
      if (pr.shape !== "mesh") return geos[pr.shape] || geos.box;
      let g = meshGeos.get(pr.mesh);
      const pos = eng.geoms[pr.mesh];
      // A kit can swap the array (the CNC cut mesh does), so rebuild when it changes.
      if (g && g.userData.src !== pos) { g.dispose(); meshGeos.delete(pr.mesh); g = null; }
      if (!g && pos) {
        g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.computeVertexNormals();
        g.userData.src = pos;
        meshGeos.set(pr.mesh, g);
      }
      return g || null;
    }
    function syncProps() {
      if (propsVer === eng.propsVer) return;
      propsVer = eng.propsVer;
      for (const m of props.children) m.material.dispose();
      props.clear();
      for (const pr of eng.props) {
        const g = geoFor(pr); if (!g) continue;
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1, color: new THREE.Color(pr.color || "#8a8f96"), side: THREE.DoubleSide, transparent: pr.opacity < 1, opacity: pr.opacity ?? 1 }));
        m.position.set(pr.x || 0, pr.y || 0, pr.z || 0);
        m.rotation.set((pr.rx || 0) * RAD, (pr.ry || 0) * RAD, (pr.rz || 0) * RAD);
        m.scale.set(pr.sx ?? 1, pr.sy ?? 1, pr.sz ?? 1);
        props.add(m);
      }
    }

    function sync() {
      const seen = new Set();
      for (const e of eng.project.entities) {
        seen.add(e.id);
        let m = meshes.get(e.id);
        if (!m || m.userData.shape !== e.shape) {
          if (m) { scene.remove(m); m.material.dispose(); }
          m = new THREE.Mesh(geos[e.shape] || geos.box, new THREE.MeshStandardMaterial({ roughness: 0.45, side: THREE.DoubleSide }));
          m.userData = { id: e.id, shape: e.shape };
          meshes.set(e.id, m); scene.add(m);
        }
        m.position.set(e.x, e.y, e.z);
        m.rotation.set(e.rx * RAD, e.ry * RAD, e.rz * RAD);
        m.scale.set(e.sx || 0.001, e.sy || 0.001, e.sz || 0.001);
        m.material.color.set(e.color);
        m.visible = !e.hide3d; // a kit can swap in its own 3D model (the CNC cut)
      }
      for (const [id, m] of meshes) if (!seen.has(id)) { scene.remove(m); m.material.dispose(); meshes.delete(id); }
      const sm = meshes.get(eng.sel);
      helper.visible = !!sm;
      if (sm) helper.setFromObject(sm);
    }

    function draw() {
      const el = renderer.domElement, r = el.getBoundingClientRect();
      if (r.width && (el.width !== Math.round(r.width * renderer.getPixelRatio()) || el.height !== Math.round(r.height * renderer.getPixelRatio()))) {
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
      }
      const bg = css("--paper-200");
      scene.background = new THREE.Color(bg);
      if (!grid || grid.userData.theme !== document.documentElement.dataset.theme) {
        if (grid) { scene.remove(grid); grid.dispose(); }
        grid = new THREE.GridHelper(40, 40, new THREE.Color(css("--line")), new THREE.Color(css("--stitch")));
        grid.userData.theme = document.documentElement.dataset.theme;
        scene.add(grid);
      }
      const p = orbit.pitch * RAD, y = orbit.yaw * RAD;
      camera.position.set(orbit.tx + orbit.dist * Math.cos(p) * Math.sin(y), orbit.ty + orbit.dist * Math.sin(p), orbit.tz + orbit.dist * Math.cos(p) * Math.cos(y));
      camera.lookAt(orbit.tx, orbit.ty, orbit.tz);
      sync(); syncLines(); syncProps();
      renderer.render(scene, camera);
    }

    let drag = null;
    const el = renderer.domElement;
    el.addEventListener("pointerdown", (ev) => {
      drag = { x: ev.clientX, y: ev.clientY, yaw: orbit.yaw, pitch: orbit.pitch, tx: orbit.tx, ty: orbit.ty, tz: orbit.tz, moved: false, pan: ev.button !== 0 || ev.shiftKey };
      el.setPointerCapture(ev.pointerId);
    });
    el.addEventListener("contextmenu", (ev) => ev.preventDefault());
    el.addEventListener("pointermove", (ev) => {
      if (!drag) return;
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (!drag.moved) return;
      if (drag.pan) {
        // Pan in the camera's own plane so the scene follows the pointer.
        const k = orbit.dist / 600, yv = orbit.yaw * RAD;
        orbit.tx = drag.tx - dx * k * Math.cos(yv); orbit.tz = drag.tz + dx * k * Math.sin(yv); orbit.ty = drag.ty + dy * k;
      } else {
        orbit.yaw = drag.yaw - dx * 0.4;
        orbit.pitch = Math.max(-85, Math.min(85, drag.pitch + dy * 0.3));
      }
      eng.emit("orbit"); eng.dirty(false);
    });
    el.addEventListener("pointerup", (ev) => {
      if (drag && !drag.moved && ev.button === 0 && !eng.playing) {
        const r = el.getBoundingClientRect();
        ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const h = ray.intersectObjects([...meshes.values()].filter((m) => m.visible), false)[0];
        eng.select(h ? h.object.userData.id : null);
      }
      drag = null;
    });
    el.addEventListener("pointercancel", () => { drag = null; });
    // Pinch zooms and two fingers pan, the touch versions of the wheel and Shift + drag.
    let pz = null;
    twoFinger(el, {
      start: () => { drag = null; pz = { dist: orbit.dist, tx: orbit.tx, ty: orbit.ty, tz: orbit.tz }; },
      move: (k, dx, dy) => {
        orbit.dist = Math.min(150, Math.max(1.5, pz.dist / k));
        const kk = orbit.dist / 600, yv = orbit.yaw * RAD;
        orbit.tx = pz.tx - dx * kk * Math.cos(yv); orbit.tz = pz.tz + dx * kk * Math.sin(yv); orbit.ty = pz.ty + dy * kk;
        eng.emit("orbit"); eng.dirty(false);
      },
      end: () => { pz = null; },
    });
    el.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      orbit.dist = Math.min(150, Math.max(1.5, orbit.dist * (ev.deltaY < 0 ? 1 / 1.1 : 1.1)));
      eng.dirty(false);
    }, { passive: false });
    return { el, draw, dispose() { renderer.dispose(); Object.values(geos).forEach((g) => g.dispose()); meshGeos.forEach((g) => g.dispose()); } };
  }

  // ---------- engine ----------
  function createEngine(project) {
    const eng = {
      project, sel: null, playing: false, props: [], propsVer: 0, geoms: {},
      setProps(list) { this.props = list; this.propsVer++; this.need = true; }, views: {}, view: null, host: null, listeners: {}, hud: "", time: 0, logs: [],
      on(ev, fn) { (this.listeners[ev] ||= []).push(fn); },
      emit(ev, ...a) { (this.listeners[ev] || []).forEach((fn) => fn(...a)); },
      need: true,
      overlays: [], overlayVer: 0, gridNote: "", viewNote: "",
      setOverlays(list) { this.overlays = list; this.overlayVer++; this.need = true; },
      dirty(changed = true, why = "") { this.need = true; if (changed && !this.playing) this.emit("change", why); },
      get(id) { return this.project.entities.find((e) => e.id === id); },
      select(id) { if (this.sel !== id) { this.sel = id; this.emit("select", id); this.need = true; } },
      add(p) {
        const n = this.project.entities.length;
        const e = makeEntity({ color: PALETTE[n % PALETTE.length], x: (n % 5) - 2, ...p });
        if (e.shape === "plane") Object.assign(e, { y: -0.5, sx: 10, sy: 1, sz: 10, color: "#e6ddca", x: 0 });
        this.project.entities.push(e); this.select(e.id); this.dirty(true, "add"); return e;
      },
      remove(id) { this.project.entities = this.project.entities.filter((e) => e.id !== id); if (this.sel === id) this.select(null); this.dirty(true, "remove"); },
      async setMode(m) {
        if (this.playing && m !== this.project.mode) this.stop();
        this.project.mode = m;
        try {
          if (!this.views[m]) this.views[m] = m === "3d" ? await make3D(this) : make2D(this);
        } catch (err) {
          this.project.mode = "2d"; this.emit("error", `3D couldn't start: ${err.message}`);
          this.views["2d"] ||= make2D(this); m = "2d";
        }
        this.view = this.views[m];
        if (this.host) this.host.replaceChildren(this.view.el);
        this.dirty(true, "mode"); this.emit("mode", m);
      },
      mount(host) { this.host = host; if (this.view) host.replaceChildren(this.view.el); this.need = true; },
      play() {
        if (this.playing) return;
        this.snapshot = JSON.stringify(this.project.entities);
        this.input = makeInput(); this.time = 0; this.hud = ""; this.logs = []; this.first = true;
        this.scripts = new Map();
        for (const e of this.project.entities) this.compile(e);
        this.playing = true; this.paused = false; this.acc = 0; this.last = performance.now();
        this.emit("play");
      },
      compile(e) {
        if (!e.script.trim()) return;
        try { this.scripts.set(e.id, new Function("self", "dt", "input", "world", `"use strict";\n${e.script}`)); }
        catch (err) { this.emit("error", `${e.name}: ${err.message}`); }
      },
      stop() {
        if (!this.playing) return;
        this.playing = false; this.paused = false;
        const sel = this.sel;
        this.project.entities = JSON.parse(this.snapshot);
        this.sel = this.get(sel) ? sel : null;
        this.hud = "";
        this.emit("stop"); this.need = true;
      },
      // Fixed 60 Hz steps so a script behaves the same on any screen.
      step(dt) {
        const world = this.world();
        for (const e of this.project.entities.slice()) {
          const fn = this.scripts.get(e.id);
          if (fn) {
            try { fn(e, dt, this.input, world); }
            catch (err) { this.scripts.delete(e.id); this.emit("error", `${e.name}: ${err.message}`); }
          }
          e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
        }
        this.first = false;
        this.time += dt;
        this.input.fresh.clear();
      },
      world() {
        const eng = this;
        return {
          get time() { return eng.time; }, get first() { return eng.first; },
          get text() { return eng.hud; }, set text(v) { eng.hud = String(v); },
          find: (name) => eng.project.entities.find((e) => e.name === name) || null,
          all: (prefix = "") => eng.project.entities.filter((e) => e.name.startsWith(prefix)),
          spawn: (p) => { const e = makeEntity(p); eng.project.entities.push(e); eng.compile(e); return e; },
          destroy: (e) => { eng.project.entities = eng.project.entities.filter((x) => x !== e); eng.scripts.delete(e?.id); },
          touching,
          random: (a = 0, b = 1) => a + Math.random() * (b - a),
          sound: (name) => { if (["tap", "select", "correct", "wrong", "heart", "whoosh", "unlock", "complete", "goal", "fail"].includes(name)) window.FX?.sfx?.[name]?.(); },
          log: (...a) => { eng.logs.push(a.join(" ")); if (eng.logs.length > 50) eng.logs.shift(); eng.emit("log"); },
        };
      },
      frame(now) {
        if (this.playing && this.paused) {
          this.last = now;
          if (this.stepOnce) { this.stepOnce = false; this.step(1 / 60); this.need = true; this.emit("tick"); }
        } else if (this.playing) {
          this.acc += Math.min(0.25, (now - this.last) / 1000); this.last = now;
          while (this.acc >= 1 / 60) { this.step(1 / 60); this.acc -= 1 / 60; }
          this.need = true; this.emit("tick");
        }
        if (this.need && this.view && this.host?.isConnected) { this.view.draw(); this.need = false; }
      },
      dispose() { Object.values(this.views).forEach((v) => v.dispose()); },
    };
    // Ids must stay unique after a reload.
    nextId = Math.max(nextId, ...project.entities.map((e) => e.id + 1), 1);
    return eng;
  }

  // ---------- guide: the engine's own first lesson ----------
  // These steps teach the engine itself, so they don't depend on any category's facts.
  const GUIDE = [
    { t: "Add a box", d: "Press Box in the Objects panel. A box appears in the view, already selected.", ok: (s) => s.added },
    { t: "Move it", d: "Drag it in the 2D view. Or type a new X (left and right) or Y (up and down) in the Inspector, the panel that lists the selected object's numbers.", ok: (s) => s.moved },
    { t: "Look at it in 3D", d: "Switch to 3D, then drag in the view. The camera circles around the box (this is called orbiting).", ok: (s) => s.orbited },
    { t: "Give it a script", d: "A script is a few lines of code the object runs while the scene plays, 60 times a second. Paste this into its Script box. self.x is the box's X position, and += adds to it. input.axis(\"x\") is 1 while you hold the right arrow, -1 while you hold the left, and 0 otherwise; \"y\" works the same with up and down. dt is one step, 1/60 of a second, so the box moves 5 units a second.", code: "self.x += input.axis(\"x\") * 5 * dt;\nself.y += input.axis(\"y\") * 5 * dt;", ok: (s) => s.scripted },
    { t: "Play it", d: "Press Play, then hold the arrow keys (or W, A, S, D). Stop puts everything back where it was.", ok: (s) => s.playedMove },
  ];

  const EXAMPLE = () => ({
    mode: "2d",
    entities: [
      makeEntity({ name: "player", color: "#44a61c", x: -5, y: 0, script: "// Arrow keys or WASD move the player.\nself.x += input.axis(\"x\") * 6 * dt;\nself.y += input.axis(\"y\") * 6 * dt;\nfor (const c of world.all(\"coin\")) {\n  if (world.touching(self, c)) world.destroy(c);\n}\nconst left = world.all(\"coin\").length;\nworld.text = left ? `Coins left: ${left}` : `All coins in ${world.time.toFixed(1)} s`;" }),
      ...[[-2, 2], [0, -2], [2, 3], [4, 0], [6, -3]].map(([x, y], i) => makeEntity({ name: `coin${i + 1}`, shape: "sphere", color: "#ffc21a", x, y, sx: 0.6, sy: 0.6, sz: 0.6, script: "self.ry += 180 * dt;" })),
      makeEntity({ name: "floor", shape: "plane", color: "#e6ddca", y: -4.5, sx: 18, sz: 6 }),
    ],
  });

  // ---------- UI ----------
  // mount(host, { category, role, roles, project, save, onExit, onRole })
  function mountUI(host, opt) {
    const project = opt.project && Array.isArray(opt.project.entities) ? opt.project : { mode: "2d", entities: [] };
    project.guide ||= {};
    const eng = createEngine(project);
    const G = project.guide;
    const kit = Engine.kits[opt.category.id];
    let err = "", info = "", raf = 0;

    host.innerHTML = `
      <div class="eng" data-kit="${esc(opt.category.id)}">
        <header class="eng-bar">
          <button type="button" class="icon-btn" data-eng="exit" aria-label="Back to engines"><svg class="gd-icon" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div class="eng-title"><p class="t-small">${esc(opt.category.name)}</p>
            <label class="eng-role"><span class="sr-only">Role</span><select data-eng="role">${opt.roles.map((r) => `<option ${r.name === opt.role ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select></label></div>
          <div class="eng-kitbar" role="toolbar" aria-label="Field tools" hidden></div>
          <div class="eng-seg" role="group" aria-label="View">
            <button type="button" class="gd-btn gd-btn--sm" data-eng="mode" data-m="2d"><span class="gd-btn__label">2D</span></button>
            <button type="button" class="gd-btn gd-btn--sm" data-eng="mode" data-m="3d"><span class="gd-btn__label">3D</span></button>
          </div>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary eng-undo" data-eng="undo" title="Undo (Ctrl + Z)" disabled><span class="gd-btn__label">Undo</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary eng-redo" data-eng="redo" title="Redo (Ctrl + Y)" disabled><span class="gd-btn__label">Redo</span></button>
          <button type="button" class="gd-btn gd-btn--sm eng-play" data-eng="play"><span class="gd-btn__label">Play</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary eng-pause" data-eng="pause" hidden><span class="gd-btn__label">Pause</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary eng-stepf" data-eng="stepf" title="One step, 1/60 s" hidden><span class="gd-btn__label">Step</span></button>
          <button type="button" class="gd-btn gd-btn--sm gd-btn--secondary eng-fullbtn" data-eng="full" aria-pressed="false" title="Full view (F)"><span class="gd-btn__label">Full view</span></button>
        </header>
        <div class="eng-main">
          <div class="eng-stage"><div class="eng-view"></div><div class="eng-hud mono" hidden></div>
            <div class="eng-floatbar" hidden><button type="button" class="gd-btn gd-btn--sm eng-play" data-eng="play"><span class="gd-btn__label">Play</span></button><button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-eng="full"><span class="gd-btn__label">Exit full view</span></button></div>
            <div class="eng-pad" hidden aria-label="Game keys">
              <div class="eng-pad__dir"><button type="button" data-key="ArrowUp" aria-label="Up">&#9650;</button><button type="button" data-key="ArrowLeft" aria-label="Left">&#9664;</button><button type="button" data-key="ArrowRight" aria-label="Right">&#9654;</button><button type="button" data-key="ArrowDown" aria-label="Down">&#9660;</button></div>
              <button type="button" class="eng-pad__act" data-key="Space">Space</button>
            </div></div>
          <p class="eng-status t-small"></p>
        </div>
        <aside class="eng-side">
          <section class="gd-card eng-guide"><div class="gd-card__body"></div></section>
          <div class="eng-tabs" role="tablist" aria-label="Panels"></div>
          <div class="eng-panes"><div class="eng-pane" data-pane="scene" role="tabpanel">
          <section class="gd-card"><h3 class="gd-card__title">Objects</h3><div class="gd-card__body">
            <div class="eng-add">${SHAPES.map((s) => `<button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-eng="add" data-s="${s}"><span class="gd-btn__label">${s[0].toUpperCase() + s.slice(1)}</span></button>`).join("")}</div>
            <ul class="eng-list"></ul>
            <div class="eng-row"><button type="button" class="link-btn" data-eng="example">${esc(kit?.example?.label || "Load the example game")}</button><button type="button" class="link-btn" data-eng="clear">Clear the scene</button></div>
            <div class="eng-row"><button type="button" class="link-btn" data-eng="export">Save scene file</button><button type="button" class="link-btn" data-eng="import">Open scene file</button><button type="button" class="link-btn" data-eng="tows">Save to workshop</button><button type="button" class="link-btn" data-eng="shot">Save picture</button><input type="file" accept=".json,application/json" hidden data-eng-file></div>
          </div></section>
          <section class="gd-card eng-insp"><h3 class="gd-card__title">Inspector</h3><div class="gd-card__body"></div></section>
          <section class="gd-card eng-ref"><h3 class="gd-card__title">Script reference</h3><div class="gd-card__body t-small">
            <p>A script runs every step (60 per second) while playing. You get:</p>
            <ul class="mono"><li>self.x, .y, .z, .rx…, .sx…, .vx…, .color</li><li>dt  seconds per step (1/60)</li><li>input.axis("x" | "y")  -1, 0 or 1</li><li>input.key("Space")  held</li><li>input.pressed("Space")  this step</li><li>world.find(name), world.all(prefix)</li><li>world.spawn({shape, x, y, ...})</li><li>world.destroy(obj), world.touching(a, b)</li><li>world.text = "shown on screen"</li><li>world.time, world.first, world.log(...)</li><li>world.random(min, max)</li><li>world.sound("correct" | "wrong" | "tap" | "complete" ...)</li></ul>
            <p>While playing, Pause stops time and Step moves it on by one step, so you can watch a script work.</p>
            <p>Velocity (vx, vy, vz) is added to position every step on its own.</p>
          </div></section>
          </div></div>
        </aside>
      </div>`;
    const $ = (s) => host.querySelector(s);
    cssRoot = $(".eng");
    eng.mount($(".eng-view"));
    // A kit's own toolbar: field tools that sit in the header next to the view switch.
    eng.toolbar = (html) => { const k = $(".eng-kitbar"); k.innerHTML = html; k.hidden = !html; return k; };

    let saveTimer = 0;
    const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => opt.save(eng.project), 700); };

    // A kit can bring its own guide (parts and numbers instead of scripting).
    const guideSteps = kit?.guide || GUIDE;
    function renderGuide() {
      const GUIDE = guideSteps;
      const i = GUIDE.findIndex((s) => !s.ok(G));
      const body = $(".eng-guide .gd-card__body");
      if (i === -1) {
        body.innerHTML = `<p class="t-heading">Engine basics done</p><p class="t-small">${kit ? esc(kit.next || "") : `Lessons for ${esc(opt.role)} come in the ${esc(opt.category.short)} stage, after the research for this category is done. Until then this is a free scene: build, script and play.`}</p>`;
        return;
      }
      const s = GUIDE[i];
      body.innerHTML = `<p class="t-small">Engine basics · step ${i + 1} of ${GUIDE.length}</p>
        <div class="gd-progress" role="progressbar" aria-valuenow="${Math.round((i / GUIDE.length) * 100)}" aria-valuemin="0" aria-valuemax="100"><div class="gd-progress__fill" style="width:${(i / GUIDE.length) * 100}%"></div></div>
        <p class="t-heading">${esc(s.t)}</p><p class="t-small">${esc(s.d)}</p>${s.code ? `<pre class="code mono eng-snip">${esc(s.code)}</pre>` : ""}`;
    }
    // Ticks a guide flag once, plays the step sound and saves.
    function flag(k) {
      if (G[k]) return;
      const GUIDE = guideSteps;
      const before = GUIDE.findIndex((s) => !s.ok(G));
      G[k] = true;
      const after = GUIDE.findIndex((s) => !s.ok(G));
      if (after !== before) { FX.sfx[after === -1 ? "complete" : "correct"]?.(); renderGuide(); }
      save();
    }
    eng.guideFlag = flag;

    function renderList() {
      const ul = $(".eng-list");
      ul.innerHTML = eng.project.entities.map((e) => `<li><button type="button" class="eng-item ${e.id === eng.sel ? "is-sel" : ""}" data-eng="pick" data-id="${e.id}" aria-pressed="${e.id === eng.sel}">
        <span class="eng-dot" style="background:${esc(e.color)}"></span><span class="mono">${esc(e.name)}</span><span class="t-small">${e.shape}${e.script.trim() ? " · script" : ""}</span></button></li>`).join("")
        || `<li class="t-small">Nothing yet.</li>`;
    }

    const field = (k, v, label = k) => `<label class="eng-field"><span>${label}</span><input class="mono" data-k="${k}" type="number" step="0.25" value="${+(+v).toFixed(3)}"></label>`;
    function renderInspector() {
      const body = $(".eng-insp .gd-card__body"), e = eng.get(eng.sel);
      if (!e) { body.innerHTML = `<p class="t-small">Pick an object in the view or the list to edit it.</p>`; return; }
      body.innerHTML = `
        <div class="eng-grid2"><label class="eng-field eng-field--wide"><span>Name</span><input class="mono" data-k="name" value="${esc(e.name)}" spellcheck="false"></label>
          <label class="eng-field"><span>Colour</span><input data-k="color" type="color" value="${esc(e.color)}"></label></div>
        <label class="eng-field"><span>Shape</span><select data-k="shape">${SHAPES.map((s) => `<option ${s === e.shape ? "selected" : ""}>${s}</option>`).join("")}</select></label>
        <p class="eng-label t-small">Position</p><div class="eng-grid3">${field("x", e.x)}${field("y", e.y)}${field("z", e.z)}</div>
        <p class="eng-label t-small">Rotation (degrees)</p><div class="eng-grid3">${field("rx", e.rx, "x")}${field("ry", e.ry, "y")}${field("rz", e.rz, "z")}</div>
        <p class="eng-label t-small">Size</p><div class="eng-grid3">${field("sx", e.sx, "x")}${field("sy", e.sy, "y")}${field("sz", e.sz, "z")}</div>
        <p class="eng-label t-small">Velocity (units per second)</p><div class="eng-grid3">${field("vx", e.vx, "x")}${field("vy", e.vy, "y")}${field("vz", e.vz, "z")}</div>
        <label class="eng-field"><span>Script</span><textarea class="mono eng-script" data-k="script" rows="6" spellcheck="false" placeholder="self.x += input.axis(&quot;x&quot;) * 5 * dt;">${esc(e.script)}</textarea></label>
        <div class="eng-row"><button type="button" class="link-btn" data-eng="dup">Duplicate</button><button type="button" class="link-btn eng-del" data-eng="del">Delete</button></div>`;
    }

    function renderBar() {
      host.querySelectorAll("[data-eng=mode]").forEach((b) => {
        const on = b.dataset.m === eng.project.mode;
        b.classList.toggle("gd-btn--secondary", !on); b.setAttribute("aria-pressed", on);
      });
      for (const p of host.querySelectorAll(".eng-play")) {
        p.querySelector(".gd-btn__label").textContent = eng.playing ? "Stop" : "Play";
        p.classList.toggle("gd-btn--danger", eng.playing);
      }
      host.querySelector(".eng").classList.toggle("is-playing", eng.playing);
      // On-screen game keys for touch screens while a scene plays.
      $(".eng-pad").hidden = !(eng.playing && coarse());
      const pz = $(".eng-pause"), sf = $(".eng-stepf");
      pz.hidden = !eng.playing; sf.hidden = !(eng.playing && eng.paused);
      pz.querySelector(".gd-btn__label").textContent = eng.paused ? "Resume" : "Pause";
      const u = $(".eng-undo"), r = $(".eng-redo");
      if (u) u.disabled = eng.playing || hist.past.length < 2;
      if (r) r.disabled = eng.playing || !hist.future.length;
    }
    function renderStatus() {
      const n = eng.project.entities.length;
      const s = eng.playing ? `${eng.paused ? "Paused" : "Playing"} · ${eng.time.toFixed(2)} s · ${n} object${n === 1 ? "" : "s"}` : `Editing · ${n} object${n === 1 ? "" : "s"} · ${coarse()
        ? (eng.project.mode === "3d" ? "drag to orbit, two fingers to pan, pinch to zoom" : "drag to move, drag empty space to pan, pinch to zoom")
        : (eng.project.mode === "3d" ? "drag to orbit, Shift + drag or two fingers to pan, wheel or pinch to zoom" : "drag to move, drag empty space to pan, wheel or pinch to zoom") + (eng.sel != null ? " · arrow keys nudge, Ctrl + D copies" : "")}`;
      const last = eng.logs[eng.logs.length - 1];
      $(".eng-status").innerHTML = `${esc(s)}${last ? ` · <span class="mono">${esc(last)}</span>` : ""}${err ? `<br><span class="err">${esc(err)}</span>` : info ? `<br><span>${esc(info)}</span>` : ""}`;
      info = "";
      const hud = $(".eng-hud");
      hud.hidden = !eng.hud; hud.textContent = eng.hud;
    }
    const all = () => { renderBar(); renderList(); renderInspector(); renderStatus(); renderGuide(); };

    eng.on("change", (why) => { renderList(); renderStatus(); if (why === "move") syncInspectorPos(); save(); });

    // Undo and redo: a snapshot of the objects after each change. A drag or a run of typing
    // in one box within 0.8 s is one step, so undo doesn't crawl back a pixel at a time.
    const hist = { past: [JSON.stringify(eng.project.entities)], future: [], why: "", at: 0, restoring: false };
    eng.on("change", (why) => {
      if (hist.restoring) return;
      const snap = JSON.stringify(eng.project.entities), now = Date.now();
      if (snap === hist.past[hist.past.length - 1]) return;
      if ((why === "move" || why === "edit") && why === hist.why && now - hist.at < 800 && hist.past.length > 1) hist.past[hist.past.length - 1] = snap;
      else { hist.past.push(snap); if (hist.past.length > 101) hist.past.shift(); }
      hist.future = []; hist.why = why; hist.at = now;
      renderBar();
    });
    function travel(back) {
      if (eng.playing || (back ? hist.past.length < 2 : !hist.future.length)) return;
      if (back) hist.future.push(hist.past.pop()); else hist.past.push(hist.future.pop());
      hist.restoring = true;
      const sel = eng.sel;
      eng.project.entities = JSON.parse(hist.past[hist.past.length - 1]);
      eng.select(eng.get(sel) ? sel : null);
      eng.dirty(true, "undo");
      hist.restoring = false; hist.why = "";
      all();
      FX.sfx.unselect?.();
    }
    eng.undo = () => travel(true);
    eng.redo = () => travel(false);
    eng.on("select", (id) => { renderList(); renderInspector(); if (id != null && eng.tabs.length > 1 && !eng.holdTab) showTab("scene"); });

    // Side tabs: the engine's own panel is "Objects"; a kit adds its own with eng.addTab.
    eng.tabs = [{ id: "scene", label: "Objects" }];
    function renderTabs() {
      const cur = eng.tabs.some((t) => t.id === eng.project.tab) ? eng.project.tab : eng.tabs[0].id;
      $(".eng-tabs").hidden = eng.tabs.length < 2;
      $(".eng-tabs").innerHTML = eng.tabs.map((t) => `<button type="button" class="eng-tab" role="tab" id="tab-${t.id}" aria-controls="pane-${t.id}" aria-selected="${t.id === cur}" tabindex="${t.id === cur ? 0 : -1}" data-tab="${t.id}">${esc(t.label)}</button>`).join("");
      for (const el of host.querySelectorAll(".eng-pane")) { el.id = `pane-${el.dataset.pane}`; el.setAttribute("aria-labelledby", `tab-${el.dataset.pane}`); el.hidden = el.dataset.pane !== cur; }
    }
    function showTab(id, focus) {
      if (eng.project.tab === id && !focus) return;
      eng.project.tab = id; renderTabs(); eng.emit("tab", id);
      if (focus) host.querySelector(`[data-tab="${id}"]`)?.focus();
    }
    eng.showTab = showTab;
    eng.addTab = (id, label, el, first) => {
      el.classList.add("eng-pane"); el.dataset.pane = id; el.setAttribute("role", "tabpanel");
      $(".eng-panes").appendChild(el);
      const at = first ? 0 : eng.tabs.findIndex((t) => t.id === "scene");
      eng.tabs.splice(at < 0 ? eng.tabs.length : at, 0, { id, label });
      if (first && !eng.project.tab) eng.project.tab = id;
      renderTabs();
    };
    $(".eng-tabs").addEventListener("click", (ev) => { const b = ev.target.closest("[data-tab]"); if (b) { showTab(b.dataset.tab); FX.sfx.tap?.(); } });
    $(".eng-tabs").addEventListener("keydown", (ev) => {
      const i = eng.tabs.findIndex((t) => t.id === eng.project.tab), n = eng.tabs.length;
      const j = ev.key === "ArrowRight" ? (i + 1) % n : ev.key === "ArrowLeft" ? (i - 1 + n) % n : ev.key === "Home" ? 0 : ev.key === "End" ? n - 1 : -1;
      if (j >= 0) { ev.preventDefault(); showTab(eng.tabs[j].id, true); }
    });
    renderTabs();
    eng.on("moved", () => flag("moved"));
    eng.on("orbit", () => { if (eng.project.mode === "3d" && G.moved) flag("orbited"); });
    eng.on("mode", () => { renderBar(); renderStatus(); });
    eng.on("play", () => { err = ""; renderBar(); renderStatus(); FX.sfx.tap?.(); });
    eng.on("stop", () => { renderBar(); renderList(); renderInspector(); renderStatus(); });
    eng.on("tick", () => {
      renderStatus();
      if (!G.playedMove && eng.input.held.size && eng.scripts.size) flag("playedMove");
    });
    eng.on("log", renderStatus);
    eng.on("error", (m) => { err = m; renderStatus(); FX.sfx.wrong?.(); });
    function syncInspectorPos() {
      const e = eng.get(eng.sel); if (!e) return;
      for (const k of ["x", "y"]) { const i = host.querySelector(`.eng-insp [data-k=${k}]`); if (i && document.activeElement !== i) i.value = e[k]; }
    }

    host.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-eng]");
      if (!b || b.tagName === "SELECT") return;
      const a = b.dataset.eng;
      if (a === "exit") { eng.stop(); clearTimeout(saveTimer); opt.save(eng.project); return opt.onExit(); }
      if (a === "mode") { eng.setMode(b.dataset.m); FX.sfx.select?.(); return; }
      if (a === "play") { eng.playing ? eng.stop() : eng.play(); b.blur(); return; }
      if (a === "full") { setFull(!isFull()); b.blur(); return; }
      if (a === "undo") return eng.undo();
      if (a === "redo") return eng.redo();
      if (a === "add") { if (eng.playing) eng.stop(); eng.add({ shape: b.dataset.s }); flag("added"); FX.sfx.select?.(); renderInspector(); return; }
      if (a === "pick") { eng.select(Number(b.dataset.id)); return; }
      if (a === "del") { eng.remove(eng.sel); FX.sfx.unselect?.(); return; }
      if (a === "dup") return duplicate();
      if (a === "pause") { eng.paused = !eng.paused; renderBar(); renderStatus(); b.blur(); return; }
      if (a === "stepf") { eng.stepOnce = true; b.blur(); return; }
      if (a === "export") return download(new Blob([JSON.stringify({ version: 1, mode: eng.project.mode, entities: eng.project.entities }, null, 2)], { type: "application/json" }), `${slugify(opt.role || "scene")}-scene.json`);
      if (a === "import") return $("[data-eng-file]").click();
      if (a === "tows") {
        if (!eng.project.entities.length) { err = "The scene is empty, so there's nothing to save."; return renderStatus(); }
        const body = JSON.stringify({ version: 1, mode: eng.project.mode, entities: eng.project.entities }, null, 2);
        return toWorkshop(body, { kind: "scene", ext: "json", name: `${opt.role || "My"} scene`, field: opt.category.id })
          .then(() => { err = ""; info = "Saved to the workshop."; renderStatus(); FX.sfx.correct?.(); })
          .catch((e) => { err = e.message; renderStatus(); });
      }
      if (a === "shot") {
        const v = eng.view; if (!v) return;
        v.draw(); // WebGL clears its buffer after showing, so read it in the same task as the draw.
        const cv = v.el.tagName === "CANVAS" ? v.el : v.el.querySelector("canvas");
        cv.toBlob((bl) => bl && download(bl, `${slugify(opt.role || "scene")}-${eng.project.mode}.png`));
        FX.sfx.tap?.(); return;
      }
      if (a === "example") {
        if (eng.project.entities.length && !confirm(`Replace this scene with ${kit?.example ? "the starting scene" : "the example game"}?`)) return;
        eng.stop();
        const ex = kit?.example ? { entities: kit.example.make().map(makeEntity) } : EXAMPLE(); eng.project.entities = ex.entities; eng.select(null); eng.dirty(true, "example"); all(); return;
      }
      if (a === "clear") { if (!eng.project.entities.length || !confirm("Remove every object from this scene?")) return; eng.stop(); eng.project.entities = []; eng.select(null); eng.dirty(true, "clear"); all(); }
    });
    function duplicate() {
      const e = eng.get(eng.sel); if (!e) return;
      const { id, name, ...rest } = e;
      const c = eng.add({ ...rest, x: e.x + 1 }); c.name = `${name}_copy`;
      renderList(); renderInspector(); FX.sfx.select?.();
    }
    function download(blob, name) {
      const a = document.createElement("a"), url = URL.createObjectURL(blob);
      a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    const slugify = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "scene";
    // A scene file is the objects list. Only known fields come back in, with fresh ids.
    function importScene(file) {
      if (!file) return;
      if (file.size > 5e6) { err = "That file is over 5 MB, too big for a scene."; return renderStatus(); }
      file.text().then((t) => {
        let data; try { data = JSON.parse(t); } catch { err = "That file isn't a scene file (it isn't JSON)."; return renderStatus(); }
        const list = Array.isArray(data) ? data : data?.entities;
        if (!Array.isArray(list)) { err = "That file has no objects list."; return renderStatus(); }
        if (eng.project.entities.length && !confirm("Replace this scene with the one in the file?")) return;
        eng.stop();
        eng.project.entities = list.filter((o) => o && typeof o === "object").slice(0, 2000).map((o) => {
          const p = { name: String(o.name || "").slice(0, 60), shape: SHAPES.includes(o.shape) ? o.shape : "box", color: /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : PALETTE[0], script: typeof o.script === "string" ? o.script : "" };
          for (const k of NUM) if (Number.isFinite(+o[k])) p[k] = +o[k];
          // A field part (a beam, a gear) keeps its numbers: plain values only.
          if (o.part && typeof o.part === "object" && typeof o.part.type === "string") p.part = Object.fromEntries(Object.entries(o.part).filter(([, v]) => typeof v === "string" || Number.isFinite(v)).slice(0, 20));
          if (typeof o.partOf === "string") p.partOf = o.partOf.slice(0, 60);
          return makeEntity(p);
        });
        if (data?.mode === "3d" || data?.mode === "2d") eng.setMode(data.mode);
        err = ""; eng.select(null); eng.dirty(true, "import"); all(); FX.sfx.select?.();
      });
    }
    host.addEventListener("change", (ev) => {
      if (ev.target.matches("[data-eng-file]")) { importScene(ev.target.files?.[0]); ev.target.value = ""; return; }
      if (ev.target.dataset.eng === "role") { opt.role = ev.target.value; opt.onRole(ev.target.value); renderGuide(); FX.sfx.select?.(); }
    });
    // Inspector edits apply as you type, without re-rendering, so the caret stays put.
    host.addEventListener("input", (ev) => {
      const k = ev.target.dataset.k, e = eng.get(eng.sel);
      if (!k || !e || !ev.target.closest(".eng-insp")) return;
      if (eng.playing) eng.stop();
      const v = ev.target.value;
      if (NUM.includes(k)) { if (v === "" || isNaN(+v)) return; e[k] = +v; if (k === "x" || k === "y") flag("moved"); }
      else e[k] = v;
      if (k === "script" && v.trim()) flag("scripted");
      if (k === "name" || k === "color" || k === "shape" || k === "script") renderList();
      eng.dirty(true, "edit");
    });
    host.addEventListener("keydown", (ev) => {
      if (ev.target.matches(".eng-script") && ev.key === "Tab" && !ev.shiftKey) {
        ev.preventDefault(); ev.target.setRangeText("  ", ev.target.selectionStart, ev.target.selectionEnd, "end");
        ev.target.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    // Full view: the stage fills the screen with a small floating bar. It also asks for real
    // full screen where the platform has it, and leaving real full screen leaves full view.
    const engEl = host.querySelector(".eng");
    const isFull = () => engEl.classList.contains("is-full");
    function setFull(on) {
      engEl.classList.toggle("is-full", on);
      document.documentElement.classList.toggle("eng-full-open", on);
      $(".eng-floatbar").hidden = !on;
      host.querySelectorAll(".eng-fullbtn").forEach((b) => b.setAttribute("aria-pressed", on));
      if (FULL.real() && FULL.on !== on) FULL.toggle(on);
      eng.need = true; FX.sfx.select?.();
    }
    const offFull = FULL.onChange((on) => { if (!on && isFull()) setFull(false); });
    // Touch game keys feed the same input as the keyboard.
    const pad = $(".eng-pad");
    const padKey = (ev, down) => {
      const b = ev.target.closest("[data-key]"); if (!b || !eng.playing) return;
      ev.preventDefault();
      const k = b.dataset.key;
      if (down) { if (!eng.input.held.has(k)) eng.input.fresh.add(k); eng.input.held.add(k); b.classList.add("is-down"); try { b.setPointerCapture(ev.pointerId); } catch {} }
      else { eng.input.held.delete(k); b.classList.remove("is-down"); }
    };
    pad.addEventListener("pointerdown", (ev) => padKey(ev, true));
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) pad.addEventListener(t, (ev) => padKey(ev, false));
    pad.addEventListener("contextmenu", (ev) => ev.preventDefault());

    // Game keys go to the scene only while playing and not while typing.
    const typing = (t) => t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT");
    const kd = (ev) => {
      if (!eng.playing && !typing(ev.target) && !ev.ctrlKey && !ev.metaKey && !ev.altKey && host.isConnected) {
        if (ev.key === "Escape" && isFull() && eng.sel == null) { ev.preventDefault(); return setFull(false); }
        if (ev.key === "f" || ev.key === "F") { ev.preventDefault(); return setFull(!isFull()); }
      }
      if (!eng.playing || typing(ev.target)) {
        if (!eng.playing && !typing(ev.target) && ev.key === "Delete" && eng.sel) { ev.preventDefault(); eng.remove(eng.sel); }
        if (!eng.playing && !typing(ev.target) && eng.sel != null && host.isConnected) {
          const e = eng.get(eng.sel), d = ev.shiftKey ? 1 : 0.25;
          const mv = { ArrowLeft: ["x", -d], ArrowRight: ["x", d], ArrowUp: [eng.project.mode === "3d" ? "z" : "y", eng.project.mode === "3d" ? -d : d], ArrowDown: [eng.project.mode === "3d" ? "z" : "y", eng.project.mode === "3d" ? d : -d] }[ev.key];
          if (e && mv && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.target.closest?.("[role=tablist]")) { ev.preventDefault(); e[mv[0]] = +(e[mv[0]] + mv[1]).toFixed(4); flag("moved"); syncInspectorPos(); eng.dirty(true, "move"); }
          if (ev.key === "Escape") eng.select(null);
          if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "d") { ev.preventDefault(); duplicate(); return; }
        }
        if (!eng.playing && !typing(ev.target) && (ev.ctrlKey || ev.metaKey) && !ev.altKey) {
          const k = ev.key.toLowerCase();
          if (k === "z" && !ev.shiftKey) { ev.preventDefault(); eng.undo(); }
          else if (k === "y" || (k === "z" && ev.shiftKey)) { ev.preventDefault(); eng.redo(); }
        }
        return;
      }
      if (ev.key === "Escape") return eng.stop();
      const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key === " " ? "Space" : ev.key;
      if (ev.key.startsWith("Arrow") || ev.key === " ") ev.preventDefault();
      if (!eng.input.held.has(k)) eng.input.fresh.add(k);
      eng.input.held.add(k);
    };
    const ku = (ev) => { if (!eng.playing) return; const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key === " " ? "Space" : ev.key; eng.input.held.delete(k); };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    const ro = new ResizeObserver(() => (eng.need = true));
    ro.observe($(".eng-view"));

    const loop = (now) => { if (!host.isConnected) return cleanup(); eng.frame(now); raf = requestAnimationFrame(loop); };
    function cleanup() {
      cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      offFull(); if (isFull()) setFull(false);
      eng.dispose();
    }
    eng.setMode(project.mode === "3d" ? "3d" : "2d").then(() => { all(); raf = requestAnimationFrame(loop); });
    eng.importScene = importScene;
    eng.makeEntity = makeEntity;
    kit?.mount?.(eng, host, opt);
    // A file opened from the workshop: scenes load here, other kinds go to the field's own opener.
    if (opt.open?.file) (opt.open.kind === "scene" ? importScene : eng.openFile)?.(opt.open.file, opt.open.kind);
    return eng;
  }

  // Puts a file in the workshop (see the Workshop note). Resolves to its card.
  async function toWorkshop(body, { kind, ext, name, field = "", note = "" }) {
    const r = await fetch(`/api/workshop?${new URLSearchParams({ kind, ext, name, field, note })}`, { method: "POST", body });
    const d = await r.json().catch(() => ({ error: "The server sent something unexpected." }));
    if (!r.ok || d.error) throw new Error(d.error || "Couldn't save to the workshop.");
    return d;
  }

  const Engine = { createEngine, mountUI, kits: {}, GUIDE, touching, toWorkshop };
  window.Engine = Engine;
})();
