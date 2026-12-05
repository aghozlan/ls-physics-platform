/* =========================================================
   Mechanical Oscillations — 3D labs (three.js, self-hosted)
   #sim3d-lab : horizontal elastic pendulum on an air track
   #sim3d-car : car suspension over a speed bump (damping in real life)
   #sim3d-two : a block between two springs (k = k1 + k2)
   #sim3d-vert: the vertical spring (equilibrium elongation, weight and tension)
   ========================================================= */
import * as THREE from "../../assets/vendor/three.module.min.js";

const L = window.LSP;
const css = (n) => L.css(n);
const col = (n) => new THREE.Color(css(n) || "#888");
const visible = (el) => el && el.offsetParent !== null && el.clientWidth > 0;
const F = (v, d) => L.fmt(v, d);
const chips = (el, items) => { el.innerHTML = items.map(([k, v, cls]) => `<span class="chip ${cls || ""}">${k} <b>${v}</b></span>`).join(""); };

function webglOK() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

/* helix geometry of unit length along +x (scaled each frame) */
function helix(turns, R, r, seg) {
  class H extends THREE.Curve { getPoint(t) { const a = t * turns * 2 * Math.PI; return new THREE.Vector3(t, R * Math.cos(a), R * Math.sin(a)); } }
  return new THREE.TubeGeometry(new H(), seg || 400, r, 8, false);
}
function helixY(turns, R, r) {
  class H extends THREE.Curve { getPoint(t) { const a = t * turns * 2 * Math.PI; return new THREE.Vector3(R * Math.cos(a), t, R * Math.sin(a)); } }
  return new THREE.TubeGeometry(new H(), 200, r, 6, false);
}
function textSprite(txt, color, size) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
  x.font = "700 64px Atkinson Hyperlegible, system-ui, sans-serif"; x.fillStyle = color; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, 128, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  s.scale.set(size * 2, size, 1); return s;
}
function rulerTexture(color) {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 128; const x = c.getContext("2d");
  x.fillStyle = "#f6f2e8"; x.fillRect(0, 0, 2048, 128); x.strokeStyle = "#333"; x.fillStyle = "#222"; x.font = "600 34px Atkinson Hyperlegible, sans-serif"; x.textAlign = "center";
  for (let cm = -20; cm <= 20; cm++) { const px = 1024 + cm * 50; x.lineWidth = cm % 5 ? 2 : 4; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, cm % 5 ? 36 : 60); x.stroke(); if (cm % 5 === 0 && cm) x.fillText(cm + " cm", px, 100); }
  for (let mm = -200; mm <= 200; mm += 5) { const px = 1024 + mm * 5; x.lineWidth = 1; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 16); x.stroke(); }
  x.fillStyle = color; x.font = "700 30px sans-serif"; x.fillText("O", 1024, 70);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

/* simple orbit for mouse; on touch only buttons, so the page keeps scrolling */
function orbit(camera, dom, target, state) {
  let down = null;
  const apply = () => {
    const { r, yaw, pitch } = state;
    camera.position.set(target.x + r * Math.cos(pitch) * Math.sin(yaw), target.y + r * Math.sin(pitch), target.z + r * Math.cos(pitch) * Math.cos(yaw));
    camera.lookAt(target);
  };
  dom.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || state.lock) return; down = [e.clientX, e.clientY, state.yaw, state.pitch]; });
  window.addEventListener("pointermove", (e) => { if (!down) return; state.yaw = down[2] - (e.clientX - down[0]) * 0.008; state.pitch = Math.max(0.05, Math.min(1.35, down[3] + (e.clientY - down[1]) * 0.006)); apply(); });
  window.addEventListener("pointerup", () => (down = null));
  dom.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.altKey && !e.shiftKey) return; e.preventDefault(); state.r = Math.max(6, Math.min(30, state.r * (1 + Math.sign(e.deltaY) * 0.08))); apply(); }, { passive: false });
  apply(); return apply;
}

