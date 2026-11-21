/* =========================================================
   Electromagnetic Induction — 3D labs (three.js, self-hosted)
   #sim3d-coil : magnet, coil and centre-zero galvanometer (Faraday's experiment)
   #sim3d-rails: conducting rod on rails in a uniform field (moving conductor)
   #sim3d-alt  : rotating coil between two poles (the alternator)
   ========================================================= */
import * as THREE from "../../assets/vendor/three.module.min.js";

const L = window.LSP;
const css = (n) => L.css(n);
const col = (n, d) => new THREE.Color(css(n) || d || "#888");
const visible = (el) => el && el.offsetParent !== null && el.clientWidth > 0;
const F = (v, d) => L.fmt(v, d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const chips = (el, items) => { el.innerHTML = items.map(([k, v, cls]) => `<span class="chip ${cls || ""}">${k} <b>${v}</b></span>`).join(""); };
const PI = Math.PI;
function webglOK() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

function textSprite(txt, color, size) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
  x.font = "700 70px Atkinson Hyperlegible, system-ui, sans-serif"; x.fillStyle = color; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, 128, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  s.scale.set(size * 2, size, 1); s.renderOrder = 10; return s;
}
function tube(points, r, mat, closed) {
  const curve = new THREE.CatmullRomCurve3(points, !!closed, "catmullrom", 0.05);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), r, 8, !!closed), mat);
}
function orbit(camera, dom, target, state) {
  let down = null;
  const apply = () => {
    const { r, yaw, pitch } = state;
    camera.position.set(target.x + r * Math.cos(pitch) * Math.sin(yaw), target.y + r * Math.sin(pitch), target.z + r * Math.cos(pitch) * Math.cos(yaw));
    camera.lookAt(target);
  };
  dom.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || state.lock) return; down = [e.clientX, e.clientY, state.yaw, state.pitch]; });
  window.addEventListener("pointermove", (e) => { if (!down || state.lock) return; state.yaw = down[2] - (e.clientX - down[0]) * 0.008; state.pitch = clamp(down[3] + (e.clientY - down[1]) * 0.006, -0.2, 1.4); apply(); });
  window.addEventListener("pointerup", () => (down = null));
  apply(); return apply;
}
function base(root, camState, target) {
  const host = root.querySelector(".stage");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  host.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "pan-y";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 2, 0.1, 200);
  if (host.clientWidth < 560) camState.r *= 1.35;
  const applyCam = orbit(camera, renderer.domElement, target, camState);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(5, 10, 7); scene.add(sun);
  const size = () => { const w = host.clientWidth, h = Math.round(w * (w < 560 ? 0.78 : 0.48)); host.style.height = h + "px"; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(host); size();
  root.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", () => { const v = JSON.parse(b.dataset.cam); [camState.r, camState.yaw, camState.pitch] = v; if (host.clientWidth < 560) camState.r *= 1.35; applyCam(); }));
  return { renderer, scene, camera, applyCam, host };
}
function hudPlot(hud) {
  let hg = null;
  const size = () => { hg = L.canvas(hud, +hud.dataset.aspect); };
  size(); new ResizeObserver(() => size()).observe(hud.parentElement);
  // traces: [{data:[[t,v]], color, label, max}], window seconds
  return function draw(traces, win, tNow, note) {
    if (!hg) return; const ctx = hg.ctx, W = hg.w, H = hg.h, c = { muted: css("--muted"), grid: css("--grid"), ink: css("--ink") };
    ctx.clearRect(0, 0, W, H);
    const l = 8, r = W - 8, rows = traces.length, rh = (H - 8) / rows;
    traces.forEach((tr, k) => {
      const t0 = rh * k + 6, b0 = t0 + rh - 10, mid = (t0 + b0) / 2, A = (b0 - t0) / 2 / (tr.max || 1);
      ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(l, mid); ctx.lineTo(r, mid); ctx.stroke();
      ctx.strokeStyle = tr.color; ctx.lineWidth = 2.2; ctx.beginPath(); let first = true;
      tr.data.forEach(([t, v]) => { const x = r - (tNow - t) / win * (r - l); if (x < l) return; const y = mid - clamp(v, -tr.max, tr.max) * A; first ? ctx.moveTo(x, y) : ctx.lineTo(x, y); first = false; });
      ctx.stroke();
      ctx.fillStyle = tr.color; ctx.font = "700 12px Atkinson Hyperlegible, system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(tr.label, l + 4, t0);
    });
    if (note) { ctx.fillStyle = c.muted; ctx.font = "12px Atkinson Hyperlegible, system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "top"; ctx.fillText(note, r - 4, 6); }
  };
}
// dipole field lines of a bar magnet along x (local frame), grouped
function fieldLines(color) {
  const g = new THREE.Group(), mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 });
  [0.9, 1.35, 2.0, 2.9, 4.2].forEach((r0) => {
    const pts = [];
    for (let i = 0; i <= 80; i++) { const th = 0.12 + (PI - 0.24) * i / 80, r = r0 * Math.sin(th) ** 2; pts.push(new THREE.Vector2(r * Math.cos(th), r * Math.sin(th))); }
    for (let k = 0; k < 6; k++) {
      const a = k * PI / 3, geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x * 1.15, p.y * Math.cos(a), p.y * Math.sin(a))));
      g.add(new THREE.Line(geo, mat));
    }
  });
  return g;
}

