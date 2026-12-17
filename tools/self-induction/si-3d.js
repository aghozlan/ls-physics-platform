/* =========================================================
   Self-induction — 3D labs (three.js, self-hosted)
   #sim3d-lamps    : two lamps, one behind a coil — the lamp that lights late
   #sim3d-solenoid : build a coil — N, length, radius, iron core → L = 4π×10⁻⁷ N²S/ℓ
   #sim3d-neon     : a 1.5 V cell lights an 80 V neon lamp — when the switch OPENS
   #sim3d-rl       : RL circuit and a dual-trace oscilloscope — growth and decay, τ = L/R
   Phones get a light renderer (pixel ratio ≤ 1.25, no antialias), labs start only when visible,
   and a lost WebGL context shows a "tap to restore" message instead of a frozen picture.
   ========================================================= */
import * as THREE from "../../assets/vendor/three.module.min.js";

const L = window.LSP;
const css = (n) => L.css(n);
const col = (n, d) => new THREE.Color(css(n) || d || "#888");
const visible = (el) => el && el.offsetParent !== null && el.clientWidth > 0;
const F = (v, d) => L.fmt(v, d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const chips = (el, items) => { el.innerHTML = items.filter(Boolean).map(([k, v, cls]) => `<span class="chip ${cls || ""}">${k} <b>${v}</b></span>`).join(""); };
const PI = Math.PI;
const TEAL = "#0891b2";
const RED = 0xd1453b, BLUE = 0x2f6fd6, GOLD = 0xffc23d, COPPER = 0xc8743a, NEON = 0xff6a1f;
const PHONE = (() => { try { return matchMedia("(max-width: 700px)").matches || (navigator.hardwareConcurrency || 8) <= 4; } catch (e) { return false; } })();
function webglOK() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

/* ---------------------------------------------------------------- shared helpers */
function textSprite(txt, color, size, bg) {
  const c = document.createElement("canvas"), x = c.getContext("2d"), FONT = "700 92px Atkinson Hyperlegible, system-ui, sans-serif";
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.renderOrder = 10;
  const paint = (t, cl) => {
    x.font = FONT; const W = Math.max(256, Math.ceil(x.measureText(t).width) + 90);
    if (c.width !== W) { c.width = W; c.height = 160; tex.dispose(); }
    x.clearRect(0, 0, c.width, 160);
    if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(6, 16, W - 12, 128, 40) : x.rect(6, 16, W - 12, 128); x.fill(); }
    x.font = FONT; x.fillStyle = cl; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, W / 2, 84);
    tex.needsUpdate = true; s.scale.set(size * W / 160, size, 1);
  };
  let cur = null;
  s.setText = (t2, c2) => { const k = t2 + "|" + (c2 || color); if (k === cur) return; cur = k; paint(t2, c2 || color); };
  s.setText(txt, color);
  return s;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function wire(scene, pts, mat) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.02);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, pts.length * 14), 0.05, 6, false), mat); scene.add(m);
  return curve;
}
/* golden dots that flow along a wire; speed > 0 follows the drawing direction */
function flow(scene, curve, n) {
  const mat = new THREE.MeshBasicMaterial({ color: GOLD }), geo = new THREE.SphereGeometry(0.075, 8, 6), dots = [];
  const len = curve.getLength();
  for (let k = 0; k < n; k++) { const d = new THREE.Mesh(geo, mat); d.userData.u = k / n; dots.push(d); scene.add(d); }
  return (dt, speed) => {
    const on = Math.abs(speed) > 0.02;
    dots.forEach((d) => { d.visible = on; if (!on) return; d.userData.u = ((d.userData.u + speed * dt / len) % 1 + 1) % 1; d.position.copy(curve.getPointAt(d.userData.u)); d.position.y += 0.03; });
  };
}
function orbit(camera, dom, target, state) {
  let down = null;
  const apply = () => {
    const { r, yaw, pitch } = state;
    camera.position.set(target.x + r * Math.cos(pitch) * Math.sin(yaw), target.y + r * Math.sin(pitch), target.z + r * Math.cos(pitch) * Math.cos(yaw));
    camera.lookAt(target);
  };
  dom.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || state.lock) return; down = [e.clientX, e.clientY, state.yaw, state.pitch]; });
  window.addEventListener("pointermove", (e) => { if (!down || state.lock) { if (state.lock) down = null; return; } state.yaw = down[2] - (e.clientX - down[0]) * 0.008; state.pitch = clamp(down[3] + (e.clientY - down[1]) * 0.006, -0.3, 1.45); apply(); });
  window.addEventListener("pointerup", () => (down = null));
  apply(); return apply;
}
function base(root, camState, target, ratio) {
  const host = root.querySelector(".stage");
  const renderer = new THREE.WebGLRenderer({ antialias: !PHONE, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(PHONE ? 1.25 : 2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "pan-y";
  const cvs = renderer.domElement;
  cvs.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (host.querySelector(".lost")) return;
    const m = document.createElement("button"); m.className = "btn lost"; m.type = "button"; m.textContent = "The 3D view was paused by your phone · tap to restore";
    m.style.cssText = "position:absolute;inset:auto 12px 12px 12px;z-index:5"; host.style.position = "relative"; host.appendChild(m);
    m.addEventListener("click", () => location.reload());
  }, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 2, 0.1, 300);
  if (host.clientWidth < 560) camState.r *= 1.35;
  const applyCam = orbit(camera, cvs, target, camState);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8090a0, 1.25));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(6, 12, 8); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffd9c0, 0.5); rim.position.set(-8, 4, -6); scene.add(rim);
  const rr = ratio || [0.5, 0.82];
  const size = () => { const w = host.clientWidth, h = Math.round(w * (w < 560 ? rr[1] : rr[0])); host.style.height = h + "px"; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(host); size();
  root.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", () => { const v = JSON.parse(b.dataset.cam); [camState.r, camState.yaw, camState.pitch] = v; if (host.clientWidth < 560) camState.r *= 1.35; applyCam(); }));
  return { renderer, scene, camera, applyCam, host };
}
function hudPlot(hud) {
  let hg = null;
  const size = () => { hg = L.canvas(hud, +hud.dataset.aspect); };
  size(); new ResizeObserver(() => size()).observe(hud.parentElement);
  return function (traces, win, tNow, note) {
    if (!hg) return; const ctx = hg.ctx, W = hg.w, H = hg.h, c = { muted: css("--muted"), grid: css("--grid") };
    ctx.clearRect(0, 0, W, H);
    const l = 8, r = W - 8, rows = traces.length, rh = (H - 8) / rows;
    traces.forEach((tr, k) => {
      const t0 = rh * k + 6, b0 = t0 + rh - 10, mid = tr.pos ? b0 - 2 : (t0 + b0) / 2, A = (tr.pos ? (b0 - t0 - 14) : (b0 - t0) / 2) / (tr.max || 1);
      ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(l, mid); ctx.lineTo(r, mid); ctx.stroke();
      if (tr.level !== undefined) { const y = mid - tr.level * A; ctx.setLineDash([5, 4]); ctx.strokeStyle = tr.levelColor || c.muted; ctx.beginPath(); ctx.moveTo(l, y); ctx.lineTo(r, y); ctx.stroke(); ctx.setLineDash([]); if (tr.levelLabel) { ctx.fillStyle = tr.levelColor || c.muted; ctx.font = "11px Atkinson Hyperlegible, system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText(tr.levelLabel, r - 4, y - 2); } }
      ctx.strokeStyle = tr.color; ctx.lineWidth = 2.4; ctx.beginPath(); let first = true;
      const X = tr.x0 !== undefined ? (t) => l + (t - tr.x0) / (tr.x1 - tr.x0) * (r - l) : (t) => r - (tNow - t) / win * (r - l);
      tr.data.forEach(([t, v]) => { const x = X(t); if (x < l - 1 || x > r + 1) return; const y = mid - clamp(v, -tr.max * 1.05, tr.max * 1.05) * A; first ? ctx.moveTo(x, y) : ctx.lineTo(x, y); first = false; });
      ctx.stroke();
      ctx.fillStyle = tr.color; ctx.font = "700 12px Atkinson Hyperlegible, system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(tr.label, l + 4, t0);
    });
    if (note && W > 420) { ctx.fillStyle = c.muted; ctx.font = "12px Atkinson Hyperlegible, system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "top"; ctx.fillText(note, r - 4, 6); }
  };
}
const copperMat = () => new THREE.MeshStandardMaterial({ color: COPPER, metalness: 0.75, roughness: 0.32, emissive: 0x000000 });
const wireMat = () => new THREE.MeshStandardMaterial({ color: 0x3a414d, roughness: 0.6 });
function board(scene, w, d, y) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), new THREE.MeshStandardMaterial({ color: 0xa98a63, roughness: 0.85 })); b.position.y = y; scene.add(b); return b;
}
function bulb(scene, p, glow) {
  const g = new THREE.Group(); g.position.copy(p); scene.add(g);
  const base0 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.45, 20), new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.8, roughness: 0.3 })); base0.position.y = 0.22; g.add(base0);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: glow || GOLD, emissiveIntensity: 0, transparent: true, opacity: 0.85, roughness: 0.1 })); glass.position.y = 0.88; g.add(glass);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), new THREE.MeshBasicMaterial({ color: glow || GOLD, transparent: true, opacity: 0, depthWrite: false })); halo.position.y = 0.88; g.add(halo);
  const light = new THREE.PointLight(glow || GOLD, 0, 6); light.position.y = 0.9; g.add(light);
  g.set = (p0) => { const q = clamp(p0, 0, 1.4); glass.material.emissiveIntensity = 2.6 * q; halo.material.opacity = 0.25 * Math.min(1, q); halo.scale.setScalar(0.8 + 0.45 * q); light.intensity = 5 * q; };
  return g;
}
/* a coil along x, centred at c, with turns, radius rad, length len; returns {group, setTurns, core} */
function coilAt(scene, c, rad, len, turns) {
  const g = new THREE.Group(); g.position.copy(c); scene.add(g);
  const copper = copperMat(); let mesh = null;
  const build = (n) => {
    if (mesh) { g.remove(mesh); mesh.geometry.dispose(); }
    class H extends THREE.Curve { getPoint(t) { return V(-len / 2 + len * t, rad * Math.cos(t * n * 2 * PI), rad * Math.sin(t * n * 2 * PI)); } }
    mesh = new THREE.Mesh(new THREE.TubeGeometry(new H(), Math.min(1600, n * 36), 0.055, 6, false), copper); g.add(mesh);
  };
  const former = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.92, rad * 0.92, len + 0.25, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  former.rotation.z = PI / 2; g.add(former);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.62, rad * 0.62, len + 0.9, 28), new THREE.MeshStandardMaterial({ color: 0x8c949e, metalness: 0.85, roughness: 0.35 }));
  core.rotation.z = PI / 2; g.add(core);
  build(turns);
  return { group: g, build, core, copper, ends: [V(c.x - len / 2, c.y, c.z), V(c.x + len / 2, c.y, c.z)] };
}
function switchK(scene, p, rotY) {
  const g = new THREE.Group(); g.position.copy(p); g.rotation.y = rotY || 0; scene.add(g);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: 0x2e3440, roughness: 0.6 })); g.add(pad);
  const post = (x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8, roughness: 0.3 })); m.position.set(x, 0.2, 0); g.add(m); };
  post(-0.6); post(0.6);
  const arm = new THREE.Group(); arm.position.set(-0.6, 0.32, 0); g.add(arm);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 0.14), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8, roughness: 0.3 })); bar.position.x = 0.62; arm.add(bar);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: 0x111111 })); knob.position.x = 1.2; arm.add(knob);
  const lab = textSprite("K", "#ffffff", 0.42, "rgba(46,52,64,.85)"); lab.position.set(0, 0.75, 0); g.add(lab);
  let ang = 0.6, want = 0.6;
  return { group: g, set: (closed) => (want = closed ? 0 : 0.75), tick: (dt) => { ang += (want - ang) * Math.min(1, dt * 14); arm.rotation.z = ang; }, a: g.localToWorld.bind(g) };
}
function cell(scene, p, label, big) {
  const g = new THREE.Group(); g.position.copy(p); scene.add(g);
  const s = big ? 1.5 : 1;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * s, 0.38 * s, 1.7 * s, 28), new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.3, roughness: 0.45 })); body.rotation.z = PI / 2; g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.385 * s, 0.385 * s, 0.6 * s, 28), new THREE.MeshStandardMaterial({ color: 0xe0a526, metalness: 0.4, roughness: 0.4 })); band.rotation.z = PI / 2; band.position.x = 0.45 * s; g.add(band);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.12 * s, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.9, roughness: 0.2 })); tip.rotation.z = PI / 2; tip.position.x = 0.92 * s; g.add(tip);
  const t = textSprite(label, "#ffffff", 0.36 * s, "rgba(31,41,55,.9)"); t.position.set(0, 0.75 * s, 0); g.add(t);
  return g;
}
function resistorBox(scene, p, label, color) {
  const g = new THREE.Group(); g.position.copy(p); scene.add(g);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.4, 18), new THREE.MeshStandardMaterial({ color: color || 0xd9c7a3, roughness: 0.5 })); b.rotation.z = PI / 2; g.add(b);
  [-0.35, -0.12, 0.1].forEach((x, k) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 18), new THREE.MeshStandardMaterial({ color: [0x8b4513, 0x111111, 0xd1453b][k] })); r.rotation.z = PI / 2; r.position.x = x; g.add(r); });
  const t = textSprite(label, "#ffffff", 0.36, "rgba(46,52,64,.85)"); t.position.set(0, 0.62, 0); g.add(t);
  return g;
}
function loop(root, fn) {
  let last = 0;
  const f = (ts) => {
    if (!visible(root)) { last = 0; return requestAnimationFrame(f); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; fn(dt); requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

/* ================================================= 1. Two lamps: the lamp behind the coil lights late */
function lampsLab(root) {
  const cam = { r: 15, yaw: 0.35, pitch: 0.62 };
  const ctx = base(root, cam, V(0, -0.6, 0));
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  board(scene, 17, 9, -1.15);
  const wm = wireMat(), Y = -0.95;
  cell(scene, V(-6.2, -0.55, 0), "E = 6 V", true).rotation.y = PI / 2;
  const K = switchK(scene, V(-6.2, -0.95, -2.6), PI / 2);
  const coil = coilAt(scene, V(-0.8, -0.1, -2.2), 0.62, 2.6, 16);
  const rh = resistorBox(scene, V(-0.8, -0.65, 2.2), "R' = r");
  const L1 = bulb(scene, V(3.6, Y, -2.2)), L2 = bulb(scene, V(3.6, Y, 2.2));
  const l1 = textSprite("L₁", css("--ink") || "#222", 0.5); l1.position.set(3.6, 1.35, -2.2); scene.add(l1);
  const l2 = textSprite("L₂", css("--ink") || "#222", 0.5); l2.position.set(3.6, 1.35, 2.2); scene.add(l2);
  // trunk: battery (+) → K → node A ; node B → battery (−)
  const trunkA = wire(scene, [V(-6.2, Y, -1.3), V(-6.2, Y, -2.0), V(-6.2, Y, -3.4), V(-5.4, Y, -3.9), V(-3.6, Y, -3.9), V(-3.6, Y, -2.2)], wm);
  const trunkB = wire(scene, [V(6.0, Y, 0), V(6.0, Y, 3.9), V(-6.2, Y, 3.9), V(-6.2, Y, 1.3)], wm);
  const br1 = wire(scene, [V(-3.6, Y, -2.2), V(-2.4, Y, -2.2), V(-2.1, -0.4, -2.2), V(0.5, -0.4, -2.2), V(0.8, Y, -2.2), V(3.6, Y, -2.2), V(6.0, Y, -2.2), V(6.0, Y, 0)], wm);
  const br2 = wire(scene, [V(-3.6, Y, -2.2), V(-3.6, Y, 2.2), V(-1.6, Y, 2.2), V(0.0, Y, 2.2), V(3.6, Y, 2.2), V(6.0, Y, 2.2), V(6.0, Y, 0)], wm);
  const fA = flow(scene, trunkA, 10), fB = flow(scene, trunkB, 14), f1 = flow(scene, br1, 14), f2 = flow(scene, br2, 14);
  const E = 6, RL = 20, r = 5, Rp = 5, Inom = E / (RL + r);
  const P = { L: 0.3 }; let core = true, closed = false, slow = 1, i1 = 0, i2 = 0, t = 0, hist = [];
  coil.core.visible = core;
  L.bindRange(root, "L", (v) => (P.L = v));
  const Leff = () => P.L * (core ? 10 : 1);
  const kb = root.querySelector('[data-act="k"]');
  kb.addEventListener("click", () => { closed = !closed; K.set(closed); kb.textContent = closed ? "Open K" : "Close K"; });
  root.querySelector('[data-act="core"]').addEventListener("click", (e) => { core = !core; coil.core.visible = core; e.target.textContent = core ? "Remove the iron core" : "Insert the iron core"; });
  root.querySelector('[data-act="slow"]').addEventListener("click", (e) => { slow = slow === 1 ? 0.1 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion ×10" : "🐇 Real speed"; });
  loop(root, (dtR) => {
    const dt = dtR * slow; t += dt; K.tick(dtR);
    const Lv = Leff();
    if (closed) { const I = E / (RL + r), ta = Lv / (RL + r); i1 = I + (i1 - I) * Math.exp(-dt / ta); i2 = E / (RL + Rp); }
    else { const ta = Lv / (RL + r + RL + Rp); i1 = i1 * Math.exp(-dt / ta); i2 = -i1; }
    L1.set((i1 / Inom) ** 2); L2.set((i2 / Inom) ** 2);
    const sp = 9 / Inom;
    fA(dtR, (closed ? i1 + i2 : 0) * sp * 0.5); fB(dtR, (closed ? i1 + i2 : 0) * sp * 0.5); f1(dtR, i1 * sp); f2(dtR, i2 * sp);
    coil.copper.emissive.setHex(GOLD); coil.copper.emissiveIntensity = 0.5 * Math.abs(i1) / Inom;
    hist.push([t, i1 * 1000, i2 * 1000]); const win = 3 * (slow === 1 ? 1 : 0.1); while (hist.length && hist[0][0] < t - win) hist.shift();
    renderer.render(scene, camera);
    hud([{ data: hist.map((h) => [h[0], h[1]]), color: css("--chap"), label: "i₁ in L₁ and the coil (mA)", max: Inom * 1000 * 1.1 }, { data: hist.map((h) => [h[0], h[2]]), color: TEAL, label: "i₂ in L₂ and R' (mA)", max: Inom * 1000 * 1.1 }], win, t, slow === 1 ? "last 3 s" : "last 0.3 s (slowed ×10)");
    const ta = Lv / (RL + r) * 1000;
    chips(out, [["K", closed ? "closed" : "open"], ["L =", F(Lv, 2) + " H" + (core ? " (iron core)" : " (air)")], ["τ = L/(R_lamp + r) =", F(ta, 1) + " ms"],
      ["i₁ =", F(i1 * 1000, 0) + " mA"], ["i₂ =", F(i2 * 1000, 0) + " mA", i2 < -1e-3 ? "bad" : ""],
      !closed && Math.abs(i1) > 1e-3 ? ["after opening:", "the coil keeps the current going — it now flows BACKWARDS through L₂", "bad"] : null]);
  });
}

/* ================================================= 2. Build a coil: L = 4π×10⁻⁷ N² S / ℓ */
function solenoidLab(root) {
  const cam = { r: 11.5, yaw: 0.6, pitch: 0.35 };
  const ctx = base(root, cam, V(0, 0, 0));
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout");
  board(scene, 16, 7, -2.6);
  const g = new THREE.Group(); scene.add(g);
  const copper = copperMat(); let helix = null, former = null;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32), new THREE.MeshStandardMaterial({ color: 0x8c949e, metalness: 0.85, roughness: 0.35 })); core.rotation.z = PI / 2; g.add(core);
  const lines = new THREE.Group(); g.add(lines);
  const lmat = new THREE.MeshStandardMaterial({ color: col("--chap", "#c2410c"), emissive: col("--chap", "#c2410c"), emissiveIntensity: 0.4 });
  const P = { N: 500, l: 40, R: 2, i: 1 }; let iron = false, dirty = true, phase = 0;
  const SC = 0.2;          // 1 cm = 0.2 units
  const build = () => {
    const len = P.l * SC, rad = P.R * SC * 1.6, loops = clamp(Math.round(P.N / 25), 6, 80);
    if (helix) { g.remove(helix); helix.geometry.dispose(); }
    class H extends THREE.Curve { getPoint(t) { return V(-len / 2 + len * t, rad * Math.cos(t * loops * 2 * PI), rad * Math.sin(t * loops * 2 * PI)); } }
    helix = new THREE.Mesh(new THREE.TubeGeometry(new H(), Math.min(2400, loops * 40), 0.05, 6, false), copper); g.add(helix);
    if (former) { g.remove(former); former.geometry.dispose(); }
    former = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.93, rad * 0.93, len + 0.2, 36, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
    former.rotation.z = PI / 2; g.add(former);
    core.scale.set(rad * 0.7, len + 1.2, rad * 0.7); core.visible = iron;
    while (lines.children.length) { const c = lines.children.pop(); c.geometry.dispose(); }
    const B = 4e-7 * PI * P.N / (P.l / 100) * P.i * (iron ? 300 : 1);
    const n = clamp(Math.round(Math.sqrt(B / 4e-4) * 3), 1, 36);
    for (let k = 0; k < n; k++) {
      const a = k * 2.399, rr = rad * 0.72 * Math.sqrt((k + 0.5) / n);
      const y = rr * Math.cos(a), z = rr * Math.sin(a), ext = len / 2 + 1.6;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2 * ext, 6), lmat); m.rotation.z = PI / 2; m.position.set(0, y, z); lines.add(m);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 10), lmat); cone.rotation.z = -PI / 2; cone.position.set(0, y, z); cone.userData.y = y; cone.userData.z = z; lines.add(cone);
    }
    lines.userData.len = len;
    dirty = false;
  };
  ["N", "l", "R", "i"].forEach((k) => L.bindRange(root, k, (v) => { P[k] = v; dirty = true; }));
  root.querySelector('[data-act="core"]').addEventListener("click", (e) => { iron = !iron; dirty = true; e.target.textContent = iron ? "Remove the iron core" : "Insert an iron core"; });
  loop(root, (dt) => {
    if (dirty) build();
    phase = (phase + dt * 0.6) % 1;
    const len = lines.userData.len || 4;
    lines.children.forEach((m) => { if (m.geometry.type === "ConeGeometry") m.position.x = -len / 2 - 1.2 + (len + 2.4) * ((phase + (m.userData.y + m.userData.z) * 0.13 + 2) % 1); });
    renderer.render(scene, camera);
    const S = PI * (P.R / 100) ** 2, l = P.l / 100, Lair = 4e-7 * PI * P.N * P.N * S / l, Lv = Lair * (iron ? 300 : 1);
    const B = 4e-7 * PI * P.N / l * P.i * (iron ? 300 : 1), phi = Lv * P.i;
    chips(out, [["S = πR² =", F(S * 1e4, 2) + " cm²"], ["n = N/ℓ =", F(P.N / l, 0) + " turns/m"], ["B =", F(B * 1000, 2) + " mT"],
      ["L =", (Lv < 0.1 ? F(Lv * 1000, 2) + " mH" : F(Lv, 2) + " H"), "good"], ["own flux Φ = L i =", F(phi * 1000, 2) + " mWb"], ["energy ½ L i² =", F(0.5 * Lv * P.i * P.i * 1000, 2) + " mJ"],
      iron ? ["iron core:", "L multiplied by ≈ 300 (an order of size, it depends on the iron)", ""] : null]);
  });
}