/* ================================================= 1. air-track lab */
function lab(root) {
  const host = root.querySelector(".stage"), hud = root.querySelector("canvas.hud"), out = root.querySelector(".readout");
  let hg = null;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "pan-y";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 2, 0.1, 100);
  const target = new THREE.Vector3(-0.6, 0.1, 0), cam = { r: 10.5, yaw: 0.5, pitch: 0.36 };
  const applyCam = orbit(camera, renderer.domElement, target, cam);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 6, bottom: -6 }); scene.add(sun);
  // table
  const table = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x9c7a55, roughness: 0.8 }));
  table.position.y = -0.9; table.receiveShadow = true; scene.add(table);
  // air track (aluminium beam with holes impression)
  const alu = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.75, roughness: 0.32 });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 1.0), alu); beam.position.set(0.5, -0.45, 0); beam.castShadow = beam.receiveShadow = true; scene.add(beam);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x555b66 });
  for (let i = -60; i <= 70; i += 2.4) for (const z of [-0.25, 0.25]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), holeMat); h.rotation.x = -Math.PI / 2; h.position.set(i / 10, -0.199, z); scene.add(h); }
  for (const xx of [-6, 7]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.8), alu); leg.position.set(xx, -0.75, 0); scene.add(leg); }
  // ruler on the front face
  const S = 20; // scene units per metre (1 unit = 5 cm)
  const ruler = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.62), new THREE.MeshBasicMaterial({ map: rulerTexture(css("--chap") || "#1d3557") }));
  ruler.position.set(0, -0.45, 0.505); scene.add(ruler);
  // support (left)
  const SUP = -5.4;
  const support = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 1.1), new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.5 }));
  support.position.set(SUP - 0.2, 0.6, 0); support.castShadow = true; scene.add(support);
  // spring
  const springMat = new THREE.MeshStandardMaterial({ color: 0xe3e7ee, metalness: 0.35, roughness: 0.3 });
  const spring = new THREE.Mesh(helix(14, 0.22, 0.04), springMat); spring.position.set(SUP, 0.35, 0); spring.castShadow = true; scene.add(spring);
  // glider (aerotrack cart)
  const gl = new THREE.Group();
  const gmat = new THREE.MeshStandardMaterial({ color: col("--chap"), roughness: 0.35, metalness: 0.2 });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.2), gmat); shell.position.y = 0.35; shell.castShadow = true; gl.add(shell);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.9), new THREE.MeshStandardMaterial({ color: 0xffffff })); fin.position.set(0, 0.95, 0); gl.add(fin);
  const gdot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); gdot.position.set(0, 0.35, 0.61); gl.add(gdot);
  const lbl = textSprite("G", "#ffffff", 0.35); lbl.position.set(0, 0.62, 0.62); gl.add(lbl);
  gl.position.y = -0.2; scene.add(gl);
  const HALF = 0.8, L0 = -HALF - SUP; // natural length from support to glider face when x = 0
  // arrows
  const vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1.6, 0), 1, col("--ok"), 0.3, 0.2); scene.add(vArrow);
  const fArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0.35, 0), 1, col("--accent"), 0.3, 0.2); scene.add(fArrow);
  const vTxt = textSprite("v", css("--ok") || "#1f7a4d", 0.42), fTxt = textSprite("T", css("--accent") || "#c2611b", 0.42); scene.add(vTxt); scene.add(fTxt);
  // amplitude markers
  const mk = (c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 1.25), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55 })); m.position.y = 0.25; scene.add(m); return m; };
  const mPlus = mk(0xc2611b), mMinus = mk(0xc2611b);

  // physics state (SI); scene: 1 unit = 10 cm
  const P = { m: 0.25, k: 25, h: 0, v0: 0 }; let s = { x: 0.04, v: 0, t: 0, x0: 0.04, v0: 0 }, run = false, hist = [], Xamp = 0.04, slow = 1, dragging = false;
  const H = energyHud(hud);
  const fresh = (x, v) => { s = { x, v, t: 0, x0: x, v0: v }; hist = []; Xamp = phaseOf(x, v, Math.sqrt(P.k / P.m)).Xm; };
  ["m", "k", "h"].forEach((n) => L.bindRange(root, n, (v) => { P[n] = v; if (s.t === 0) fresh(s.x0, s.v0); if (!run) drawHud(); }));
  if (root.querySelector('input[name="v0"]')) L.bindRange(root, "v0", (v) => { P.v0 = v; if (!run && s.t === 0) fresh(s.x0, v); drawHud(); });
  const playB = root.querySelector('[data-act="play"]');
  const setRun = (r) => { run = r; playB.textContent = r ? "❚❚ Pause" : "▶ Release"; };
  playB.addEventListener("click", () => setRun(!run));
  root.querySelector('[data-act="launch"]').addEventListener("click", () => { fresh(0, 0.4); setRun(true); });
  root.querySelector('[data-act="reset"]').addEventListener("click", () => { fresh(0.04, P.v0); setRun(false); });
  root.querySelector('[data-act="slow"]').addEventListener("click", (e) => { slow = slow === 1 ? 0.25 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion" : "🐇 Real speed"; });
  root.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", () => {
    const v = { "3d": [10.5, 0.5, 0.36], front: [10, 0, 0.1], top: [10, 0, 1.3] }[b.dataset.cam]; [cam.r, cam.yaw, cam.pitch] = v; applyCam();
  }));
  // drag the glider (mouse or finger) to choose the initial elongation
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.0);
  const pick = (e) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); };
  renderer.domElement.addEventListener("pointerdown", (e) => {
    pick(e); if (ray.intersectObject(shell).length) { dragging = true; cam.lock = true; setRun(false); renderer.domElement.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  renderer.domElement.addEventListener("touchstart", (e) => { const t0 = e.touches[0]; pick(t0); if (ray.intersectObject(shell).length) e.preventDefault(); }, { passive: false });
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (!dragging) { pick(e); renderer.domElement.style.cursor = ray.intersectObject(shell).length ? "grab" : (e.pointerType === "mouse" ? "move" : ""); return; }
    pick(e); const p = new THREE.Vector3(); ray.ray.intersectPlane(plane, p);
    if (p) fresh(Math.max(-0.08, Math.min(0.08, p.x / S)), P.v0);
  });
  const endDrag = () => { if (dragging) { dragging = false; cam.lock = false; if (Math.abs(s.x) > 0.003 || Math.abs(s.v) > 0.01) setRun(true); } };
  renderer.domElement.addEventListener("pointerup", endDrag); renderer.domElement.addEventListener("pointercancel", endDrag);

  function hudSize() { H.size(); }
  function drawHud() {
    const KE = 0.5 * P.m * s.v * s.v, EP = 0.5 * P.k * s.x * s.x, w0 = Math.sqrt(P.k / P.m), crit = 2 * Math.sqrt(P.k * P.m), ic = phaseOf(s.x0, s.v0, w0);
    const ph = P.h === 0 && ic.Xm > 1e-4 ? { Xm: ic.Xm, phi: ic.phi, theta: w0 * s.t + ic.phi } : null;
    H.draw([["KE", KE, css("--ok")], ["EPE", EP, css("--accent")], ["ME", KE + EP, css("--chap")]], [[hist, css("--chap")]], s.t, 0.09, ph ? "rotating vector  ·  x(t) live" : "x(t) live", ph);
    chips(out, [["x₀ =", F(s.x0 * 100, 2) + " cm"], ["v₀ =", F(s.v0, 2) + " m/s"], ["X<sub>m</sub> =", F(ic.Xm * 100, 2) + " cm"], ["φ =", phiText(ic.phi), "good"],
      ["ω₀ =", F(w0, 2) + " rad/s"], ["T₀ = 2π√(m/k) =", F(2 * Math.PI / w0, 3) + " s", "good"], ["x =", F(s.x * 100, 2) + " cm"],
      ["mode:", P.h === 0 ? "undamped (ideal)" : P.h < crit ? "pseudo-periodic" : "aperiodic"], ic.Xm > 0.095 ? ["⚠", "amplitude too large for the track: lower v₀", "bad"] : null].filter(Boolean));
  }
  function size() {
    const w = host.clientWidth, h = Math.round(w * (w < 560 ? 0.75 : 0.46)); renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px"; camera.aspect = w / h; camera.updateProjectionMatrix(); hudSize(); drawHud();
  }
  let last = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!visible(host)) { last = 0; return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    if (run && !dragging) {
      const n = Math.ceil(dt * slow / 0.002) || 1, h = dt * slow / n;
      for (let i = 0; i < n; i++) { const a = (-P.k * s.x - P.h * s.v) / P.m; s.v += a * h; s.x += s.v * h; s.t += h; }
      if (Math.abs(s.x) > 0.095) { s.x = Math.sign(s.x) * 0.095; s.v = 0; }
      hist.push([s.t, s.x]); if (hist.length > 1500) hist.shift();
    }
    const X = s.x * S;
    gl.position.x = X; spring.scale.x = (L0 + X); fin.material.color.set(0xffffff);
    gmat.color.copy(col("--chap"));
    const sp = Math.abs(s.v), fv = P.k * Math.abs(s.x);
    vArrow.visible = vTxt.visible = sp > 0.02; if (vArrow.visible) { vArrow.position.set(X, 1.6, 0); vArrow.setDirection(new THREE.Vector3(Math.sign(s.v), 0, 0)); vArrow.setLength(0.4 + sp * 6, 0.3, 0.2); vTxt.position.set(X + Math.sign(s.v) * (0.7 + sp * 6), 1.9, 0); }
    fArrow.visible = fTxt.visible = fv > 0.05; if (fArrow.visible) { fArrow.position.set(X, 0.15, 0.7); fArrow.setDirection(new THREE.Vector3(-Math.sign(s.x), 0, 0)); fArrow.setLength(0.4 + fv * 0.9, 0.3, 0.2); fTxt.position.set(X - Math.sign(s.x) * (0.7 + fv * 0.9), 0.45, 0.7); }
    const showM = P.h === 0 && Xamp > 0.003; mPlus.visible = mMinus.visible = showM; mPlus.position.x = Xamp * S; mMinus.position.x = -Xamp * S;
    renderer.render(scene, camera); drawHud();
  }
  new ResizeObserver(() => size()).observe(host);
  size(); requestAnimationFrame(frame);
}