/* ================================================= 1. magnet + coil + galvanometer */
function coilLab(root) {
  const cam = { r: 13.5, yaw: 0.55, pitch: 0.42 };
  const { renderer, scene, camera } = base(root, cam, new THREE.Vector3(0.6, -0.4, 0));
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  // bench
  const bench = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x9c7a55, roughness: 0.85 }));
  bench.position.y = -1.9; scene.add(bench);
  // coil: helix along x
  const copper = new THREE.MeshStandardMaterial({ color: 0xc8743a, metalness: 0.8, roughness: 0.35 });
  const TURNS = 12, CR = 1.05, CL = 2.6, X0 = -CL / 2;
  const hp = (t) => new THREE.Vector3(X0 + CL * t, CR * Math.cos(t * TURNS * 2 * PI), CR * Math.sin(t * TURNS * 2 * PI));
  class H extends THREE.Curve { getPoint(t) { return hp(t); } }
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new H(), 600, 0.07, 8, false), copper));
  const former = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.97, CL + 0.3, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  former.rotation.z = PI / 2; scene.add(former);
  // galvanometer
  const gal = new THREE.Group(); gal.position.set(3.2, -1.0, 3.0); gal.rotation.y = 0.4; scene.add(gal);
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.7), new THREE.MeshStandardMaterial({ color: 0x2e3440, roughness: 0.6 })); gal.add(box);
  const dc = document.createElement("canvas"); dc.width = 512; dc.height = 340; const dx = dc.getContext("2d");
  dx.fillStyle = "#f7f4ea"; dx.fillRect(0, 0, 512, 340); dx.strokeStyle = "#222"; dx.fillStyle = "#222"; dx.textAlign = "center"; dx.font = "600 30px sans-serif";
  for (let k = -10; k <= 10; k++) { const a = -PI / 2 + k * (PI / 3) / 10, r1 = 230, r2 = k % 5 ? 212 : 196; dx.lineWidth = k % 5 ? 2 : 4; dx.beginPath(); dx.moveTo(256 + r1 * Math.cos(a), 310 + r1 * Math.sin(a)); dx.lineTo(256 + r2 * Math.cos(a), 310 + r2 * Math.sin(a)); dx.stroke(); if (k % 5 === 0) dx.fillText(String(k * 10), 256 + 176 * Math.cos(a), 318 + 176 * Math.sin(a)); }
  dx.font = "700 26px sans-serif"; dx.fillText("µA", 256, 300); dx.fillStyle = "#c2611b"; dx.fillText("G", 60, 50);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.53), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dc) })); face.position.set(0, 0.05, 0.36); gal.add(face);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.95, 0.02), new THREE.MeshBasicMaterial({ color: 0xc0262d })); needle.geometry.translate(0, 0.475, 0);
  const piv = new THREE.Group(); piv.position.set(0, -0.62, 0.38); piv.add(needle); gal.add(piv);
  // wires from the coil ends to the galvanometer terminals
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x333a44, roughness: 0.6 });
  const termA = new THREE.Vector3(2.4, -1.6, 3.2), termB = new THREE.Vector3(3.8, -1.6, 2.6);
  scene.add(tube([hp(0), new THREE.Vector3(X0 - 0.1, -1.4, 0.6), new THREE.Vector3(0.5, -1.65, 2.6), termA], 0.04, wireMat));
  scene.add(tube([hp(1), new THREE.Vector3(-X0 + 0.3, -1.4, 0.6), new THREE.Vector3(3.6, -1.65, 1.8), termB], 0.04, wireMat));
  // positive direction / normal of the coil
  const nArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-CL / 2 - 0.4, 1.9, 0), CL + 0.8, col("--muted", "#666"), 0.3, 0.2); scene.add(nArrow);
  const nTxt = textSprite("n (+)", css("--muted") || "#666", 0.45); nTxt.position.set(CL / 2 + 0.9, 2.2, 0); scene.add(nTxt);
  // induced poles on the two faces
  const faceL = { N: textSprite("N", "#d1453b", 0.8), S: textSprite("S", "#2f6fd6", 0.8) }, faceR = { N: textSprite("N", "#d1453b", 0.8), S: textSprite("S", "#2f6fd6", 0.8) };
  Object.values(faceL).forEach((s) => { s.position.set(X0 - 0.55, 0, 1.2); scene.add(s); });
  Object.values(faceR).forEach((s) => { s.position.set(-X0 + 0.55, 0, 1.2); scene.add(s); });
  // current dots on the helix
  const dots = []; const dmat = new THREE.MeshBasicMaterial({ color: 0xffd04a });
  for (let k = 0; k < 36; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), dmat); d.userData.u = k / 36; dots.push(d); scene.add(d); }
  // magnet
  const mag = new THREE.Group(); scene.add(mag);
  const nHalf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.62, 0.62), new THREE.MeshStandardMaterial({ color: 0xd1453b, roughness: 0.4 })); nHalf.position.x = -0.55; mag.add(nHalf);
  const sHalf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.62, 0.62), new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: 0.4 })); sHalf.position.x = 0.55; mag.add(sHalf);
  const tN = textSprite("N", "#ffffff", 0.42); tN.position.set(-0.6, 0, 0.33); mag.add(tN); const tS = textSprite("S", "#ffffff", 0.42); tS.position.set(0.6, 0, 0.33); mag.add(tS);
  const lines = fieldLines(col("--chap", "#5b45c4")); mag.add(lines);
  // state
  const P = { N: 200, v: 4 }; let xm = 6.5, vm = 0, flip = false, target = null, through = false, t = 0, hist = [], phiPrev = null, slow = 1;
  ["N", "v"].forEach((n) => L.bindRange(root, n, (v) => (P[n] = v)));
  const PHI1 = 1e-5;                         // Wb per turn when the magnet is at the centre (B·S ≈ 0.03 T × 3.3 cm²)
  const f = (x) => 1 / Math.pow(1 + (x / 1.5) ** 2, 1.5);
  const phiOf = (x) => (flip ? 1 : -1) * P.N * PHI1 * f(x);  // N pole on the −x side: field through the coil along −x
  const go = (to, thr) => { target = to; through = !!thr; };
  root.querySelector('[data-act="in"]').addEventListener("click", () => go(0));
  root.querySelector('[data-act="out"]').addEventListener("click", () => go(6.5));
  root.querySelector('[data-act="through"]').addEventListener("click", () => { xm = 7; go(-7, true); });
  root.querySelector('[data-act="flip"]').addEventListener("click", () => { flip = !flip; mag.rotation.y = flip ? PI : 0; phiPrev = null; });
  root.querySelector('[data-act="lines"]').addEventListener("click", () => (lines.visible = !lines.visible));
  root.querySelector('[data-act="slow"]').addEventListener("click", (e) => { slow = slow === 1 ? 0.3 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion" : "🐇 Real speed"; });
  // drag the magnet along the axis
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let dragging = false;
  const pick = (e) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); };
  const plane = () => { const n = new THREE.Vector3(0, camera.position.y, camera.position.z).normalize(); return new THREE.Plane(n, 0); };
  renderer.domElement.addEventListener("pointerdown", (e) => { pick(e); if (ray.intersectObjects([nHalf, sHalf]).length) { dragging = true; cam.lock = true; target = null; renderer.domElement.setPointerCapture(e.pointerId); e.preventDefault(); } });
  renderer.domElement.addEventListener("touchstart", (e) => { pick(e.touches[0]); if (ray.intersectObjects([nHalf, sHalf]).length) e.preventDefault(); }, { passive: false });
  renderer.domElement.addEventListener("pointermove", (e) => {
    pick(e); if (!dragging) { renderer.domElement.style.cursor = ray.intersectObjects([nHalf, sHalf]).length ? "grab" : (e.pointerType === "mouse" ? "move" : ""); return; }
    const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane(), p)) xm = clamp(p.x, -7, 7.5);
  });
  const end = () => { dragging = false; cam.lock = false; }; renderer.domElement.addEventListener("pointerup", end); renderer.domElement.addEventListener("pointercancel", end);
  let last = 0, xPrev = xm, eS = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) * slow : 0; last = ts; t += dt;
    if (target !== null && !dragging) {
      const dir = Math.sign(target - xm), step = P.v * dt;
      if (Math.abs(target - xm) <= step) { xm = target; target = null; } else xm += dir * step;
    }
    mag.position.x = xm;
    const phi = phiOf(xm);
    let e = 0; if (dt > 0 && phiPrev !== null) e = -(phi - phiPrev) / dt; phiPrev = phi;
    eS += (e - eS) * Math.min(1, dt * 25);                      // smoothing for the display (finger drags are jerky)
    const Rt = 50, i = eS / Rt;                                 // total resistance of the circuit 50 Ω
    piv.rotation.z = -clamp(i * 1e6 / 100, -1, 1) * PI / 3;      // ±100 µA full scale
    dots.forEach((d) => { d.userData.u = (d.userData.u + dt * clamp(i * 1e5, -6, 6) * 0.05 + 1) % 1; d.position.copy(hp(d.userData.u)).multiplyScalar(1).add(new THREE.Vector3(0, 0, 0)); d.position.y *= 1.05; d.position.z *= 1.05; d.visible = Math.abs(i) > 2e-6; });
    const op = clamp(Math.abs(i) * 1e6 / 25, 0, 1), rightN = eS > 0;    // e > 0: current along +, B' along +x: right face N
    faceR.N.material.opacity = rightN ? op : 0; faceR.S.material.opacity = rightN ? 0 : op; faceL.S.material.opacity = rightN ? op : 0; faceL.N.material.opacity = rightN ? 0 : op;
    hist.push([t, phi * 1000, eS * 1000]); while (hist.length && hist[0][0] < t - 6) hist.shift();
    const vNow = dt > 0 ? (xm - xPrev) / dt : 0; xPrev = xm; vm = vNow;
    renderer.render(scene, camera);
    const pm = P.N * PHI1 * 1000;
    hud([{ data: hist.map((h) => [h[0], h[1]]), color: css("--chap"), label: "Φ (mWb)", max: pm * 1.1 }, { data: hist.map((h) => [h[0], h[2]]), color: css("--accent"), label: "e = −dΦ/dt (mV)", max: Math.max(5, pm * P.v * 0.9) }], 6, t, "last 6 s");
    chips(out, [["Φ =", F(phi * 1000, 3) + " mWb"], ["e =", F(eS * 1000, 2) + " mV", Math.abs(eS) > 1e-5 ? (eS > 0 ? "good" : "bad") : ""], ["i =", F(i * 1e6, 1) + " µA"],
      ["magnet:", Math.abs(vm) < 0.05 ? "at rest → no current" : (vm < 0 ? "moving towards −x" : "moving towards +x")]]);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ================================================= 2. rod on rails */