/* ================================================= 3. The 1.5 V cell and the neon lamp */
function neonLab(root) {
  const cam = { r: 13.5, yaw: -0.25, pitch: 0.55 };
  const ctx = base(root, cam, V(0, -0.4, 0));
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  board(scene, 15, 8, -1.15);
  const wm = wireMat(), Y = -0.95;
  cell(scene, V(-4.8, -0.6, 0), "1.5 V").rotation.y = PI / 2;
  const K = switchK(scene, V(-4.8, -0.95, -2.6), PI / 2);
  const coil = coilAt(scene, V(1.2, -0.1, -2.4), 0.7, 3.0, 18);
  const coilLab = textSprite("coil  L , r = 10 Ω", css("--ink") || "#222", 0.38); coilLab.position.set(1.2, 1.2, -2.4); scene.add(coilLab);
  // neon lamp in parallel with the coil (in front)
  const ng = new THREE.Group(); ng.position.set(1.2, -0.35, 0.6); scene.add(ng);
  const glass = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.32, 0.9, 6, 16) : new THREE.CylinderGeometry(0.32, 0.32, 1.4, 16), new THREE.MeshStandardMaterial({ color: 0xfff1e6, transparent: true, opacity: 0.45, roughness: 0.05, emissive: NEON, emissiveIntensity: 0 }));
  glass.rotation.z = PI / 2; ng.add(glass);
  const elA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.8 })); elA.position.set(-0.24, 0.05, 0); ng.add(elA);
  const elB = elA.clone(); elB.position.set(0.24, -0.05, 0); ng.add(elB);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), new THREE.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0, depthWrite: false })); ng.add(halo);
  const nl = new THREE.PointLight(NEON, 0, 8); ng.add(nl);
  const boom = textSprite("⚡ FLASH", "#ffffff", 0.7, "rgba(234,88,12,.92)"); boom.position.set(1.2, 2.4, 1.4); boom.visible = false; scene.add(boom); const boomS = boom.scale.clone();
  const neonTxt = textSprite("neon lamp · lights above 80 V", css("--muted") || "#666", 0.32); neonTxt.position.set(1.2, 0.45, 0.6); scene.add(neonTxt);
  // diode (optional) in parallel with the coil, behind
  const dg = new THREE.Group(); dg.position.set(1.2, -0.75, 1.9); scene.add(dg);
  const dbody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 16), new THREE.MeshStandardMaterial({ color: 0x222222 })); dbody.rotation.z = PI / 2; dg.add(dbody);
  const dband = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xdddddd })); dband.rotation.z = PI / 2; dband.position.x = -0.3; dg.add(dband);
  const dTxt = textSprite("diode", css("--ink") || "#222", 0.32); dTxt.position.set(0, 0.6, 0); dg.add(dTxt);
  const cA = coil.ends[0], cB = coil.ends[1];
  const main = wire(scene, [V(-4.8, Y, -1.3), V(-4.8, Y, -2.0), V(-4.8, Y, -3.4), V(-3.9, Y, -3.4), V(-2.0, Y, -2.4), V(cA.x - 0.2, Y, -2.4), V(cA.x, cA.y, -2.4)], wm);
  const ret = wire(scene, [V(cB.x, cB.y, -2.4), V(cB.x + 0.3, Y, -2.4), V(4.6, Y, -2.4), V(4.6, Y, 3.2), V(-4.8, Y, 3.2), V(-4.8, Y, 1.3)], wm);
  wire(scene, [V(-0.6, Y, -2.4), V(-0.6, Y, 0.6), V(0.55, -0.35, 0.6)], wm); wire(scene, [V(1.85, -0.35, 0.6), V(3.0, Y, 0.6), V(3.0, Y, -2.4)], wm);
  const dW1 = wire(scene, [V(-0.6, Y, 0.6), V(-0.6, Y, 1.9), V(0.8, -0.75, 1.9)], wm), dW2 = wire(scene, [V(1.6, -0.75, 1.9), V(3.0, Y, 1.9), V(3.0, Y, 0.6)], wm);
  const fMain = flow(scene, main, 10), fRet = flow(scene, ret, 16);
  const dLoop = new THREE.CatmullRomCurve3([V(3.0, Y, -2.4), V(3.0, Y, 1.9), V(1.6, -0.75, 1.9), V(0.8, -0.75, 1.9), V(-0.6, Y, 1.9), V(-0.6, Y, -2.4), V(1.2, -0.2, -2.4), V(3.0, Y, -2.4)], false);
  const fD = flow(scene, dLoop, 10);
  const E = 1.5, r = 10, I0 = E / r, VS = 80;
  const P = { L: 0.5, dt: 0.5 }; let closed = false, diode = false, i = 0, ev = null, flash = 0, peak = 0;
  L.bindRange(root, "L", (v) => (P.L = v)); L.bindRange(root, "dt", (v) => (P.dt = v));
  const showDiode = (on) => { dg.visible = on; scene.children.forEach((o) => { if (o.userData.diodeWire) o.visible = on; }); };
  const kb = root.querySelector('[data-act="k"]');
  const event = (kind) => {
    const Lv = P.L, d = P.dt / 1000, pts = [];
    if (kind === "close") {
      const ta = Lv / r, tmax = 5 * ta;
      for (let k = 0; k <= 120; k++) { const t = -0.15 * tmax + 1.15 * tmax * k / 120, ii = t < 0 ? 0 : I0 * (1 - Math.exp(-t / ta)), e = t < 0 ? 0 : -E * Math.exp(-t / ta); pts.push([t * 1000, ii * 1000, Math.abs(e)]); }
      peak = E; ev = { kind, pts, x0: -0.15 * tmax * 1000, x1: tmax * 1000, emax: Math.max(100, E) };
    } else if (diode) {
      const ta = Lv / r, tmax = 5 * ta, i0 = i;
      for (let k = 0; k <= 120; k++) { const t = -0.15 * tmax + 1.15 * tmax * k / 120, ii = t < 0 ? i0 : i0 * Math.exp(-t / ta), e = t < 0 ? 0 : r * ii + 0.7; pts.push([t * 1000, ii * 1000, e]); }
      peak = r * i0 + 0.7; ev = { kind: "diode", pts, x0: -0.15 * tmax * 1000, x1: tmax * 1000, emax: 100 };
    } else {
      const i0 = i; const e = Lv * i0 / d; peak = e;
      for (let k = 0; k <= 160; k++) { const t = -d + 4 * d * k / 160, ii = t < 0 ? i0 : t < d ? i0 * (1 - t / d) : 0, ee = t >= 0 && t < d ? e : 0; pts.push([t * 1000, ii * 1000, ee]); }
      ev = { kind, pts, x0: -P.dt, x1: 3 * P.dt, emax: Math.max(100, e * 1.1) };
      if (e >= VS && i0 > 1e-3) flash = 1;
    }
  };
  kb.addEventListener("click", () => { closed = !closed; K.set(closed); kb.textContent = closed ? "Open K" : "Close K"; event(closed ? "close" : "open"); });
  root.querySelector('[data-act="diode"]').addEventListener("click", (e) => { diode = !diode; showDiode(diode); e.target.textContent = diode ? "Remove the diode" : "Add a diode across the coil"; });
  // mark diode wires
  scene.children.forEach((o) => { if (o.isMesh && o.geometry && o.geometry.type === "TubeGeometry" && (o.geometry.parameters.path === dW1 || o.geometry.parameters.path === dW2)) o.userData.diodeWire = true; });
  showDiode(false);
  loop(root, (dt) => {
    K.tick(dt);
    const Lv = P.L;
    if (closed) i = I0 + (i - I0) * Math.exp(-dt * 0.25 / (Lv / r));            // shown 4× slower than real so you see it rise
    else if (diode) i = i * Math.exp(-dt * 0.25 / (Lv / r));
    else i = Math.max(0, i - dt * 3 * I0);                                        // the real drop takes P.dt ms; drawn over ~0.3 s
    const sp = 8 / I0;
    fMain(dt, closed ? i * sp : 0); fRet(dt, closed ? i * sp : 0); fD(dt, !closed && diode ? i * sp : 0);
    coil.copper.emissive.setHex(GOLD); coil.copper.emissiveIntensity = 0.45 * i / I0;
    flash = Math.max(0, flash - dt * 0.9);
    boom.visible = flash > 0.05; boom.material.opacity = Math.min(1, flash * 3); boom.scale.copy(boomS).multiplyScalar(0.9 + 0.3 * flash);
    const q = flash > 0 ? Math.min(1, flash * 1.6) : 0;
    glass.material.emissiveIntensity = 6 * q; glass.material.opacity = 0.45 + 0.5 * q; halo.material.opacity = 0.65 * q; nl.intensity = 20 * q; halo.scale.setScalar(0.7 + 0.6 * q);
    renderer.render(scene, camera);
    if (ev) hud([{ data: ev.pts.map((p) => [p[0], p[1]]), x0: ev.x0, x1: ev.x1, color: css("--chap"), label: "i (mA)", max: I0 * 1000 * 1.15, pos: true },
      { data: ev.pts.map((p) => [p[0], p[2]]), x0: ev.x0, x1: ev.x1, color: TEAL, label: "|e| = L |di/dt| (V)", max: ev.emax, pos: true, level: VS, levelLabel: "neon lights: 80 V", levelColor: "#d1453b" }],
      1, 0, ev.kind === "close" ? "closing K · the whole rise, 5τ" : ev.kind === "diode" ? "opening K with the diode · 5τ" : `opening K · current cut in ${F(P.dt, 2)} ms`);
    else hud([{ data: [], x0: 0, x1: 1, color: css("--chap"), label: "i (mA) — close K, then open it", max: 1, pos: true }, { data: [], x0: 0, x1: 1, color: TEAL, label: "|e| = L |di/dt| (V)", max: 1, pos: true }], 1, 0, "");
    const ecut = Lv * I0 / (P.dt / 1000);
    chips(out, [["K", closed ? "closed" : "open"], ["I₀ = E/r =", F(I0 * 1000, 0) + " mA"], ["stored ½ L I₀² =", F(0.5 * Lv * I0 * I0 * 1000, 2) + " mJ"],
      ["if cut in " + F(P.dt, 2) + " ms: |e| = L I₀/Δt =", F(ecut, 0) + " V", ecut >= VS ? "good" : "bad"],
      ev ? ["last event: peak", F(peak, peak < 10 ? 2 : 0) + " V → " + (peak >= VS ? "FLASH ⚡" : "no flash"), peak >= VS ? "good" : ""] : null,
      diode ? ["diode:", "the current fades through the diode, the voltage stays below 1 V — no spark (relays use this)", ""] : null]);
  });
}