/* ================================================= 2. car suspension over a bump */
function car(root) {
  const host = root.querySelector(".stage"), hud = root.querySelector("canvas.hud"), out = root.querySelector(".readout");
  let hg = null;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.shadowMap.enabled = true;
  host.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "pan-y";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 2, 0.1, 200);
  const target = new THREE.Vector3(0, 0.9, 0), cam = { r: 11, yaw: 0.9, pitch: 0.18 };
  const applyCam = orbit(camera, renderer.domElement, target, cam);
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x667766, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-5, 10, 6); sun.castShadow = true; scene.add(sun);
  // road (moving texture of dashes) + grass
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshStandardMaterial({ color: 0x7aa36a })); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.01; grass.receiveShadow = true; scene.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 3.4), new THREE.MeshStandardMaterial({ color: 0x3d4148, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; scene.add(road);
  const dashes = []; for (let i = 0; i < 16; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff })); d.rotation.x = -Math.PI / 2; d.position.set(-40 + i * 5, 0.005, 0); scene.add(d); dashes.push(d); }
  // speed bump: profile y = H sin²(π u / Lb) for 0<u<Lb
  const BH = 0.1, BL = 0.6;
  const bumpGeo = new THREE.BoxGeometry(BL, BH, 3.2); const bump = new THREE.Mesh(bumpGeo, new THREE.MeshStandardMaterial({ color: 0xf2c94c })); bump.position.y = BH / 2; scene.add(bump);
  // car
  const WB = 2.6, carG = new THREE.Group(); scene.add(carG);
  const paint = new THREE.MeshStandardMaterial({ color: 0xc2611b, metalness: 0.5, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.6, 1.7), paint); body.castShadow = true; carG.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 1.5), new THREE.MeshStandardMaterial({ color: 0x9ec7e8, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.85 }));
  cabin.position.set(-0.2, 0.55, 0); body.add(cabin);
  const tyre = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.9 }), rim = new THREE.MeshStandardMaterial({ color: 0xcfd3da, metalness: 0.8, roughness: 0.3 });
  const wheels = [], springs = [];
  const springMat = new THREE.MeshStandardMaterial({ color: 0x2f80ed, metalness: 0.6, roughness: 0.3 });
  for (const [ax, z] of [[WB / 2, 0.85], [WB / 2, -0.85], [-WB / 2, 0.85], [-WB / 2, -0.85]]) {
    const w = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 24), tyre); t.rotation.x = Math.PI / 2; w.add(t);
    const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 16), rim); r2.rotation.x = Math.PI / 2; w.add(r2);
    w.position.set(ax, 0.36, z); t.castShadow = true; scene.add(w); wheels.push(w);
    const sp = new THREE.Mesh(helixY(6, 0.11, 0.025), springMat); sp.position.set(ax, 0.36, z * 0.72); scene.add(sp); springs.push(sp);
  }
  const ride = textSprite("", "#fff", 0.6);
  // physics: two quarter-cars (front / rear), each mass M on spring k + damper h
  const M = 400, P = { k: 16000, h: 2000, v: 4 }; let st, roadX, run = false, hist = [];
  const crit = () => 2 * Math.sqrt(P.k * M);
  ["k", "h", "v"].forEach((n) => L.bindRange(root, n, (v) => { P[n] = v; label(); }));
  function label() { const z = P.h / crit(); const o = root.querySelector(".damp-note"); if (o) o.textContent = z < 0.15 ? "worn shock absorber: the car keeps bouncing" : z < 0.6 ? "under-damped: a few bounces" : z < 1.3 ? "close to critical damping: comfortable, back fast" : "over-damped: stiff, slow to come back"; }
  function reset() { st = [{ y: 0, v: 0 }, { y: 0, v: 0 }]; roadX = 0; hist = []; }
  const D = 6, uOf = (ax, rx) => ax - (D - rx);
  const bumpH = (u) => (u > 0 && u < BL ? BH * Math.sin(Math.PI * u / BL) ** 2 : 0);
  root.querySelector('[data-act="go"]').addEventListener("click", () => { reset(); run = true; });
  root.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", () => { const v = { side: [11, 0, 0.12], "3d": [11, 0.9, 0.18], wheel: [6, 0.2, 0.05] }[b.dataset.cam]; [cam.r, cam.yaw, cam.pitch] = v; applyCam(); }));
  function hudSize() { hg = L.canvas(hud, +hud.dataset.aspect); }
  function drawHud() {
    if (!hg) return; const ctx = hg.ctx, W = hg.w, H = hg.h; ctx.clearRect(0, 0, W, H);
    const l = 44, r = W - 8, t = 8, b = H - 18, span = 5, Y = (y) => (t + b) / 2 - y / 0.16 * (b - t) / 2, X = (tt) => l + tt / span * (r - l);
    ctx.strokeStyle = css("--grid"); ctx.beginPath(); ctx.moveTo(l, Y(0)); ctx.lineTo(r, Y(0)); ctx.moveTo(l, t); ctx.lineTo(l, b); ctx.stroke();
    ctx.fillStyle = css("--muted"); ctx.font = "12px sans-serif"; ctx.fillText("body height at the front axle (cm)", l + 6, t + 10);
    ctx.textAlign = "right"; [-10, 0, 10].forEach((cm) => ctx.fillText(cm, l - 4, Y(cm / 100) + 4)); ctx.textAlign = "left";
    ctx.strokeStyle = css("--chap"); ctx.lineWidth = 2.4; ctx.beginPath(); hist.forEach(([tt, y], i) => (i ? ctx.lineTo(X(tt), Y(y)) : ctx.moveTo(X(tt), Y(y)))); ctx.stroke();
    const z = P.h / crit(), T0 = 2 * Math.PI * Math.sqrt(M / P.k), peak = hist.reduce((a, p) => Math.max(a, Math.abs(p[1])), 0);
    chips(out, [["T₀ = 2π√(M/k) =", F(T0, 2) + " s"], ["h / h_critical =", F(z, 2), z > 0.6 && z < 1.3 ? "good" : ""], ["largest body movement =", F(peak * 100, 1) + " cm"]]);
  }
  function size() {
    const w = host.clientWidth, h = Math.round(w * (w < 560 ? 0.7 : 0.42)); renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px"; camera.aspect = w / h; camera.updateProjectionMatrix(); hudSize(); drawHud();
  }
  let last = 0, simT = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!visible(host)) { last = 0; return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    const axles = [WB / 2, -WB / 2], yw = [0, 0];
    if (run) {
      const n = Math.ceil(dt / 0.001), h = dt / n;
      for (let i = 0; i < n; i++) {
        roadX += P.v * h; simT += h;
        axles.forEach((ax, j) => {
          const u = uOf(ax, roadX), y0 = bumpH(u), y1 = bumpH(u + P.v * 1e-3), vw = (y1 - y0) / 1e-3;
          const a = (-P.k * (st[j].y - y0) - P.h * (st[j].v - vw)) / M; st[j].v += a * h; st[j].y += st[j].v * h; yw[j] = y0;
        });
      }
      hist.push([hist.length ? hist[hist.length - 1][0] + dt : 0, st[0].y]);
      if (roadX > 16) run = false;
    } else if (st) axles.forEach((ax, j) => (yw[j] = bumpH(uOf(ax, roadX))));
    // place bump relative to the car (car stays, road moves)
    bump.position.x = D - roadX + BL / 2; bump.visible = Math.abs(bump.position.x) < 30;
    dashes.forEach((d, i) => { d.position.x = ((-40 + i * 5 - (roadX || 0) * 1) % 80 + 120) % 80 - 40; });
    const yF = st ? st[0].y : 0, yR = st ? st[1].y : 0, ex = 2.2; // exaggerate body motion ×2.2 for visibility
    carG.position.y = 1.05 + ex * (yF + yR) / 2; carG.rotation.z = Math.atan2(ex * (yF - yR), WB);
    wheels.forEach((w, i) => { w.position.y = 0.36 + (i < 2 ? yw[0] : yw[1]); w.rotation.z -= (run ? P.v * dt / 0.36 : 0); });
    springs.forEach((sp, i) => { const yb = 1.05 + ex * (i < 2 ? yF : yR) - 0.3, ywh = 0.36 + (i < 2 ? yw[0] : yw[1]); sp.position.y = ywh; sp.scale.y = Math.max(0.1, yb - ywh); });
    renderer.render(scene, camera); drawHud();
  }
  reset(); label(); new ResizeObserver(() => size()).observe(host); size(); requestAnimationFrame(frame);
}