function railsLab(root) {
  const cam = { r: 17.5, yaw: 0.3, pitch: 0.68 };
  const { renderer, scene, camera } = base(root, cam, new THREE.Vector3(5.5, 0, 0));
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  const board = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 7), new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.9 })); board.position.set(5.5, -0.4, 0); scene.add(board);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.85, roughness: 0.3 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xc8743a, metalness: 0.8, roughness: 0.3 });
  const LEN = 12;  // rails length in scene units (1 unit = 10 cm)
  const railA = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, LEN, 12), steel), railB = railA.clone();
  railA.rotation.z = railB.rotation.z = PI / 2; scene.add(railA); scene.add(railB);
  const endBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 10), steel); scene.add(endBar);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc23d, emissiveIntensity: 0, transparent: true, opacity: 0.9 })); scene.add(lamp);
  const glow = new THREE.PointLight(0xffc23d, 0, 6); scene.add(glow);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 16), copper); rod.rotation.x = PI / 2; scene.add(rod);
  const area = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xe0a526, transparent: true, opacity: 0.28, side: THREE.DoubleSide })); area.rotation.x = -PI / 2; area.position.y = 0.02; scene.add(area);
  // field: vertical arrows (upward)
  const fieldG = new THREE.Group(); scene.add(fieldG);
  const fm = new THREE.MeshBasicMaterial({ color: col("--chap", "#5b45c4"), transparent: true, opacity: 0.55 });
  for (let x = -1; x <= 12.5; x += 1.5) for (let z = -3; z <= 3; z += 1.5) {
    const a = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), fm); sh.position.y = 0.5; a.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 10), fm); hd.position.y = 1.1; a.add(hd); a.position.set(x, -0.2, z); fieldG.add(a);
  }
  const bTxt = textSprite("B ↑", css("--chap") || "#5b45c4", 0.7); bTxt.position.set(12.6, 1.6, -3); scene.add(bTxt);
  const dots = []; const dmat = new THREE.MeshBasicMaterial({ color: 0xffd04a });
  for (let k = 0; k < 30; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), dmat); d.userData.u = k / 30; dots.push(d); scene.add(d); }
  const fOp = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, col("--ok", "#1f7a4d"), 0.35, 0.22), fLap = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xd1453b, 0.35, 0.22);
  scene.add(fOp); scene.add(fLap);
  const tOp = textSprite("F", css("--ok") || "#1f7a4d", 0.5), tLap = textSprite("F_L", "#d1453b", 0.5); scene.add(tOp); scene.add(tLap);
  const P = { B: 0.5, l: 20, R: 2, v: 1.5 }; const m = 0.01, SLOW = 0.3;   // shown in slow motion (×0.3)
  ["B", "l", "R", "v"].forEach((n) => L.bindRange(root, n, (v) => (P[n] = v)));
  let x = 0.15, v = 0, mode = "stop", t = 0, hist = [], dirSign = 1;
  const play = root.querySelector('[data-act="drive"]'), coast = root.querySelector('[data-act="coast"]');
  play.addEventListener("click", () => { mode = mode === "drive" ? "stop" : "drive"; if (x >= 1.15) x = 0.15; });
  coast.addEventListener("click", () => { x = 0.15; v = 0.4; mode = "coast"; hist = []; });
  root.querySelector('[data-act="reset"]').addEventListener("click", () => { x = 0.15; v = 0; mode = "stop"; hist = []; dirSign = 1; });
  root.querySelector('[data-act="reverse"]').addEventListener("click", () => { dirSign = -dirSign; if (mode === "stop") mode = "drive"; });
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) * SLOW : 0; last = ts; t += dt;
    const l = P.l / 100, W = P.l * 0.18;                 // rails spacing drawn (scene)
    if (mode === "drive") { v = dirSign * P.v; }
    else if (mode === "coast") { const sub = 6; for (let k = 0; k < sub; k++) { v += -(P.B * P.B * l * l * v / P.R) / m * dt / sub; } if (Math.abs(v) < 0.005) { v = 0; mode = "stop"; } }
    else v = 0;
    x += v * dt; if (x > 1.15) { x = 1.15; mode = "stop"; v = 0; } if (x < 0.05) { x = 0.05; mode = "stop"; v = 0; }
    const phi = P.B * l * x, e = -P.B * l * v, i = e / P.R, FL = -P.B * P.B * l * l * v / P.R;   // Laplace force (algebraic, along x)
    // scene update
    const X = x * 10;
    railA.position.set(LEN / 2 - 0.5, 0, -W / 2); railB.position.set(LEN / 2 - 0.5, 0, W / 2);
    endBar.scale.y = W; endBar.rotation.x = PI / 2; endBar.position.set(-0.5, 0, 0);
    lamp.position.set(-0.5, 0.45, 0); const Pj = P.R * i * i; lamp.material.emissiveIntensity = clamp(Pj / 0.15, 0, 2.2); glow.intensity = clamp(Pj / 0.05, 0, 6); glow.position.copy(lamp.position);
    rod.scale.y = W + 0.6; rod.position.set(X, 0.12, 0);
    area.scale.set(X + 0.5, W, 1); area.position.x = (X - 0.5) / 2;
    const loopLen = 2 * (X + 0.5) + 2 * W;
    dots.forEach((d) => {
      d.userData.u = (d.userData.u + dt * clamp(i * 4, -3, 3) / loopLen * 3 + 1) % 1;   // i > 0: anticlockwise seen from above (positive direction)
      let s = d.userData.u * loopLen; const a = X + 0.5; let px, pz;
      if (s < a) { px = -0.5 + s; pz = W / 2; } else if ((s -= a) < W) { px = X; pz = W / 2 - s; } else if ((s -= W) < a) { px = X - s; pz = -W / 2; } else { s -= a; px = -0.5; pz = -W / 2 + s; }
      d.position.set(px, 0.2, pz); d.visible = Math.abs(i) > 1e-4;
    });
    const fsc = (f) => clamp(Math.abs(f) * 25, 0.4, 3);
    fOp.visible = tOp.visible = mode === "drive" && Math.abs(v) > 0; fLap.visible = tLap.visible = Math.abs(v) > 0;
    if (fOp.visible) { fOp.position.set(X, 0.35, 0.6); fOp.setDirection(new THREE.Vector3(Math.sign(-FL) || 1, 0, 0)); fOp.setLength(fsc(FL), 0.35, 0.22); tOp.position.set(X + Math.sign(-FL) * (fsc(FL) + 0.4), 0.9, 0.6); }
    if (fLap.visible) { fLap.position.set(X, 0.35, -0.6); fLap.setDirection(new THREE.Vector3(Math.sign(FL) || -1, 0, 0)); fLap.setLength(fsc(FL), 0.35, 0.22); tLap.position.set(X + Math.sign(FL) * (fsc(FL) + 0.5), 0.9, -0.6); }
    hist.push([t, phi * 1000, e * 1000, v]); while (hist.length && hist[0][0] < t - 2) hist.shift();
    renderer.render(scene, camera);
    hud([{ data: hist.map((h) => [h[0], h[1]]), color: css("--chap"), label: "Φ = B·ℓ·x (mWb)", max: P.B * l * 1.2 * 1000 }, { data: hist.map((h) => [h[0], h[2]]), color: css("--accent"), label: "e = −B·ℓ·v (mV)", max: Math.max(50, P.B * l * 3 * 1000) },
      { data: hist.map((h) => [h[0], h[3]]), color: css("--ok"), label: "v (m/s)", max: 3 }], 2, t, mode === "coast" ? "let go: the Laplace force brakes the rod · slow motion ×0.3" : "slow motion ×0.3");
    chips(out, [["x =", F(x * 100, 1) + " cm"], ["v =", F(v, 2) + " m/s"], ["e =", F(e * 1000, 1) + " mV", Math.abs(e) > 1e-6 ? (e > 0 ? "good" : "bad") : ""], ["i =", F(i * 1000, 1) + " mA"],
      ["F_L =", F(Math.abs(FL) * 1000, 2) + " mN (opposes v)"], ["R·i² =", F(Pj * 1000, 2) + " mW"]]);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ================================================= 3. alternator */