/* ================================================= 4. RL circuit + oscilloscope */
function rlLab(root) {
  const cam = { r: 16, yaw: 0.2, pitch: 0.5 };
  const ctx = base(root, cam, V(0, 0.2, -1.2));
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  board(scene, 18, 9, -1.15);
  const wm = wireMat(), Y = -0.95;
  const gen = new THREE.Group(); gen.position.set(-6.4, -0.3, 0); scene.add(gen);
  gen.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.6), new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.5 })));
  const gT = textSprite("E", "#ffffff", 0.6); gT.position.set(0, 0.2, 0.82); gen.add(gT);
  // two-way switch: common at (-3.6, -2.6); position 1 towards the generator, position 2 short-circuits the generator
  const sw = new THREE.Group(); sw.position.set(-3.6, -0.95, -2.6); scene.add(sw);
  sw.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.6), new THREE.MeshStandardMaterial({ color: 0x2e3440 })));
  const pin = (x, z, t) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8, roughness: 0.3 })); m.position.set(x, 0.2, z); sw.add(m); if (t) { const s = textSprite(t, "#ffffff", 0.34, "rgba(46,52,64,.85)"); s.position.set(x, 0.75, z); sw.add(s); } };
  pin(0.7, 0, "K"); pin(-0.7, -0.5, "1"); pin(-0.7, 0.5, "2");
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.12), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8, roughness: 0.3 })); arm.geometry.translate(-0.72, 0, 0);
  const armG = new THREE.Group(); armG.position.set(0.7, 0.33, 0); armG.add(arm); sw.add(armG);
  const res = resistorBox(scene, V(0.2, -0.65, -2.6), "R"); void res;
  const coil = coilAt(scene, V(3.4, -0.1, 0), 0.62, 2.6, 16); coil.group.rotation.y = PI / 2;
  const cTxt = textSprite("coil (L, r)", css("--ink") || "#222", 0.38); cTxt.position.set(4.6, 1.2, 0); scene.add(cTxt);
  // oscilloscope
  const sc = new THREE.Group(); sc.position.set(-0.4, 1.5, -5.4); sc.rotation.x = -0.05; scene.add(sc);
  sc.add(new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.4, 1.6), new THREE.MeshStandardMaterial({ color: 0xd9dde3, roughness: 0.55 })));
  const scr = document.createElement("canvas"); scr.width = 640; scr.height = 400; const sx = scr.getContext("2d");
  const stex = new THREE.CanvasTexture(scr); stex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.25), new THREE.MeshBasicMaterial({ map: stex })); face.position.set(-0.55, 0.15, 0.81); sc.add(face);
  for (let k = 0; k < 6; k++) { const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x333333 })); kn.rotation.x = PI / 2; kn.position.set(1.85 + (k % 2) * 0.42, 0.9 - Math.floor(k / 2) * 0.62, 0.84); sc.add(kn); }
  // wires: generator (+) → 1 ; K common → R → coil → back to generator (−) ; 2 → generator (−) side (short path)
  const w1 = wire(scene, [V(-6.4, Y, -0.8), V(-6.4, Y, -3.1), V(-4.3, Y, -3.1)], wm);
  const wK = wire(scene, [V(-2.9, Y, -2.6), V(-0.5, Y, -2.6)], wm);
  const wR = wire(scene, [V(0.9, Y, -2.6), V(3.4, Y, -2.6), V(3.4, -0.1, -1.3)], wm);
  const wC = wire(scene, [V(3.4, -0.1, 1.3), V(3.4, Y, 2.1), V(-6.4, Y, 2.1), V(-6.4, Y, 0.8)], wm);
  const w2 = wire(scene, [V(-4.3, Y, -2.1), V(-5.2, Y, -1.6), V(-5.2, Y, 2.1)], wm);
  const helixPath = new THREE.CatmullRomCurve3([V(3.4, -0.1, -1.3), V(3.4, 0.5, 0), V(3.4, -0.1, 1.3)]);
  const fl = [flow(scene, w1, 6), flow(scene, wK, 6), flow(scene, wR, 8), flow(scene, helixPath, 8), flow(scene, wC, 14), flow(scene, w2, 8)];
  const P = { E: 6, R: 50, L: 0.3, r: 10 }; let pos = 0, i = 0, t = 0, sweep = [], showTau = false, sweepStart = 0, mode = "grow", iStart = 0;
  ["E", "R", "L", "r"].forEach((k) => L.bindRange(root, k, (v) => { P[k] = v; }));
  const tau = () => P.L / (P.R + P.r), I0 = () => P.E / (P.R + P.r);
  const tb = () => { const s = 8 * tau() / 10 * 1000, steps = [0.5, 1, 2, 5, 10, 20, 50, 100]; return steps.find((x) => x >= s) || 100; };  // ms/div, 10 div
  const setPos = (p) => { pos = p; armG.rotation.y = p === 1 ? -0.36 : p === 2 ? 0.36 : 0; mode = p === 1 ? "grow" : "decay"; sweep = []; sweepStart = t; iStart = i; };
  root.querySelector('[data-act="k1"]').addEventListener("click", () => setPos(1));
  root.querySelector('[data-act="k2"]').addEventListener("click", () => setPos(2));
  root.querySelector('[data-act="tau"]').addEventListener("click", (e) => { showTau = !showTau; e.target.classList.toggle("on", showTau); });
  armG.rotation.y = 0;
  function paintScreen(ms) {
    const W = 640, H = 400; sx.fillStyle = "#0b1a14"; sx.fillRect(0, 0, W, H);
    sx.strokeStyle = "rgba(120,255,190,.18)"; sx.lineWidth = 1;
    for (let k = 0; k <= 10; k++) { sx.beginPath(); sx.moveTo(20 + k * 60, 20); sx.lineTo(20 + k * 60, 380); sx.stroke(); }
    for (let k = 0; k <= 6; k++) { sx.beginPath(); sx.moveTo(20, 20 + k * 60); sx.lineTo(620, 20 + k * 60); sx.stroke(); }
    const vdiv = [0.5, 1, 2, 5].find((x) => x * 5.5 >= P.E) || 5;
    const X = (tm) => 20 + tm / (ms * 10) * 600, Yv = (v) => 380 - v / vdiv * 60;
    const tr = (k, color) => { sx.strokeStyle = color; sx.lineWidth = 3; sx.shadowColor = color; sx.shadowBlur = 8; sx.beginPath(); sweep.forEach((p, j) => { const x = X(p[0]), y = Yv(p[k]); j ? sx.lineTo(x, y) : sx.moveTo(x, y); }); sx.stroke(); sx.shadowBlur = 0; };
    tr(2, "#7dd3fc"); tr(1, "#fde047");
    if (showTau && sweep.length > 4) {
      const ta = tau() * 1000, Iu = I0() * P.R;
      sx.setLineDash([8, 6]); sx.strokeStyle = "#f97316"; sx.lineWidth = 2;
      if (mode === "grow") { sx.beginPath(); sx.moveTo(X(0), Yv(0)); sx.lineTo(X(ta), Yv(Iu)); sx.stroke(); sx.beginPath(); sx.moveTo(X(0), Yv(0.63 * Iu)); sx.lineTo(X(ta), Yv(0.63 * Iu)); sx.lineTo(X(ta), Yv(0)); sx.stroke(); }
      else { sx.beginPath(); sx.moveTo(X(0), Yv(iStart * P.R)); sx.lineTo(X(ta), Yv(0)); sx.stroke(); sx.beginPath(); sx.moveTo(X(0), Yv(0.37 * iStart * P.R)); sx.lineTo(X(ta), Yv(0.37 * iStart * P.R)); sx.lineTo(X(ta), Yv(0)); sx.stroke(); }
      sx.setLineDash([]); sx.fillStyle = "#f97316"; sx.font = "700 26px sans-serif"; sx.fillText("τ", X(ta) - 6, 372);
    }
    sx.font = "700 20px sans-serif"; sx.fillStyle = "#fde047"; sx.fillText("Y1: u_R = R i", 30, 44); sx.fillStyle = "#7dd3fc"; sx.fillText("Y2: u_coil", 200, 44);
    sx.fillStyle = "rgba(200,255,230,.8)"; sx.fillText(`${ms} ms/div · ${vdiv} V/div`, 400, 44);
    stex.needsUpdate = true;
  }
  loop(root, (dtR) => {
    const ms = tb(), Tsweep = ms * 10 / 1000, rate = Tsweep / 2.2;                     // one sweep ≈ 2.2 s on screen
    const dt = dtR * rate; t += dt;
    const ta = tau();
    if (pos === 1) i = I0() + (i - I0()) * Math.exp(-dt / ta);
    else if (pos === 2) i = i * Math.exp(-dt / ta);
    const tm = (t - sweepStart) * 1000;
    if (pos && tm <= ms * 10) { const uR = P.R * i, ucoil = pos === 1 ? P.E - uR : -uR; sweep.push([tm, uR, ucoil]); }
    armG.rotation.y += ((pos === 1 ? -0.36 : pos === 2 ? 0.36 : 0) - armG.rotation.y) * Math.min(1, dtR * 12);
    const sp = 9 * i / Math.max(1e-6, I0());
    fl[0](dtR, pos === 1 ? sp : 0); fl[1](dtR, sp); fl[2](dtR, sp); fl[3](dtR, sp); fl[4](dtR, sp); fl[5](dtR, pos === 2 ? -sp : 0);
    coil.copper.emissive.setHex(GOLD); coil.copper.emissiveIntensity = 0.45 * i / Math.max(1e-6, I0());
    paintScreen(ms);
    renderer.render(scene, camera);
    hud([{ data: sweep.map((p) => [p[0], p[1]]), x0: 0, x1: ms * 10, color: css("--chap"), label: "u_R = R i (V) — image of the current", max: Math.max(P.E, 1) * 1.05, pos: true, level: showTau ? (mode === "grow" ? 0.63 * I0() * P.R : 0.37 * iStart * P.R) : undefined, levelLabel: mode === "grow" ? "63 % of R I₀" : "37 % of R I₀", levelColor: "#f97316" },
      { data: sweep.map((p) => [p[0], p[2]]), x0: 0, x1: ms * 10, color: TEAL, label: "u_coil (V)", max: Math.max(P.E, 1) * 1.05 }], 1, 0, `${ms} ms per division`);
    chips(out, [["K in position", pos ? String(pos) + (pos === 1 ? " · current grows" : " · current decays") : "— (press 1)"], ["I₀ = E/(R + r) =", F(I0() * 1000, 1) + " mA"],
      ["τ = L/(R + r) =", F(ta * 1000, 2) + " ms", "good"], ["5τ =", F(5 * ta * 1000, 1) + " ms (≈ steady)"], ["i now =", (i < 1e-5 ? "0" : F(i * 1000, 1)) + " mA"], ["energy ½ L i² =", (i < 1e-5 ? "0" : F(0.5 * P.L * i * i * 1000, 2)) + " mJ"]]);
  });
}

const LABS = [["sim3d-lamps", lampsLab], ["sim3d-solenoid", solenoidLab], ["sim3d-neon", neonLab], ["sim3d-rl", rlLab]];
const started = {};
function start() {
  LABS.forEach(([id, fn]) => {
    const el = document.getElementById(id);
    if (!el || started[id] || !visible(el)) return;
    started[id] = true;
    if (!webglOK()) { el.querySelector(".stage").innerHTML = '<p class="muted" style="padding:20px">3D is not available on this device.</p>'; return; }
    try { fn(el); } catch (e) { console.error(id, e); el.querySelector(".stage").innerHTML = '<p class="muted" style="padding:20px">3D could not start on this device. <button class="btn small" type="button" onclick="location.reload()">Try again</button></p>'; }
  });
}
window.addEventListener("lsp-open", () => setTimeout(start, 40));
window.addEventListener("lsp-panel", () => setTimeout(start, 40));
if (document.readyState !== "loading") setTimeout(start, 60); else document.addEventListener("DOMContentLoaded", () => setTimeout(start, 60));