/* text sprite whose width follows the text */
function label3d(txt, color, size, bg) {
  const c = document.createElement("canvas"), x = c.getContext("2d"), FONT = "700 88px Atkinson Hyperlegible, system-ui, sans-serif";
  x.font = FONT; const W = Math.max(160, Math.ceil(x.measureText(txt).width) + 60); c.width = W; c.height = 150;
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(4, 14, W - 8, 122, 36) : x.rect(4, 14, W - 8, 122); x.fill(); }
  x.font = FONT; x.fillStyle = color; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, W / 2, 78);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(size * W / 150, size, 1); s.renderOrder = 10; return s;
}
/* ================================================= shared: stage, HUD with energy bars + x(t) */
function stage3d(root, target, camState, views, ratio) {
  const host = root.querySelector(".stage");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "pan-y";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 2, 0.1, 200);
  if (host.clientWidth < 560) camState.r *= 1.3;
  const applyCam = orbit(camera, renderer.domElement, target, camState);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(4, 10, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10 }); scene.add(sun);
  root.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", () => { const v = views[b.dataset.cam]; if (!v) return; [camState.r, camState.yaw, camState.pitch] = v; if (host.clientWidth < 560) camState.r *= 1.3; applyCam(); }));
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (e) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray; };
  const onSize = [];
  const size = () => { const w = host.clientWidth, h = Math.round(w * (w < 560 ? ratio[1] : ratio[0])); renderer.setSize(w, h, false); renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px"; camera.aspect = w / h; camera.updateProjectionMatrix(); onSize.forEach((f) => f()); };
  new ResizeObserver(size).observe(host);
  return { host, renderer, scene, camera, pick, cam: camState, onSize, size };
}
/* drag an object: onMove(ray) while dragging, onEnd() after */
function dragOn(st, objs, onStart, onMove, onEnd) {
  const dom = st.renderer.domElement; let on = false;
  const hit = (e) => st.pick(e).intersectObjects(objs, true).length > 0;
  dom.addEventListener("pointerdown", (e) => { if (!hit(e)) return; on = true; st.cam.lock = true; dom.setPointerCapture(e.pointerId); e.preventDefault(); onStart(); onMove(st.pick(e)); });
  dom.addEventListener("touchstart", (e) => { if (hit(e.touches[0])) e.preventDefault(); }, { passive: false });
  dom.addEventListener("pointermove", (e) => { if (!on) { if (e.pointerType === "mouse") dom.style.cursor = hit(e) ? "grab" : "move"; return; } onMove(st.pick(e)); });
  const end = () => { if (on) { on = false; st.cam.lock = false; onEnd(); } };
  dom.addEventListener("pointerup", end); dom.addEventListener("pointercancel", end);
  return () => on;
}
/* initial conditions (x0, v0) → amplitude and initial phase of x = Xm sin(ω0 t + φ) */
function phaseOf(x0, v0, w0) { const Xm = Math.hypot(x0, v0 / w0); return { Xm, phi: Xm < 1e-6 ? 0 : Math.atan2(x0, v0 / w0) }; }
function phiText(phi) {
  const fr = [[0, "0"], [1 / 6, "π/6"], [1 / 4, "π/4"], [1 / 3, "π/3"], [1 / 2, "π/2"], [2 / 3, "2π/3"], [3 / 4, "3π/4"], [5 / 6, "5π/6"], [1, "π"]];
  const q = phi / Math.PI, f = fr.find(([v]) => Math.abs(Math.abs(q) - v) < 0.012);
  const nice = f ? (f[0] === 0 ? "0" : (q < 0 && f[0] !== 1 ? "−" : "") + f[1]) : null;
  return L.fmt(phi, 2) + " rad" + (nice && nice !== "0" ? " = " + nice : "") + " (" + Math.round(phi * 180 / Math.PI) + "°)";
}
function energyHud(hud) {
  let hg = null;
  const size = () => { hg = L.canvas(hud, +hud.dataset.aspect); };
  return { size, draw(bars, traces, tNow, xmax, title, ph) {
    if (!hg) return; const ctx = hg.ctx, W = hg.w, H = hg.h, c = { ink: css("--ink"), muted: css("--muted"), grid: css("--grid") };
    ctx.clearRect(0, 0, W, H);
    const bw = W < 500 ? 16 : 22, base = H - 20, top = 10, emax = Math.max(1e-6, ...bars.map((b) => Math.abs(b[1]))) * 1.08, neg = bars.some((b) => b[1] < -1e-9);
    const zero = neg ? top + (base - top) * 0.62 : base, sc = (neg ? (zero - top) : (base - top)) / emax;
    bars.forEach(([n, E, cc], i) => { const x0 = 8 + i * (bw + 7), hh = E * sc; ctx.fillStyle = cc; ctx.fillRect(x0, hh >= 0 ? zero - hh : zero, bw, Math.abs(hh)); ctx.fillStyle = c.ink; ctx.font = `700 ${W < 500 ? 9 : 11}px sans-serif`; ctx.textAlign = "center"; ctx.fillText(n, x0 + bw / 2, H - 6); });
    ctx.strokeStyle = c.grid; ctx.beginPath(); ctx.moveTo(6, zero); ctx.lineTo(8 + bars.length * (bw + 7), zero); ctx.stroke();
    const t = 8, b = H - 16, cy = (t + b) / 2, Rmax = (b - t) / 2, pw = ph ? 2 * Rmax + 34 : 0, px = 8 + bars.length * (bw + 7) + 18 + Rmax;
    let l = 8 + bars.length * (bw + 7) + 26 + pw; const r = W - 8, span = 4, t0 = Math.max(0, tNow - span), Y = (x) => cy - x / xmax * Rmax, X = (tt) => l + (tt - t0) / span * (r - l);
    if (ph) {   // rotating vector: length Xm, angle ω0t + φ from the horizontal axis; its projection on the vertical axis is x
      const Rv = Math.min(Rmax, ph.Xm / xmax * Rmax), th = ph.theta, tipX = px + Rv * Math.cos(th), tipY = cy - Rv * Math.sin(th);
      ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, cy, Rv, 0, 2 * Math.PI); ctx.moveTo(px - Rmax, cy); ctx.lineTo(px + Rmax, cy); ctx.moveTo(px, t); ctx.lineTo(px, b); ctx.stroke();
      const sx = px + Rv * Math.cos(ph.phi), sy = cy - Rv * Math.sin(ph.phi);
      ctx.strokeStyle = "#9aa3ad"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px, cy); ctx.lineTo(sx, sy); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "#d1453b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, cy, Math.min(18, Rv * 0.45), 0, -ph.phi, ph.phi > 0); ctx.stroke();
      ctx.fillStyle = "#d1453b"; ctx.font = `700 ${W < 500 ? 11 : 14}px sans-serif`; ctx.textAlign = "left"; ctx.fillText("φ", px + 6, cy - (ph.phi >= 0 ? 6 : -16));
      ctx.strokeStyle = css("--chap"); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, cy); ctx.lineTo(tipX, tipY); ctx.stroke();
      ctx.fillStyle = css("--chap"); ctx.beginPath(); ctx.arc(tipX, tipY, 4.5, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = "#d1453b"; ctx.beginPath(); ctx.arc(px, tipY, 4, 0, 2 * Math.PI); ctx.fill();
      ctx.strokeStyle = "rgba(209,69,59,.55)"; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(r, tipY); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = c.muted; ctx.font = `${W < 500 ? 10 : 12}px sans-serif`; ctx.textAlign = "center"; ctx.fillText("x", px - 8, t + 10);
    }
    ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(l, Y(0)); ctx.lineTo(r, Y(0)); ctx.moveTo(l, t); ctx.lineTo(l, b); ctx.stroke();
    ctx.fillStyle = c.muted; ctx.font = "12px sans-serif"; ctx.textAlign = "left"; ctx.fillText(title, l + 6, t + 10);
    traces.forEach(([data, color, dash]) => { ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.setLineDash(dash ? [6, 5] : []); ctx.beginPath(); let f = true; data.forEach(([tt, x]) => { if (tt < t0) return; f ? ctx.moveTo(X(tt), Y(x)) : ctx.lineTo(X(tt), Y(x)); f = false; }); ctx.stroke(); });
    ctx.setLineDash([]);
  } };
}
function arrowH(color) { const a = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, color, 0.28, 0.18); return a; }
function rulerTextureV(color, top, bottom) {   // vertical ruler, cm increasing downwards from 0 at the hook
  const c = document.createElement("canvas"); c.width = 160; c.height = 2048; const x = c.getContext("2d");
  x.fillStyle = "#f6f2e8"; x.fillRect(0, 0, 160, 2048); x.strokeStyle = "#333"; x.fillStyle = "#222"; x.font = "600 30px Atkinson Hyperlegible, sans-serif"; x.textAlign = "left"; x.textBaseline = "middle";
  const n = bottom - top, ppc = 2048 / n;
  for (let cm = 0; cm <= n; cm++) { const py = cm * ppc; x.lineWidth = cm % 5 ? 2 : 4; x.beginPath(); x.moveTo(0, py); x.lineTo(cm % 5 ? 34 : 58, py); x.stroke(); if (cm % 5 === 0 && cm) x.fillText(cm + top + "", 66, py); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

/* ================================================= 3. a block between two springs */
function twoSprings(root) {
  const S = 20;                                                 // scene units per metre (1 unit = 5 cm)
  const st = stage3d(root, new THREE.Vector3(0, 0.2, -0.9), { r: 11.2, yaw: 0.38, pitch: 0.4 }, { "3d": [11.2, 0.38, 0.4], front: [11, 0, 0.08], top: [11, 0, 1.35] }, [0.5, 0.85]);
  const { scene, renderer, camera } = st;
  const out = root.querySelector(".readout"), H = energyHud(root.querySelector("canvas.hud"));
  const table = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 8.5), new THREE.MeshStandardMaterial({ color: 0x9c7a55, roughness: 0.8 })); table.position.set(0, -0.9, -1.2); table.receiveShadow = true; scene.add(table);
  const alu = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.75, roughness: 0.32 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.5 });
  const SUP = 6.2, HALF = 0.8;
  function track(z, opacity) {
    const g = new THREE.Group(); g.position.z = z; scene.add(g);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.5, 1.0), alu); beam.position.y = -0.45; beam.receiveShadow = true; g.add(beam);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x555b66 });
    for (let i = -6.2; i <= 6.2; i += 0.24) for (const zz of [-0.25, 0.25]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), holeMat); h.rotation.x = -Math.PI / 2; h.position.set(i, -0.199, zz); g.add(h); }
    const sL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 1.1), dark); sL.position.set(-SUP - 0.2, 0.6, 0); sL.castShadow = true; g.add(sL);
    const sR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 1.1), dark); sR.position.set(SUP + 0.2, 0.6, 0); sR.castShadow = true; g.add(sR);
    const gl = new THREE.Group(); gl.position.y = -0.2; g.add(gl);
    const gmat = new THREE.MeshStandardMaterial({ color: col("--chap"), roughness: 0.35, metalness: 0.2, transparent: opacity < 1, opacity });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF, 0.7, 1.2), gmat); shell.position.y = 0.35; shell.castShadow = true; gl.add(shell);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.9), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: opacity < 1, opacity })); fin.position.set(0, 0.95, 0); gl.add(fin);
    return { g, gl, shell, sR };
  }
  const A = track(0, 1), Bk = track(-2.8, 0.45);
  const dotG = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); dotG.position.set(0, 0.35, 0.61); A.gl.add(dotG);
  const gLab = label3d("G", "#ffffff", 0.36); gLab.position.set(0, 0.62, 0.62); A.gl.add(gLab);
  const ruler = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.62), new THREE.MeshBasicMaterial({ map: rulerTexture(css("--chap") || "#1d3557") })); ruler.position.set(0, -0.45, 0.505); scene.add(ruler);
  const m1 = new THREE.MeshStandardMaterial({ color: 0x2f80ed, metalness: 0.4, roughness: 0.3 }), m2 = new THREE.MeshStandardMaterial({ color: 0xe67e22, metalness: 0.4, roughness: 0.3 });
  const sp1 = new THREE.Mesh(helix(12, 0.22, 0.045), m1), sp2 = new THREE.Mesh(helix(12, 0.22, 0.045), m2), spG = new THREE.Mesh(helix(12, 0.22, 0.04), m1.clone());
  sp1.castShadow = sp2.castShadow = true; [sp1, sp2].forEach((s) => scene.add(s)); spG.material.transparent = true; spG.material.opacity = 0.5; Bk.g.add(spG);
  const t1 = label3d("(R₁) k₁", "#2f80ed", 0.62, "rgba(255,255,255,.8)"), t2 = label3d("(R₂) k₂", "#e67e22", 0.62, "rgba(255,255,255,.8)"); scene.add(t1); scene.add(t2);
  const ghostTxt = label3d("(R₁) alone", "#6b7280", 0.6, "rgba(255,255,255,.8)"); ghostTxt.position.set(-3.2, 1.4, -2.8); scene.add(ghostTxt);
  const aT1 = arrowH(0x2f80ed), aT2 = arrowH(0xe67e22), aR = arrowH(0xd1453b); [aT1, aT2, aR].forEach((a) => scene.add(a));
  const lT1 = label3d("T₁", "#2f80ed", 0.58), lT2 = label3d("T₂", "#e67e22", 0.58), lR = label3d("ΣF", "#d1453b", 0.58); [lT1, lT2, lR].forEach((s) => scene.add(s));
  const mk = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 1.25), new THREE.MeshBasicMaterial({ color: 0xc2611b, transparent: true, opacity: 0.55 })); m.position.y = 0.25; scene.add(m); return m; };
  const mP = mk(), mM = mk();
  const P = { k1: 30, k2: 10, m: 0.4, v0: 0 }; let mode = "sides", ghost = true, s = { x: 0.04, v: 0, t: 0, x0: 0.04, v0: 0 }, g = { x: 0.04, v: 0 }, run = false, hist = [], histG = [], slow = 1, Xamp = 0.04;
  const w0 = () => Math.sqrt((P.k1 + P.k2) / P.m);
  const fresh = (x, v) => { s = { x, v, t: 0, x0: x, v0: v }; g = { x, v }; hist = []; histG = []; Xamp = phaseOf(x, v, w0()).Xm; };
  ["k1", "k2", "m"].forEach((n) => L.bindRange(root, n, (v) => { P[n] = v; if (s.t === 0) fresh(s.x0, s.v0); }));
  if (root.querySelector('input[name="v0"]')) L.bindRange(root, "v0", (v) => { P.v0 = v; if (!run && s.t === 0) fresh(s.x0, v); });
  const playB = root.querySelector('[data-act="play"]');
  const setRun = (r) => { run = r; playB.textContent = r ? "❚❚ Pause" : "▶ Release"; };
  playB.addEventListener("click", () => setRun(!run));
  root.querySelector('[data-act="reset"]').addEventListener("click", () => { fresh(0.04, P.v0); setRun(false); });
  root.querySelector('[data-act="slow"]').addEventListener("click", (e) => { slow = slow === 1 ? 0.25 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion" : "🐇 Real speed"; });
  const gB = root.querySelector('[data-act="ghost"]'); gB.classList.add("on");
  gB.addEventListener("click", () => { ghost = !ghost; gB.classList.toggle("on", ghost); });
  root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.mode; root.querySelectorAll("[data-mode]").forEach((x) => x.classList.toggle("on", x === b)); }));
  root.querySelector('[data-mode="sides"]').classList.add("on");
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const dragging = dragOn(st, [A.shell], () => setRun(false), (ray) => { const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) { fresh(Math.max(-0.08, Math.min(0.08, p.x / S)), P.v0); } }, () => { if (Math.abs(s.x) > 0.003 || Math.abs(s.v) > 0.01) setRun(true); });
  const placeSpring = (sp, x1, x2, y, z, r) => { sp.position.set(Math.min(x1, x2), y, z); sp.scale.set(Math.abs(x2 - x1), r, r); sp.rotation.y = 0; };
  H.size(); st.onSize.push(() => H.size());
  let last = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!visible(st.host)) { last = 0; return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    const K = P.k1 + P.k2;
    if (run && !dragging()) {
      const n = Math.ceil(dt * slow / 0.002) || 1, h = dt * slow / n;
      for (let i = 0; i < n; i++) { s.v += -K * s.x / P.m * h; s.x += s.v * h; s.t += h; g.v += -P.k1 * g.x / P.m * h; g.x += g.v * h; }
      hist.push([s.t, s.x]); histG.push([s.t, g.x]); if (hist.length > 2500) { hist.shift(); histG.shift(); }
    }
    const X = s.x * S;
    A.gl.position.x = X;
    if (mode === "sides") {
      placeSpring(sp1, -SUP, X - HALF, 0.15, 0, 1); placeSpring(sp2, X + HALF, SUP, 0.15, 0, 1);
      t1.position.set((-SUP + X - HALF) / 2, 1.25, 0); t2.position.set((X + HALF + SUP) / 2, 1.25, 0); A.sR.visible = true;
    } else {
      placeSpring(sp1, -SUP, X - HALF, 0.15, 0.3, 0.7); placeSpring(sp2, -SUP, X - HALF, 0.15, -0.3, 0.7);
      t1.position.set((-SUP + X - HALF) / 2, 1.25, 0.45); t2.position.set((-SUP + X - HALF) / 2, 1.25, -0.6); A.sR.visible = false;
    }
    Bk.g.visible = ghostTxt.visible = ghost; Bk.gl.position.x = g.x * S; placeSpring(spG, -SUP, g.x * S - HALF, 0.15, 0, 1); Bk.sR.visible = false;
    // forces (N): T1 = −k1 x, T2 = −k2 x, both towards O, whatever the arrangement
    const T1 = -P.k1 * s.x, T2 = -P.k2 * s.x, R = T1 + T2, sc = 0.9;
    [[aT1, lT1, T1, 1.25, 0.75], [aT2, lT2, T2, 1.25, -0.75], [aR, lR, R, 1.75, 0]].forEach(([a, l, f, y, z]) => {
      a.visible = l.visible = Math.abs(f) > 0.05; if (!a.visible) return;
      const len = 0.3 + Math.abs(f) * sc; a.position.set(X, y, z); a.setDirection(new THREE.Vector3(Math.sign(f), 0, 0)); a.setLength(len, 0.26, 0.16); l.position.set(X + Math.sign(f) * (len + 0.35), y + 0.15, z);
    });
    mP.visible = mM.visible = Xamp > 0.003; mP.position.x = Xamp * S; mM.position.x = -Xamp * S;
    renderer.render(scene, camera);
    const KE = 0.5 * P.m * s.v * s.v, EPE = 0.5 * K * s.x * s.x;
    const ic = phaseOf(s.x0, s.v0, w0()), ph = ic.Xm > 1e-4 ? { Xm: ic.Xm, phi: ic.phi, theta: w0() * s.t + ic.phi } : null;
    H.draw([["KE", KE, css("--ok")], ["EPE", EPE, css("--accent")], ["ME", KE + EPE, css("--chap")]], [[hist, css("--chap")], ghost ? [histG, "#9aa3ad", true] : [[], "#000"]], s.t, 0.09, ghost ? "x(t): two springs (solid), k₁ alone (dashed)" : "x(t)", ph);
    const T0 = 2 * Math.PI * Math.sqrt(P.m / K), Tg = 2 * Math.PI * Math.sqrt(P.m / P.k1);
    chips(out, [["k = k₁ + k₂ =", K + " N/m", "good"], ["T₀ = 2π√(m/(k₁+k₂)) =", F(T0, 3) + " s", "good"], ["x₀ =", F(s.x0 * 100, 2) + " cm"], ["v₀ =", F(s.v0, 2) + " m/s"], ["X<sub>m</sub> =", F(ic.Xm * 100, 2) + " cm"], ["φ =", phiText(ic.phi), "good"],
      ghost ? ["with k₁ alone: T =", F(Tg, 3) + " s"] : null, ["x =", F(s.x * 100, 2) + " cm"], ic.Xm > 0.1 ? ["⚠", "amplitude too large: lower v₀", "bad"] : null,
      ["ΣF = −(k₁+k₂)x =", F(R, 2) + " N"]].filter(Boolean));
  }
  st.size(); requestAnimationFrame(frame);
}