function altLab(root) {
  const cam = { r: 13, yaw: 0.6, pitch: 0.35 };
  const { renderer, scene, camera } = base(root, cam, new THREE.Vector3(0, 0.2, 0));
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  const baseM = new THREE.Mesh(new THREE.BoxGeometry(12, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.7 })); baseM.position.y = -2.4; scene.add(baseM);
  const poleN = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 3), new THREE.MeshStandardMaterial({ color: 0xd1453b, roughness: 0.4 })); poleN.position.set(-3.4, 0, 0); scene.add(poleN);
  const poleS = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 3), new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: 0.4 })); poleS.position.set(3.4, 0, 0); scene.add(poleS);
  const tN = textSprite("N", "#fff", 0.8); tN.position.set(-3.4, 0, 1.6); scene.add(tN); const tS = textSprite("S", "#fff", 0.8); tS.position.set(3.4, 0, 1.6); scene.add(tS);
  const fl = new THREE.LineBasicMaterial({ color: col("--chap", "#5b45c4"), transparent: true, opacity: 0.6 });
  for (let y = -1.2; y <= 1.21; y += 0.6) for (let z = -1.2; z <= 1.21; z += 0.6) {
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.7, y, z), new THREE.Vector3(2.7, y, z)]), fl));
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), new THREE.MeshBasicMaterial({ color: col("--chap", "#5b45c4") })); c.rotation.z = -PI / 2; c.position.set(1.9, y, z); scene.add(c);
  }
  const bTxt = textSprite("B", css("--chap") || "#5b45c4", 0.6); bTxt.position.set(0, 1.9, -1.6); scene.add(bTxt);
  // rotating coil group
  const rot = new THREE.Group(); scene.add(rot);
  const copper = new THREE.MeshStandardMaterial({ color: 0xc8743a, metalness: 0.8, roughness: 0.3 });
  const Wc = 2.2, Hc = 2.0;
  for (let k = 0; k < 4; k++) { const d = (k - 1.5) * 0.06; const pts = [new THREE.Vector3(d, -Hc / 2, -Wc / 2), new THREE.Vector3(d, Hc / 2, -Wc / 2), new THREE.Vector3(d, Hc / 2, Wc / 2), new THREE.Vector3(d, -Hc / 2, Wc / 2)];
    const curve = new THREE.CurvePath(); for (let j = 0; j < 4; j++) curve.add(new THREE.LineCurve3(pts[j], pts[(j + 1) % 4]));
    rot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.045, 6, true), copper)); }
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 12), new THREE.MeshStandardMaterial({ color: 0xbbbbbb, metalness: 0.8 })); shaft.position.y = -0.6; rot.add(shaft);
  const nArr = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0), 1.8, 0xc0262d, 0.3, 0.2); rot.add(nArr);
  const nT = textSprite("n", "#c0262d", 0.5); nT.position.set(2.1, 0.2, 0); rot.add(nT);
  // slip rings + lamp
  const ringM = new THREE.MeshStandardMaterial({ color: 0xd9b45a, metalness: 0.9, roughness: 0.25 });
  [-1.75, -2.05].forEach((y) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 24), ringM); r.rotation.x = PI / 2; r.position.y = y; scene.add(r); });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc23d, emissiveIntensity: 0, transparent: true, opacity: 0.9 })); lamp.position.set(1.6, -1.7, 2.3); scene.add(lamp);
  const glow = new THREE.PointLight(0xffc23d, 0, 5); glow.position.copy(lamp.position); scene.add(glow);
  const wm = new THREE.MeshStandardMaterial({ color: 0x222831 });
  scene.add(tube([new THREE.Vector3(0.3, -1.75, 0), new THREE.Vector3(0.9, -1.9, 1.2), new THREE.Vector3(1.5, -2.1, 2.2)], 0.035, wm));
  scene.add(tube([new THREE.Vector3(0.3, -2.05, 0), new THREE.Vector3(1.2, -2.2, 1.0), new THREE.Vector3(1.8, -2.1, 2.3)], 0.035, wm));
  const P = { w: 6, N: 100, B: 0.1 }; const S = 0.04 * 0.05;   // coil 4 cm × 5 cm
  ["w", "N", "B"].forEach((n) => L.bindRange(root, n, (v) => (P[n] = v)));
  let ang = 0, run = true, t = 0, hist = [], slow = 1;
  const playB = root.querySelector('[data-act="play"]');
  playB.addEventListener("click", () => { run = !run; playB.textContent = run ? "❚❚ Pause" : "▶ Turn"; });
  root.querySelector('[data-act="slow"]').addEventListener("click", (e) => { slow = slow === 1 ? 0.2 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion" : "🐇 Real speed"; });
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) * slow : 0; last = ts;
    if (run) { ang += P.w * dt; t += dt; }
    rot.rotation.y = -ang;                                    // n turns in the horizontal plane; θ = (n, B) = ωt
    const phi = P.N * P.B * S * Math.cos(ang), e = P.N * P.B * S * P.w * Math.sin(ang), Em = P.N * P.B * S * P.w;
    lamp.material.emissiveIntensity = clamp((e / 0.12) ** 2, 0, 2.2); glow.intensity = clamp((e / 0.12) ** 2 * 4, 0, 5);
    if (run) { hist.push([t, phi * 1000, e * 1000]); while (hist.length && hist[0][0] < t - 3) hist.shift(); }
    renderer.render(scene, camera);
    hud([{ data: hist.map((h) => [h[0], h[1]]), color: css("--chap"), label: "Φ = N·B·S·cos ωt (mWb)", max: P.N * P.B * S * 1000 * 1.15 }, { data: hist.map((h) => [h[0], h[2]]), color: css("--accent"), label: "e = N·B·S·ω·sin ωt (mV)", max: Math.max(1, Em * 1000 * 1.15) }], 3, t, "oscilloscope · last 3 s");
    chips(out, [["θ = ωt =", Math.round(((ang * 180 / PI) % 360 + 360) % 360) + "°"], ["Φ =", F(phi * 1000, 3) + " mWb"], ["e =", F(e * 1000, 1) + " mV", e > 0 ? "good" : "bad"],
      ["Em = N·B·S·ω =", F(Em * 1000, 1) + " mV"], ["f = ω/2π =", F(P.w / (2 * PI), 2) + " Hz"]]);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ================================================= lazy start */
const started = {};
function start() {
  [["sim3d-coil", coilLab], ["sim3d-rails", railsLab], ["sim3d-alt", altLab]].forEach(([id, fn]) => {
    const el = document.getElementById(id);
    if (!el || started[id] || !visible(el)) return;
    started[id] = true;
    if (!webglOK()) { el.querySelector(".stage").innerHTML = '<p class="muted" style="padding:20px">3D is not available on this device; the 2D models show the same physics.</p>'; return; }
    try { fn(el); } catch (e) { console.error(e); el.querySelector(".stage").innerHTML = '<p class="muted" style="padding:20px">3D could not start on this device.</p>'; }
  });
}
window.addEventListener("lsp-open", () => setTimeout(start, 40));
window.addEventListener("lsp-panel", () => setTimeout(start, 40));
if (document.readyState !== "loading") setTimeout(start, 60); else document.addEventListener("DOMContentLoaded", () => setTimeout(start, 60));