/* ================================================= 4. the vertical spring */
function vertical(root) {
  const S = 15;                                                 // scene units per metre
  const st = stage3d(root, new THREE.Vector3(0.6, 3.6, 0), { r: 12.5, yaw: 0.45, pitch: 0.1 }, { "3d": [12.5, 0.45, 0.1], front: [12, 0, 0.04], close: [8, 0.3, 0.05] }, [0.6, 1.1]);
  const { scene, renderer, camera } = st;
  const out = root.querySelector(".readout"), H = energyHud(root.querySelector("canvas.hud"));
  const TOP = 7.2, L0 = 0.12;                                   // hook height, natural length (m)
  const base = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 3), new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.5 })); base.position.set(-1.4, -3.2, 0); base.receiveShadow = true; scene.add(base);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x9c7a55, roughness: 0.8 })); bench.position.set(0, -3.6, 0); bench.receiveShadow = true; scene.add(bench);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.8, roughness: 0.3 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, TOP + 3.6, 16), steel); rod.position.set(-3.2, (TOP - 3.0) / 2, 0); rod.castShadow = true; scene.add(rod);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.4, 12), steel); arm.rotation.z = Math.PI / 2; arm.position.set(-1.5, TOP + 0.15, 0); scene.add(arm);
  const clamp3 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x55606e })); clamp3.position.set(-3.2, TOP + 0.15, 0); scene.add(clamp3);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16), steel); hook.position.set(0, TOP, 0); scene.add(hook);
  const spMat = new THREE.MeshStandardMaterial({ color: 0x2f80ed, metalness: 0.45, roughness: 0.3 });
  const spring = new THREE.Mesh(helixY(16, 0.3, 0.045), spMat); spring.rotation.x = Math.PI; spring.position.set(0, TOP, 0); spring.castShadow = true; scene.add(spring);
  // the hanging mass: a brass cylinder with a hook
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.85, roughness: 0.28 });
  const body = new THREE.Group(); scene.add(body);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 32), brass); cyl.position.y = -0.75; cyl.castShadow = true; body.add(cyl);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 8), brass); stem.position.y = -0.1; body.add(stem);
  const gdot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshBasicMaterial({ color: 0x111111 })); gdot.position.set(0, -0.75, 0.56); body.add(gdot);
  const mLab = label3d("(S)", "#3a2a00", 0.48); mLab.position.set(0, -0.45, 0.6); body.add(mLab);
  // vertical ruler behind, reading cm from the hook
  const ruler = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 7.5), new THREE.MeshBasicMaterial({ map: rulerTextureV("#222", 0, 50) })); ruler.position.set(1.4, TOP - 7.5 / 2, -0.4); scene.add(ruler);
  // reference lines: natural length, O, extremes
  const lineAt = (color, op, dash) => { const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.025, 0.025), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op })); scene.add(m); return m; };
  const nat = lineAt(0x6b7280, 0.8), lO = lineAt(0x5b45c4, 1), eP = lineAt(0xc2611b, 0.7), eM = lineAt(0xc2611b, 0.7);
  const natTxt = label3d("G, spring unstretched", "#6b7280", 0.36, "rgba(255,255,255,.85)"), oTxt = label3d("O · equilibrium", "#5b45c4", 0.4, "rgba(255,255,255,.85)"), dTxt = label3d("Δℓ₀", "#5b45c4", 0.48), xTxt = label3d("x ↓", "#5b45c4", 0.48);
  [natTxt, oTxt, dTxt, xTxt].forEach((s) => scene.add(s));
  const brk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), new THREE.MeshBasicMaterial({ color: 0x5b45c4 })); scene.add(brk);
  const aW = arrowH(0x2e7d32), aT = arrowH(0x2f80ed), aR = arrowH(0xd1453b); [aW, aT, aR].forEach((a) => scene.add(a));
  const lW = label3d("mg", "#2e7d32", 0.46), lT = label3d("T", "#2f80ed", 0.46), lR = label3d("ΣF", "#d1453b", 0.46); [lW, lT, lR].forEach((s) => scene.add(s));
  const P = { m: 0.2, k: 40, h: 0, g: 9.8, v0: 0 }; let s = { x: 0, v: 0, t: 0, x0: 0, v0: 0 }, run = false, hist = [], slow = 1, Xamp = 0;
  const w0 = () => Math.sqrt(P.k / P.m);
  const fresh = (x, v) => { s = { x, v, t: 0, x0: x, v0: v }; hist = []; Xamp = phaseOf(x, v, w0()).Xm; };
  ["m", "k", "h"].forEach((n) => L.bindRange(root, n, (v) => { P[n] = v; if (s.t === 0) fresh(s.x0, s.v0); }));
  if (root.querySelector('input[name="v0"]')) L.bindRange(root, "v0", (v) => { P.v0 = v; if (!run && s.t === 0) fresh(s.x0, v); });
  root.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => { P.g = +b.dataset.g; root.querySelectorAll("[data-g]").forEach((x) => x.classList.toggle("on", x === b)); fresh(0, P.v0); setRun(false); }));
  root.querySelector('[data-g="9.8"]').classList.add("on");
  const dl0 = () => P.m * P.g / P.k;
  const playB = root.querySelector('[data-act="play"]');
  const setRun = (r) => { run = r; playB.textContent = r ? "❚❚ Pause" : "▶ Release"; };
  playB.addEventListener("click", () => setRun(!run));
  const start = (x0) => { fresh(x0, 0); setRun(true); };
  root.querySelector('[data-act="hang"]').addEventListener("click", () => start(-dl0()));
  root.querySelector('[data-act="pull"]').addEventListener("click", () => start(0.04));
  root.querySelector('[data-act="reset"]').addEventListener("click", () => { fresh(0, P.v0); setRun(false); });
  root.querySelector('[data-act="slow"]').addEventListener("click", (e) => { slow = slow === 1 ? 0.25 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion" : "🐇 Real speed"; });
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const yO = () => TOP - (L0 + dl0()) * S;                     // scene height of the spring's lower end at equilibrium
  const dragging = dragOn(st, [cyl], () => setRun(false), (ray) => { const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) { fresh(Math.max(-dl0() - 0.03, Math.min(0.08, (yO() - (p.y + 0.75)) / S)), P.v0); } }, () => { if (Math.abs(s.x) > 0.002 || Math.abs(s.v) > 0.01) setRun(true); });
  H.size(); st.onSize.push(() => H.size());
  let last = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!visible(st.host)) { last = 0; return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    if (run && !dragging()) {
      const n = Math.ceil(dt * slow / 0.002) || 1, h = dt * slow / n;
      for (let i = 0; i < n; i++) { s.v += (-P.k * s.x - P.h * s.v) / P.m * h; s.x += s.v * h; s.t += h; }
      hist.push([s.t, s.x]); if (hist.length > 2500) hist.shift();
    }
    const D = dl0(), yEq = yO(), yEnd = yEq - s.x * S;             // x positive downwards
    spring.scale.y = TOP - yEnd; body.position.set(0, yEnd, 0);
    const yNat = TOP - L0 * S;
    nat.position.set(0.6, yNat - 0.75, 0.7); natTxt.position.set(3.7, yNat - 0.75, 0.7);
    lO.position.set(0.6, yEq - 0.75, 0.7); oTxt.position.set(3.6, yEq - 0.75, 0.7);
    brk.position.set(-1.25, (yNat + yEq) / 2 - 0.75, 0.7); brk.scale.y = Math.max(0.01, yNat - yEq); dTxt.position.set(-1.85, (yNat + yEq) / 2 - 0.75, 0.7); dTxt.visible = brk.visible = yNat - yEq > 0.15;
    xTxt.position.set(2.5, yEq - 1.4, 0.7);
    eP.visible = eM.visible = Xamp > 0.002 && P.h === 0; eP.position.set(0.6, yEq - 0.75 - Xamp * S, 0.7); eM.position.set(0.6, yEq - 0.75 + Xamp * S, 0.7);
    // forces on (S): weight mg (down), tension T = k(Δℓ0 + x) (up if stretched), resultant −kx
    const W = P.m * P.g, T = P.k * (D + s.x), R = W - T, sc = 0.45, yG = yEnd - 0.75;
    [[aW, lW, -W, 0.8], [aT, lT, T, -0.8], [aR, lR, -R, 1.6]].forEach(([a, l, f, xx]) => {
      a.visible = l.visible = Math.abs(f) > 0.03; if (!a.visible) return;
      const len = 0.25 + Math.abs(f) * sc; a.position.set(xx, yG, 0.7); a.setDirection(new THREE.Vector3(0, Math.sign(f), 0)); a.setLength(len, 0.24, 0.15); l.position.set(xx + 0.35, yG + Math.sign(f) * (len + 0.2), 0.7);
    });
    renderer.render(scene, camera);
    const KE = 0.5 * P.m * s.v * s.v, EPE = 0.5 * P.k * (D + s.x) ** 2, GPE = -P.m * P.g * s.x;
    const W0 = w0(), ic = phaseOf(s.x0, s.v0, W0), ph = P.h === 0 && ic.Xm > 1e-4 ? { Xm: ic.Xm, phi: ic.phi, theta: W0 * s.t + ic.phi } : null;
    H.draw([["KE", KE, css("--ok")], ["EPE", EPE, css("--accent")], ["GPE", GPE, "#2e7d32"], ["ME", KE + EPE + GPE, css("--chap")]], [[hist, css("--chap")]], s.t, Math.max(0.03, D * 1.15, Xamp * 1.15), "x(t), x positive downwards", ph);
    chips(out, [["Δℓ₀ = mg/k =", F(D * 100, 2) + " cm"], ["T₀ = 2π√(m/k) =", F(2 * Math.PI / W0, 3) + " s", "good"], ["x₀ =", F(s.x0 * 100, 2) + " cm"], ["v₀ =", F(s.v0, 2) + " m/s"], ["X<sub>m</sub> =", F(ic.Xm * 100, 2) + " cm"], ["φ =", phiText(ic.phi), "good"], ["x =", F(s.x * 100, 2) + " cm"],
      ["T = k(Δℓ₀ + x) =", F(T, 2) + " N"], ["ΣF = mg − T = −kx =", F(R, 2) + " N"], ["g =", P.g + " m/s²"]]);
  }
  st.size(); requestAnimationFrame(frame);
}

/* ================================================= lazy start */
const started = {};
function start() {
  [["sim3d-lab", lab], ["sim3d-car", car], ["sim3d-two", twoSprings], ["sim3d-vert", vertical]].forEach(([id, fn]) => {
    const el = document.getElementById(id);
    if (!el || started[id] || !visible(el)) return;
    started[id] = true;
    if (!webglOK()) { el.querySelector(".stage").innerHTML = '<p class="muted" style="padding:20px">3D is not available on this device; the 2D models below show the same physics.</p>'; return; }
    try { fn(el); } catch (e) { console.error(e); el.querySelector(".stage").innerHTML = '<p class="muted" style="padding:20px">3D could not start on this device.</p>'; }
  });
}
window.addEventListener("lsp-open", () => setTimeout(start, 40));
window.addEventListener("lsp-panel", () => setTimeout(start, 40));
if (document.readyState !== "loading") setTimeout(start, 60); else document.addEventListener("DOMContentLoaded", () => setTimeout(start, 60));
