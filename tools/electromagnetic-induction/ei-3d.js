/* =========================================================
   Electromagnetic Induction — 3D labs (three.js, self-hosted)
   Every slider changes what you SEE, not only a number.
   #sim3d-flux  : a loop in a field — count the field lines crossing it (Φ = NBS cos θ)
   #sim3d-coil  : magnet, coil and centre-zero galvanometer (Faraday's experiment)
   #sim3d-lenz  : Lenz detective (predict the induced pole and current)
   #sim3d-tube  : a magnet falling in a plastic tube and in a copper tube
   #sim3d-rails : conducting rod on rails (drive it, launch it, or drag it by hand)
   #sim3d-plane : the e.m.f. between the wing tips of a plane
   #sim3d-frame : a frame crossing a field region
   #sim3d-alt   : rotating coil between two poles (the alternator)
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
const RED = 0xd1453b, BLUE = 0x2f6fd6, GOLD = 0xffc23d, COPPER = 0xc8743a, VIOLET = 0x6d5ae6;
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
function tube(points, r, mat, closed) {
  const curve = new THREE.CatmullRomCurve3(points, !!closed, "catmullrom", 0.05);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), r, 8, !!closed), mat);
}
function arrowMesh(color, opacity) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, transparent: opacity < 1, opacity });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), m); sh.position.y = 0.5; g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 14), m); hd.position.y = 1.0; g.add(hd);
  g.userData.m = m; g.userData.sh = sh; g.userData.hd = hd;
  g.setLen = (len) => { sh.scale.y = Math.max(0.01, len - 0.25); sh.position.y = (len - 0.25) / 2; hd.position.y = len - 0.15; };
  return g;
}
function orbit(camera, dom, target, state) {
  let down = null;
  const apply = () => {
    const { r, yaw, pitch } = state;
    camera.position.set(target.x + r * Math.cos(pitch) * Math.sin(yaw), target.y + r * Math.sin(pitch), target.z + r * Math.cos(pitch) * Math.cos(yaw));
    camera.lookAt(target);
  };
  dom.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || state.lock) return; down = [e.clientX, e.clientY, state.yaw, state.pitch]; });
  window.addEventListener("pointermove", (e) => { if (!down || state.lock) return; state.yaw = down[2] - (e.clientX - down[0]) * 0.008; state.pitch = clamp(down[3] + (e.clientY - down[1]) * 0.006, -0.3, 1.45); apply(); });
  window.addEventListener("pointerup", () => (down = null));
  apply(); return apply;
}
function base(root, camState, target, ratio) {
  const host = root.querySelector(".stage");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement); renderer.domElement.style.touchAction = "pan-y";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 2, 0.1, 300);
  if (host.clientWidth < 560) camState.r *= 1.35;
  const applyCam = orbit(camera, renderer.domElement, target, camState);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8090a0, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(6, 12, 8); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xbfb4ff, 0.6); rim.position.set(-8, 4, -6); scene.add(rim);
  const rr = ratio || [0.5, 0.8];
  const size = () => { const w = host.clientWidth, h = Math.round(w * (w < 560 ? rr[1] : rr[0])); host.style.height = h + "px"; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(host); size();
  root.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", () => { const v = JSON.parse(b.dataset.cam); [camState.r, camState.yaw, camState.pitch] = v; if (host.clientWidth < 560) camState.r *= 1.35; applyCam(); }));
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (e) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray; };
  return { renderer, scene, camera, applyCam, host, pick };
}
/* grab an object with the mouse or a finger; onMove(ray) is called while dragging */
function grab(ctx, cam, targets, onMove, onEnd) {
  const dom = ctx.renderer.domElement; let dragging = false;
  const hit = (e) => ctx.pick(e).intersectObjects(targets(), true).length > 0;
  dom.addEventListener("pointerdown", (e) => { if (hit(e)) { dragging = true; cam.lock = true; dom.setPointerCapture(e.pointerId); e.preventDefault(); onMove(ctx.pick(e), e, true); } });
  dom.addEventListener("touchstart", (e) => { if (hit(e.touches[0])) e.preventDefault(); }, { passive: false });
  dom.addEventListener("pointermove", (e) => { if (!dragging) { if (e.pointerType === "mouse") dom.style.cursor = hit(e) ? "grab" : "move"; return; } onMove(ctx.pick(e), e, false); });
  const end = () => { if (dragging) { dragging = false; cam.lock = false; onEnd && onEnd(); } };
  dom.addEventListener("pointerup", end); dom.addEventListener("pointercancel", end);
  return () => dragging;
}
function hudPlot(hud) {
  let hg = null;
  const size = () => { hg = L.canvas(hud, +hud.dataset.aspect); };
  size(); new ResizeObserver(() => size()).observe(hud.parentElement);
  const draw = function (traces, win, tNow, note) {
    if (!hg) return; const ctx = hg.ctx, W = hg.w, H = hg.h, c = { muted: css("--muted"), grid: css("--grid") };
    ctx.clearRect(0, 0, W, H);
    const l = 8, r = W - 8, rows = traces.length, rh = (H - 8) / rows;
    traces.forEach((tr, k) => {
      const t0 = rh * k + 6, b0 = t0 + rh - 10, mid = tr.pos ? b0 - 2 : (t0 + b0) / 2, A = (tr.pos ? (b0 - t0 - 14) : (b0 - t0) / 2) / (tr.max || 1);
      ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(l, mid); ctx.lineTo(r, mid); ctx.stroke();
      ctx.strokeStyle = tr.color; ctx.lineWidth = 2.4; ctx.beginPath(); let first = true;
      const X = tr.x0 !== undefined ? (t) => l + (t - tr.x0) / (tr.x1 - tr.x0) * (r - l) : (t) => r - (tNow - t) / win * (r - l);
      tr.data.forEach(([t, v]) => { const x = X(t); if (x < l - 1 || x > r + 1) return; const y = mid - clamp(v, -tr.max, tr.max) * A; first ? ctx.moveTo(x, y) : ctx.lineTo(x, y); first = false; });
      ctx.stroke();
      if (tr.cursor !== undefined) { const x = X(tr.cursor); ctx.strokeStyle = "#d1453b"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x, t0); ctx.lineTo(x, b0); ctx.stroke(); ctx.setLineDash([]); }
      if (tr.dot) { const x = X(tr.dot[0]), y = mid - clamp(tr.dot[1], -tr.max, tr.max) * A; ctx.fillStyle = tr.color; ctx.beginPath(); ctx.arc(x, y, 5, 0, 2 * PI); ctx.fill(); }
      ctx.fillStyle = tr.color; ctx.font = "700 12px Atkinson Hyperlegible, system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(tr.label, l + 4, t0);
      if (tr.ticks) tr.ticks.forEach(([v, s]) => { const x = X(v); ctx.fillStyle = c.muted; ctx.font = "11px Atkinson Hyperlegible, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText(s, x, b0 - 12); });
    });
    if (note && W > 520) { ctx.fillStyle = c.muted; ctx.font = "12px Atkinson Hyperlegible, system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "top"; ctx.fillText(note, r - 4, 6); }
  };
  return draw;
}
function fieldLines(color) {   // dipole field lines of a bar magnet along x (local frame)
  const g = new THREE.Group(), mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 });
  [0.9, 1.35, 2.0, 2.9, 4.2].forEach((r0) => {
    const pts = [];
    for (let i = 0; i <= 80; i++) { const th = 0.12 + (PI - 0.24) * i / 80, r = r0 * Math.sin(th) ** 2; pts.push(new THREE.Vector2(r * Math.cos(th), r * Math.sin(th))); }
    for (let k = 0; k < 6; k++) { const a = k * PI / 3; g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x * 1.15, p.y * Math.cos(a), p.y * Math.sin(a)))), mat)); }
  });
  return g;
}
function barMagnet(len, thick, nAtMinusX) {
  const g = new THREE.Group();
  const n = new THREE.Mesh(new THREE.BoxGeometry(len / 2, thick, thick), new THREE.MeshStandardMaterial({ color: RED, roughness: 0.35, metalness: 0.1 }));
  const s = new THREE.Mesh(new THREE.BoxGeometry(len / 2, thick, thick), new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.35, metalness: 0.1 }));
  n.position.x = (nAtMinusX ? -1 : 1) * len / 4; s.position.x = -n.position.x; g.add(n); g.add(s);
  const tN = textSprite("N", "#ffffff", thick * 0.55); tN.position.set(n.position.x, 0, thick / 2 + 0.02); g.add(tN);
  const tS = textSprite("S", "#ffffff", thick * 0.55); tS.position.set(s.position.x, 0, thick / 2 + 0.02); g.add(tS);
  g.userData.parts = [n, s];
  return g;
}
const copperMat = () => new THREE.MeshStandardMaterial({ color: COPPER, metalness: 0.75, roughness: 0.32, emissive: 0x000000 });
function lamp(scene, pos) {
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: GOLD, emissiveIntensity: 0, transparent: true, opacity: 0.92 }));
  bulb.position.copy(pos); scene.add(bulb);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, depthWrite: false }));
  halo.position.copy(pos); scene.add(halo);
  const glow = new THREE.PointLight(GOLD, 0, 7); glow.position.copy(pos); scene.add(glow);
  return (p) => { p = clamp(p, 0, 1); bulb.material.emissiveIntensity = 2.4 * p; halo.material.opacity = 0.22 * p; halo.scale.setScalar(0.8 + 0.5 * p); glow.intensity = 6 * p; };
}

/* ================================================= 1. FLUX — count the field lines through the loop */
function fluxLab(root) {
  const cam = { r: 13, yaw: 0.9, pitch: 0.32 };
  const ctx = base(root, cam, new THREE.Vector3(0, 0, 0), [0.52, 0.85]);
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), hudEl = root.querySelector("canvas.hud"); let hg = L.canvas(hudEl, +hudEl.dataset.aspect);
  new ResizeObserver(() => (hg = L.canvas(hudEl, +hudEl.dataset.aspect))).observe(hudEl.parentElement);
  const thIn = root.querySelector('input[name="th"]'), spinB = root.querySelector('[data-act="spin"]');
  let dirty = true, r = 1;
  const P = { th: 30, B: 0.2, S: 100, N: 5 }; let rev = false, spin = false, geo = 30, syncing = false;
  ["B", "S", "N"].forEach((n) => L.bindRange(root, n, (v) => { P[n] = v; dirty = true; }));
  L.bindRange(root, "th", (v) => { if (!syncing) { geo = v; spin = false; if (spinB) spinB.textContent = "⟳ Turn the loop"; } dirty = true; });

  root.querySelector('[data-act="flip"]').addEventListener("click", () => { rev = !rev; dirty = true; });
  spinB.addEventListener("click", () => { spin = !spin; spinB.textContent = spin ? "❚❚ Stop turning" : "⟳ Turn the loop"; });
  // field lines: faint lines for all, bright tubes + glowing dots for the ones crossing the loop
  const X0 = -5.5, X1 = 5.5, HALF = 3.2;
  const faint = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.35 })); scene.add(faint);
  const MAXI = 600;
  const heads = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.24, 10), new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.6 }), MAXI); scene.add(heads);
  const hot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.028, 0.028, X1 - X0, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXI); scene.add(hot);
  const pts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXI); scene.add(pts);
  const bTxt = textSprite("B", css("--chap") || "#5b45c4", 0.6); bTxt.position.set(X1 + 0.4, HALF + 0.3, 0); scene.add(bTxt);
  // the loop
  const loop = new THREE.Group(); scene.add(loop);
  let rings = [], disk = null;
  const nArrow = arrowMesh(RED, 1); nArrow.rotation.z = -PI / 2; loop.add(nArrow);
  const nTxt = textSprite("n", "#d1453b", 0.5); loop.add(nTxt);
  const plus = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0x222831 })); loop.add(plus);
  const plusTxt = textSprite("+", "#222831", 0.55); loop.add(plusTxt);
  const nLab = textSprite("", "#c8743a", 0.42, "rgba(255,255,255,.85)"); scene.add(nLab);
  function buildLoop() {
    rings.forEach((m) => loop.remove(m)); rings = []; if (disk) loop.remove(disk);
    r = Math.sqrt(P.S / PI) * 0.3;                     // 1 unit = 3.33 cm  (S in cm²)
    const k = clamp(Math.round(P.N), 1, 12);
    for (let i = 0; i < k; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 10, 72), copperMat()); m.rotation.y = PI / 2; m.position.x = (i - (k - 1) / 2) * 0.05; loop.add(m); rings.push(m); }
    disk = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); disk.rotation.y = PI / 2; loop.add(disk);
    nArrow.setLen(r + 1.3); nTxt.position.set(r + 1.6, 0.25, 0);
    plus.position.set(0, r, 0); plusTxt.position.set(0, r + 0.45, 0);
    nLab.setText(P.N > 12 ? `${P.N} turns (12 drawn)` : `${P.N} turn${P.N > 1 ? "s" : ""}`);
  }
  let lastBuildKey = "";
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zAxis = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -PI / 2);
  let crossing = 0;
  function rebuild() {
    const key = P.S + "|" + P.N; if (key !== lastBuildKey) { buildLoop(); lastBuildKey = key; }
    const thG = geo * PI / 180;                      // angle of rotation of the loop (its axis makes thG with +x)
    loop.rotation.y = -thG;                           // turns about the vertical axis
    const dirN = rev ? -1 : 1;
    nArrow.rotation.set(0, 0, dirN > 0 ? -PI / 2 : PI / 2); nTxt.position.x = dirN * (r + 1.6);
    plus.rotation.set(dirN > 0 ? PI / 2 : -PI / 2, 0, 0);      // tangent at the top: +z for n = +x, −z for n = −x
    // field-line grid: density grows with B
    const n = clamp(Math.round(5 + 8 * (P.B - 0.05) / 0.45), 5, 13), d = 2 * HALF / (n - 1);
    const pos = []; let hi = 0, hc = 0; crossing = 0;
    const nx = Math.cos(thG), nz = Math.sin(thG);      // axis of the loop (world): rotation.y = −θ maps +x to (cos θ, 0, sin θ)
    const sign = Math.sign(nx * dirN) || 0;
    const hotCol = new THREE.Color(sign >= 0 ? 0x1fae63 : 0xe0443a);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const y = -HALF + i * d, z = -HALF + j * d;
      // intersection of the line (x, y, z) with the plane of the loop: x·nx + z·nz = 0
      let inside = false, xi = 0;
      if (Math.abs(nx) > 1e-4) { xi = -z * nz / nx; inside = Math.hypot(xi, y, z) < r && Math.abs(xi) < X1; }
      if (inside) {
        m4.compose(v3.set(0, y, z), zAxis, one); hot.setMatrixAt(hc, m4); hot.setColorAt(hc, hotCol);
        m4.compose(v3.set(xi, y, z), q.identity(), one); pts.setMatrixAt(hc, m4); pts.setColorAt(hc, hotCol); hc++; crossing++;
      } else pos.push(X0, y, z, X1, y, z);
      m4.compose(v3.set(X1 - 0.1, y, z), zAxis, one); heads.setMatrixAt(hi++, m4);
    }
    faint.geometry.dispose(); faint.geometry = new THREE.BufferGeometry(); faint.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    faint.material.opacity = 0.18 + 0.5 * P.B; heads.material.opacity = 0.3 + 0.9 * P.B;
    heads.count = hi; hot.count = hc; pts.count = hc;
    heads.instanceMatrix.needsUpdate = hot.instanceMatrix.needsUpdate = pts.instanceMatrix.needsUpdate = true;
    if (hot.instanceColor) hot.instanceColor.needsUpdate = true; if (pts.instanceColor) pts.instanceColor.needsUpdate = true;
    disk.material.opacity = 0.1 + 0.3 * Math.abs(nx);
    nLab.position.set(0, -r - 0.7, 0);
    dirty = false;
  }
  // drag the loop to turn it
  let grabX = 0, grabTh = 0;
  const syncSlider = () => { const f = geo > 180 ? 360 - geo : geo, v = Math.round(f / 5) * 5; if (+thIn.value !== v) { syncing = true; thIn.value = v; thIn.dispatchEvent(new Event("input")); syncing = false; } };
  grab(ctx, cam, () => [...rings, disk], (ray, e, start) => {
    if (start) { grabX = e.clientX; grabTh = geo; spin = false; spinB.textContent = "⟳ Turn the loop"; }
    geo = ((grabTh + (e.clientX - grabX) * 0.6) % 360 + 360) % 360; dirty = true; syncSlider();
  });
  function hud(theta, phi, phiMax) {
    const c = hg.ctx, W = hg.w, H = hg.h; c.clearRect(0, 0, W, H);
    const l = 44, rr = W - 12, t = 10, b = H - 18, mid = (t + b) / 2;
    const X = (a) => l + a / 360 * (rr - l), Y = (v) => mid - v / (phiMax || 1) * (b - t) / 2 * 0.92;
    c.strokeStyle = css("--grid"); c.lineWidth = 1; [0, 90, 180, 270, 360].forEach((a) => { c.beginPath(); c.moveTo(X(a), t); c.lineTo(X(a), b); c.stroke(); });
    c.strokeStyle = css("--muted"); c.beginPath(); c.moveTo(l, mid); c.lineTo(rr, mid); c.stroke();
    c.fillStyle = css("--muted"); c.font = "11px Atkinson Hyperlegible, system-ui, sans-serif"; c.textAlign = "center";
    [0, 90, 180, 270, 360].forEach((a) => c.fillText(a + "°", X(a), b + 12));
    c.textAlign = "right"; c.fillText("+NBS", l - 4, Y(phiMax) + 4); c.fillText("−NBS", l - 4, Y(-phiMax) + 4);
    c.strokeStyle = css("--chap"); c.lineWidth = 2.4; c.beginPath();
    for (let a = 0; a <= 360; a += 3) { const y = Y(phiMax * (rev ? -1 : 1) * Math.cos(a * PI / 180)); a ? c.lineTo(X(a), y) : c.moveTo(X(a), y); } c.stroke();
    c.fillStyle = phi >= 0 ? "#1fae63" : "#e0443a"; c.beginPath(); c.arc(X(theta), Y(phi), 6, 0, 2 * PI); c.fill();
    c.fillStyle = css("--chap"); c.textAlign = "right"; c.font = "700 12px Atkinson Hyperlegible, system-ui, sans-serif"; c.fillText(W > 520 ? "Φ during one full turn of the loop (angle turned)" : "Φ over one full turn", rr - 4, t + 10);
  }
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    if (spin) { geo = (geo + 40 * dt) % 360; dirty = true; syncSlider(); }
    if (dirty) rebuild();
    const cg = Math.cos(geo * PI / 180) * (rev ? -1 : 1), thetaNB = Math.acos(clamp(cg, -1, 1)) * 180 / PI;
    const S = P.S * 1e-4, phi = P.N * P.B * S * cg, phiMax = P.N * P.B * S;
    renderer.render(scene, camera);
    hud(geo, phi, phiMax);
    chips(out, [["Φ = N·B·S·cos θ =", F(phi * 1000, 2) + " mWb", phi > 1e-9 ? "good" : phi < -1e-9 ? "bad" : ""], ["θ = (n, B) =", Math.round(thetaNB) + "°"],
      ["cos θ =", F(Math.cos(thetaNB * PI / 180), 3)], ["field lines crossing the loop:", String(crossing)], Math.abs(Math.cos(thetaNB * PI / 180)) < 0.02 ? ["B parallel to the plane:", "Φ = 0"] : null]);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ================================================= 2. magnet + coil + galvanometer */
function coilLab(root) {
  const cam = { r: 13.5, yaw: 0.55, pitch: 0.42 };
  const ctx = base(root, cam, new THREE.Vector3(0.6, -0.4, 0));
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  const bench = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x9c7a55, roughness: 0.85 })); bench.position.y = -1.9; scene.add(bench);
  const copper = copperMat();
  const CR = 1.05, CL = 2.6, X0 = -CL / 2; let TURNS = 10, coilMesh = null;
  const hp = (t) => new THREE.Vector3(X0 + CL * t, CR * Math.cos(t * TURNS * 2 * PI), CR * Math.sin(t * TURNS * 2 * PI));
  class H extends THREE.Curve { getPoint(t) { return hp(t); } }
  const buildCoil = () => { if (coilMesh) { scene.remove(coilMesh); coilMesh.geometry.dispose(); } coilMesh = new THREE.Mesh(new THREE.TubeGeometry(new H(), TURNS * 50, 0.07, 8, false), copper); scene.add(coilMesh); };
  const former = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.97, CL + 0.3, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.3, side: THREE.DoubleSide }));
  former.rotation.z = PI / 2; scene.add(former);
  // galvanometer
  const gal = new THREE.Group(); gal.position.set(3.2, -1.0, 3.0); gal.rotation.y = 0.4; scene.add(gal);
  gal.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.7), new THREE.MeshStandardMaterial({ color: 0x2e3440, roughness: 0.6 })));
  const dc = document.createElement("canvas"); dc.width = 512; dc.height = 340; const dx = dc.getContext("2d");
  dx.fillStyle = "#f7f4ea"; dx.fillRect(0, 0, 512, 340); dx.strokeStyle = "#222"; dx.fillStyle = "#222"; dx.textAlign = "center"; dx.font = "600 30px sans-serif";
  for (let k = -10; k <= 10; k++) { const a = -PI / 2 + k * (PI / 3) / 10, r1 = 230, r2 = k % 5 ? 212 : 196; dx.lineWidth = k % 5 ? 2 : 4; dx.beginPath(); dx.moveTo(256 + r1 * Math.cos(a), 310 + r1 * Math.sin(a)); dx.lineTo(256 + r2 * Math.cos(a), 310 + r2 * Math.sin(a)); dx.stroke(); if (k % 5 === 0) dx.fillText(String(k * 10), 256 + 176 * Math.cos(a), 318 + 176 * Math.sin(a)); }
  dx.font = "700 26px sans-serif"; dx.fillText("µA", 256, 300); dx.fillStyle = "#c2611b"; dx.fillText("G", 60, 50);
  const dtex = new THREE.CanvasTexture(dc); dtex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.53), new THREE.MeshBasicMaterial({ map: dtex })); face.position.set(0, 0.05, 0.36); gal.add(face);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.95, 0.02), new THREE.MeshBasicMaterial({ color: 0xc0262d })); needle.geometry.translate(0, 0.475, 0);
  const piv = new THREE.Group(); piv.position.set(0, -0.62, 0.38); piv.add(needle); gal.add(piv);
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x333a44, roughness: 0.6 });
  const termA = new THREE.Vector3(2.4, -1.6, 3.2), termB = new THREE.Vector3(3.8, -1.6, 2.6);
  scene.add(tube([new THREE.Vector3(X0, CR, 0), new THREE.Vector3(X0 - 0.1, -1.4, 0.6), new THREE.Vector3(0.5, -1.65, 2.6), termA], 0.04, wireMat));
  scene.add(tube([new THREE.Vector3(-X0, CR, 0), new THREE.Vector3(-X0 + 0.3, -1.4, 0.6), new THREE.Vector3(3.6, -1.65, 1.8), termB], 0.04, wireMat));
  const nArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-CL / 2 - 0.4, 1.9, 0), CL + 0.8, col("--muted", "#666"), 0.3, 0.2); scene.add(nArrow);
  const nTxt = textSprite("n (+)", css("--muted") || "#666", 0.4); nTxt.position.set(CL / 2 + 1.0, 2.2, 0); scene.add(nTxt);
  const faceL = textSprite("N", "#d1453b", 0.8), faceR = textSprite("N", "#d1453b", 0.8);
  faceL.position.set(X0 - 0.55, 0.2, 1.3); faceR.position.set(-X0 + 0.55, 0.2, 1.3); scene.add(faceL); scene.add(faceR);
  const dots = []; const dmat = new THREE.MeshBasicMaterial({ color: GOLD });
  for (let k = 0; k < 53; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), dmat); d.userData.u = k / 53; dots.push(d); scene.add(d); }
  const mag = barMagnet(2.2, 0.62, true); scene.add(mag);
  const lines = fieldLines(col("--chap", "#5b45c4")); mag.add(lines);
  const P = { N: 200, v: 4 }; let xm = 6.5, flip = false, target = null, t = 0, hist = [], phiPrev = null, slow = 1;
  L.bindRange(root, "v", (v) => (P.v = v));
  L.bindRange(root, "N", (v) => { P.N = v; TURNS = clamp(Math.round(v / 20), 3, 20); buildCoil(); });
  const PHI1 = 1e-5;
  const f = (x) => 1 / Math.pow(1 + (x / 1.5) ** 2, 1.5);
  const phiOf = (x) => (flip ? 1 : -1) * P.N * PHI1 * f(x);
  const go = (to) => { target = to; };
  root.querySelector('[data-act="in"]').addEventListener("click", () => go(0));
  root.querySelector('[data-act="out"]').addEventListener("click", () => go(6.5));
  root.querySelector('[data-act="through"]').addEventListener("click", () => { xm = 7; phiPrev = null; go(-7); });
  root.querySelector('[data-act="flip"]').addEventListener("click", () => { flip = !flip; mag.rotation.y = flip ? PI : 0; phiPrev = null; });
  root.querySelector('[data-act="lines"]').addEventListener("click", () => (lines.visible = !lines.visible));
  root.querySelector('[data-act="slow"]').addEventListener("click", (e) => { slow = slow === 1 ? 0.3 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion" : "🐇 Real speed"; });
  const plane = () => new THREE.Plane(new THREE.Vector3(0, camera.position.y, camera.position.z).normalize(), 0);
  const dragging = grab(ctx, cam, () => mag.userData.parts, (ray) => { target = null; const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane(), p)) xm = clamp(p.x, -7, 7.5); });
  let last = 0, eS = 0, xPrev = xm, vm = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) * slow : 0; last = ts; t += dt;
    if (target !== null && !dragging()) { const step = P.v * dt; if (Math.abs(target - xm) <= step) { xm = target; target = null; } else xm += Math.sign(target - xm) * step; }
    mag.position.x = xm;
    const phi = phiOf(xm);
    let e = 0; if (dt > 0 && phiPrev !== null) e = -(phi - phiPrev) / dt; phiPrev = phi;
    eS += (e - eS) * Math.min(1, dt * 25);
    const i = eS / 50;
    piv.rotation.z = -clamp(i * 1e6 / 100, -1, 1) * PI / 3;
    const on = Math.abs(i) > 2e-6;
    dots.forEach((d) => { d.userData.u = (d.userData.u + dt * clamp(i * 1e5, -6, 6) * 0.05 + 1) % 1; const p = hp(d.userData.u); d.position.set(p.x, p.y * 1.06, p.z * 1.06); d.visible = on; });
    copper.emissive.setHex(GOLD); copper.emissiveIntensity = clamp(Math.abs(i) * 1e6 / 120, 0, 0.6);
    const op = clamp(Math.abs(i) * 1e6 / 25, 0, 1), rightN = eS > 0;
    faceR.setText(rightN ? "N" : "S", rightN ? "#d1453b" : "#2f6fd6"); faceL.setText(rightN ? "S" : "N", rightN ? "#2f6fd6" : "#d1453b");
    faceR.material.opacity = faceL.material.opacity = op;
    hist.push([t, phi * 1000, eS * 1000]); while (hist.length && hist[0][0] < t - 6) hist.shift();
    vm = dt > 0 ? (xm - xPrev) / dt : vm; xPrev = xm;
    renderer.render(scene, camera);
    const pm = P.N * PHI1 * 1000;
    hud([{ data: hist.map((h) => [h[0], h[1]]), color: css("--chap"), label: "Φ (mWb)", max: pm * 1.1 }, { data: hist.map((h) => [h[0], h[2]]), color: css("--accent"), label: "e = −dΦ/dt (mV)", max: Math.max(5, pm * P.v * 0.9) }], 6, t, "last 6 s");
    chips(out, [["Φ =", F(phi * 1000, 3) + " mWb"], ["e =", F(eS * 1000, 2) + " mV", Math.abs(eS) > 1e-5 ? (eS > 0 ? "good" : "bad") : ""], ["i =", F(i * 1e6, 1) + " µA"],
      ["N =", P.N + " turns (" + TURNS + " loops drawn)"], ["magnet:", Math.abs(vm) < 0.05 ? "at rest → no current" : (vm < 0 ? "moving towards −x" : "moving towards +x")]]);
    requestAnimationFrame(frame);
  }
  buildCoil(); requestAnimationFrame(frame);
}

/* ================================================= 3. Lenz detective */
function lenzLab(root) {
  const cam = { r: 10.5, yaw: 0.75, pitch: 0.3 };
  const ctx = base(root, cam, new THREE.Vector3(1.8, 0, 0), [0.46, 0.8]);
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), fb = root.querySelector(".lenzfb");
  const table = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 5), new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.9 })); table.position.set(1.6, -1.6, 0); scene.add(table);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(8, 0.08, 0.5), new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.7 })); rail.position.set(4.4, -1.38, 0); scene.add(rail);
  // coil: 7 loops along x, axis x, centred at the origin
  const copper = copperMat(), ringG = new THREE.Group(); scene.add(ringG);
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.08, 12, 64), copper); m.rotation.y = PI / 2; m.position.x = -0.6 + k * 0.2; ringG.add(m); }
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 1.6), new THREE.MeshStandardMaterial({ color: 0x3a3f47 })); stand.position.set(0, -1.32, 0); scene.add(stand);
  // current arrows around the face of the coil that looks at the magnet
  const arrows = [];
  for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 14), new THREE.MeshBasicMaterial({ color: GOLD })); arrows.push(c); scene.add(c); }
  const faceTxt = textSprite("?", "#6b7280", 0.9); faceTxt.position.set(0.9, 1.9, 0); scene.add(faceTxt);
  const bArrow = arrowMesh(VIOLET, 0.9); scene.add(bArrow); bArrow.visible = false;
  const bTxt = textSprite("B′ induced", css("--chap") || "#5b45c4", 0.38); scene.add(bTxt); bTxt.visible = false;
  // magnet on a cart
  let mag = null, pole = "N", motion = "in", t = 0, run = false, guess = {}, revealed = false;
  const fArrow = arrowMesh(0x1f7a4d, 1); scene.add(fArrow); fArrow.visible = false;
  const fTxt = textSprite("", "#1f7a4d", 0.36); scene.add(fTxt); fTxt.visible = false;
  function buildMagnet() { if (mag) scene.remove(mag); mag = barMagnet(2.2, 0.7, pole === "N"); scene.add(mag); }
  const x0 = () => (motion === "in" ? 7 : 2.6), x1 = () => (motion === "in" ? 2.6 : 7);
  function answer() { const repel = motion === "in"; const face = repel ? pole : (pole === "N" ? "S" : "N"); return { face, turn: face === "N" ? "acw" : "cw" }; }
  function mark() {
    root.querySelectorAll("[data-face]").forEach((b) => b.classList.toggle("on", b.dataset.face === guess.face));
    root.querySelectorAll("[data-turn]").forEach((b) => b.classList.toggle("on", b.dataset.turn === guess.turn));
    root.querySelectorAll("[data-pole]").forEach((b) => b.classList.toggle("on", b.dataset.pole === pole));
    root.querySelectorAll("[data-motion]").forEach((b) => b.classList.toggle("on", b.dataset.motion === motion));
  }
  function verdict() {
    const a = answer(), ok = guess.face === a.face && guess.turn === a.turn;
    fb.className = "lenzfb " + (guess.face ? (ok ? "right" : "wrong") : "");
    fb.innerHTML = (guess.face ? (ok ? "✔ Well predicted! " : "✘ Not this time. ") : "") +
      `The ${pole} pole ${motion === "in" ? "approaches" : "moves away"}: the coil must ${motion === "in" ? "repel it" : "hold it back (attract it)"}, so its face becomes a <b>${a.face} face</b> and the induced current turns <b>${a.turn === "acw" ? "anticlockwise" : "clockwise"}</b> as seen from the magnet.`;
  }
  function reset() { t = 0; run = false; revealed = false; guess = {}; fb.className = "lenzfb"; fb.textContent = "Make your two predictions, then press ▶ Play."; buildMagnet(); mark(); }
  root.querySelectorAll("[data-pole]").forEach((b) => b.addEventListener("click", () => { pole = b.dataset.pole; reset(); }));
  root.querySelectorAll("[data-motion]").forEach((b) => b.addEventListener("click", () => { motion = b.dataset.motion; reset(); }));
  root.querySelectorAll("[data-face]").forEach((b) => b.addEventListener("click", () => { guess.face = b.dataset.face; mark(); }));
  root.querySelectorAll("[data-turn]").forEach((b) => b.addEventListener("click", () => { guess.turn = b.dataset.turn; mark(); }));
  root.querySelector("[data-act=play]").addEventListener("click", () => { t = 0; run = true; revealed = true; verdict(); });
  let last = 0, spinA = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    if (run) { t += dt; if (t >= 2.4) { t = 2.4; run = false; } }
    const p = clamp(t / 2.2, 0, 1), ease = p * p * (3 - 2 * p), moving = run && t < 2.2;
    mag.position.set(x0() + (x1() - x0()) * ease, 0, 0);
    const a = answer(), circ = a.face === "N" ? 1 : -1;     // +1: positive circulation about +x (B′ along +x, N face towards the magnet)
    const show = revealed && (moving || t >= 2.2);
    const strength = moving ? clamp(Math.sin(p * PI) * 1.6, 0.25, 1) : (t >= 2.2 ? 0.25 : 0);
    spinA += dt * circ * 3 * (moving ? 1 : 0.25);
    arrows.forEach((c, k) => {
      c.visible = show;
      const ang = spinA + k * PI / 4, y = 1.55 * Math.cos(ang), z = 1.55 * Math.sin(ang);
      c.position.set(0.8, y, z);
      const tang = new THREE.Vector3(0, -Math.sin(ang), Math.cos(ang)).multiplyScalar(circ);   // d/dang of (y, z), times the sense
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tang);
    });
    copper.emissive.setHex(GOLD); copper.emissiveIntensity = show ? 0.45 * strength : 0;
    faceTxt.setText(show ? a.face : "?", show ? (a.face === "N" ? "#d1453b" : "#2f6fd6") : "#6b7280");
    bArrow.visible = bTxt.visible = show; if (show) { bArrow.setLen(2.2); bArrow.rotation.set(0, 0, circ > 0 ? -PI / 2 : PI / 2); bArrow.position.set(circ > 0 ? -1.1 : 1.1, 0, 0); bTxt.position.set(0, 0.55, 0); }
    fArrow.visible = fTxt.visible = show && moving;
    if (fArrow.visible) { const repel = motion === "in"; fArrow.setLen(1.4); fArrow.rotation.set(0, 0, repel ? -PI / 2 : PI / 2); fArrow.position.set(mag.position.x + (repel ? 1.2 : -1.2), 0.75, 0); fTxt.setText(repel ? "repelled" : "held back"); fTxt.position.set(mag.position.x, 1.4, 0); }
    renderer.render(scene, camera);
    chips(out, [["case:", `${pole} pole ${motion === "in" ? "approaching" : "moving away"}`], ["|Φ| through the coil", motion === "in" ? "increases" : "decreases"], ["Lenz: the coil", motion === "in" ? "repels" : "attracts", "good"]]);
    requestAnimationFrame(frame);
  }
  reset(); requestAnimationFrame(frame);
}

/* ================================================= 4. magnet falling in a plastic and a copper tube */
function tubeLab(root) {
  const cam = { r: 13.5, yaw: 0.25, pitch: 0.12 };
  const ctx = base(root, cam, new THREE.Vector3(0, 0.3, 0), [0.55, 1.05]);
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout");
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 5), new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.9 })); floor.position.y = -3.4; scene.add(floor);
  const H = 6, R = 0.45;
  const pvc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.28, roughness: 0.15, side: THREE.DoubleSide })); pvc.position.set(-2.2, 0, 0); scene.add(pvc);
  const cu = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 40, 1, true), new THREE.MeshStandardMaterial({ color: COPPER, metalness: 0.7, roughness: 0.3, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); cu.position.set(2.2, 0, 0); scene.add(cu);
  [[-2.2, "plastic (PVC)", "#55606e"], [2.2, "copper", "#a85a24"]].forEach(([x, s, c]) => { const t = textSprite(s, c, 0.42, "rgba(255,255,255,.88)"); t.position.set(x, -H / 2 + 0.25, 1.1); scene.add(t); });
  const mk = (x) => { const g = new THREE.Group(); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 24), new THREE.MeshStandardMaterial({ color: RED })); top.position.y = 0.15;
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 24), new THREE.MeshStandardMaterial({ color: BLUE })); bot.position.y = -0.15; g.add(top); g.add(bot); g.position.set(x, H / 2 - 0.3, 0); scene.add(g); return g; };
  const ma = mk(-2.2), mb = mk(2.2);
  const eddy = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(R + 0.03, 0.05, 10, 48), new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0 })); m.rotation.x = PI / 2; scene.add(m); return m; });
  const clockA = textSprite("0.00 s", "#55606e", 0.5, "rgba(255,255,255,.9)"), clockB = textSprite("0.00 s", "#a85a24", 0.5, "rgba(255,255,255,.9)");
  clockA.position.set(-2.2, H / 2 + 0.7, 0); clockB.position.set(2.2, H / 2 + 0.7, 0); scene.add(clockA); scene.add(clockB);
  const vt = 0.22; let s = null, slow = 1;
  root.querySelector("[data-act=drop]").addEventListener("click", () => { s = { t: 0, a: { y: 0, v: 0, t: null }, b: { y: 0, v: 0, t: null } }; });
  root.querySelector("[data-act=slow]").addEventListener("click", (e) => { slow = slow === 1 ? 0.25 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion" : "🐇 Real speed"; });
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.033, (ts - last) / 1000) * slow : 0; last = ts;
    if (s) {
      s.t += dt;
      for (let i = 0; i < 8; i++) { const d = dt / 8;
        if (s.a.y < 1) { s.a.v += 9.8 * d; s.a.y += s.a.v * d; if (s.a.y >= 1) { s.a.y = 1; s.a.t = s.t; } }
        if (s.b.y < 1) { s.b.v += (9.8 - 9.8 * s.b.v / vt) * d; s.b.y += s.b.v * d; if (s.b.y >= 1) { s.b.y = 1; s.b.t = s.t; } } }
    }
    const ya = s ? s.a.y : 0, yb = s ? s.b.y : 0;
    ma.position.y = H / 2 - 0.3 - ya * (H - 0.6); mb.position.y = H / 2 - 0.3 - yb * (H - 0.6);
    const falling = s && s.b.t === null && s.b.y > 0.002;
    eddy[0].position.set(2.2, mb.position.y + 0.55, 0); eddy[1].position.set(2.2, mb.position.y - 0.55, 0);
    eddy.forEach((m) => (m.material.opacity = falling ? 0.9 : 0));
    clockA.setText((s ? (s.a.t ?? s.t) : 0).toFixed(2) + " s"); clockB.setText((s ? (s.b.t ?? s.t) : 0).toFixed(2) + " s");
    renderer.render(scene, camera);
    chips(out, [["fall in PVC:", s && s.a.t !== null ? F(s.a.t, 2) + " s" : "—"], ["fall in copper:", s && s.b.t !== null ? F(s.b.t, 2) + " s" : (s ? "still falling…" : "—"), "good"],
      ["purple rings:", "eddy currents in the copper, opposing the fall (Lenz)"]]);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ================================================= 5. rod on rails */
function railsLab(root) {
  const cam = { r: 17.5, yaw: 0.3, pitch: 0.68 };
  const ctx = base(root, cam, new THREE.Vector3(5.5, 0, 0));
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  const board = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.9 })); board.position.set(5.5, -0.4, 0); scene.add(board);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.85, roughness: 0.3 });
  const copper = copperMat();
  const LEN = 12;
  const railA = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, LEN, 12), steel), railB = railA.clone();
  railA.rotation.z = railB.rotation.z = PI / 2; scene.add(railA); scene.add(railB);
  const endBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 10), steel); endBar.rotation.x = PI / 2; scene.add(endBar);
  const setLamp = lamp(scene, new THREE.Vector3(-0.5, 0.5, 0));
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 18), copper); rod.rotation.x = PI / 2; scene.add(rod);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 12), new THREE.MeshStandardMaterial({ color: 0x1f7a4d })); scene.add(handle);
  const area = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })); area.rotation.x = -PI / 2; area.position.y = 0.02; scene.add(area);
  const fieldG = new THREE.Group(); scene.add(fieldG); const arrowsB = [];
  for (let x = -1; x <= 12.5; x += 1.5) for (let z = -3.4; z <= 3.4; z += 1.7) { const a = arrowMesh(VIOLET, 0.6); a.position.set(x, -0.25, z); fieldG.add(a); arrowsB.push(a); }
  const bTxt = textSprite("B ↑", css("--chap") || "#5b45c4", 0.7); bTxt.position.set(12.6, 2.2, -3); scene.add(bTxt);
  const dots = []; const dmat = new THREE.MeshBasicMaterial({ color: GOLD });
  for (let k = 0; k < 34; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), dmat); d.userData.u = k / 34; dots.push(d); scene.add(d); }
  const fOp = arrowMesh(0x1f7a4d, 1), fLap = arrowMesh(RED, 1); scene.add(fOp); scene.add(fLap);
  const tOp = textSprite("F (you)", "#1f7a4d", 0.42), tLap = textSprite("F (Laplace)", "#d1453b", 0.42); scene.add(tOp); scene.add(tLap);
  const P = { B: 0.5, l: 20, R: 2, v: 1.5 }; const m = 0.01, SLOW = 0.3;
  ["l", "R", "v"].forEach((n) => L.bindRange(root, n, (v) => (P[n] = v)));
  L.bindRange(root, "B", (v) => { P.B = v; arrowsB.forEach((a) => { a.setLen(0.6 + 1.4 * v); a.userData.m.opacity = 0.25 + 0.6 * v; }); });
  let x = 0.15, v = 0, mode = "stop", t = 0, hist = [], dirSign = 1;
  const play = root.querySelector('[data-act="drive"]'), coast = root.querySelector('[data-act="coast"]');
  play.addEventListener("click", () => { mode = mode === "drive" ? "stop" : "drive"; if (x >= 1.15) x = 0.15; });
  coast.addEventListener("click", () => { x = 0.15; v = 0.4; mode = "coast"; hist = []; });
  root.querySelector('[data-act="reset"]').addEventListener("click", () => { x = 0.15; v = 0; mode = "stop"; hist = []; dirSign = 1; });
  root.querySelector('[data-act="reverse"]').addEventListener("click", () => { dirSign = -dirSign; if (mode === "stop") mode = "drive"; });
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15);
  let handX = null;
  const dragging = grab(ctx, cam, () => [rod, handle], (ray) => { mode = "hand"; const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) handX = clamp(p.x / 10, 0.05, 1.15); }, () => { mode = "coast"; });
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const raw = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    const dt = mode === "hand" ? raw : raw * SLOW; t += dt;
    const l = P.l / 100, W = P.l * 0.18;
    if (mode === "hand" && handX !== null) { const nv = dt > 0 ? (handX - x) / dt : 0; v += (nv - v) * Math.min(1, dt * 20); x = handX; }
    else {
      if (mode === "drive") v = dirSign * P.v;
      else if (mode === "coast") { for (let k = 0; k < 6; k++) v += -(P.B * P.B * l * l * v / P.R) / m * dt / 6; if (Math.abs(v) < 0.005) { v = 0; mode = "stop"; } }
      else v = 0;
      x += v * dt; if (x > 1.15) { x = 1.15; mode = "stop"; v = 0; } if (x < 0.05) { x = 0.05; mode = "stop"; v = 0; }
    }
    const phi = P.B * l * x, e = -P.B * l * v, i = e / P.R, FL = -P.B * P.B * l * l * v / P.R;
    const X = x * 10;
    railA.position.set(LEN / 2 - 0.5, 0, -W / 2); railB.position.set(LEN / 2 - 0.5, 0, W / 2);
    endBar.scale.y = W; endBar.position.set(-0.5, 0, 0);
    const Pj = P.R * i * i; setLamp(Pj / 0.08);
    rod.scale.y = W + 0.7; rod.position.set(X, 0.14, 0); handle.position.set(X, 0.14, W / 2 + 0.6);
    copper.emissive.setHex(GOLD); copper.emissiveIntensity = clamp(Math.abs(i) * 4, 0, 0.6);
    area.scale.set(X + 0.5, W, 1); area.position.x = (X - 0.5) / 2;
    const loopLen = 2 * (X + 0.5) + 2 * W;
    dots.forEach((d) => {
      d.userData.u = (d.userData.u + dt * clamp(i * 4, -3, 3) / loopLen * 3 / (mode === "hand" ? 1 : SLOW) * SLOW + 1) % 1;
      let s = d.userData.u * loopLen; const a = X + 0.5; let px, pz;
      if (s < a) { px = -0.5 + s; pz = W / 2; } else if ((s -= a) < W) { px = X; pz = W / 2 - s; } else if ((s -= W) < a) { px = X - s; pz = -W / 2; } else { s -= a; px = -0.5; pz = -W / 2 + s; }
      d.position.set(px, 0.22, pz); d.visible = Math.abs(i) > 1e-4;
    });
    const fsc = clamp(Math.abs(FL) * 25, 0.6, 3.2);
    fOp.visible = tOp.visible = (mode === "drive" || mode === "hand") && Math.abs(v) > 0.01; fLap.visible = tLap.visible = Math.abs(v) > 0.01;
    if (fOp.visible) { const sg = Math.sign(-FL) || 1; fOp.setLen(fsc); fOp.rotation.set(0, 0, sg > 0 ? -PI / 2 : PI / 2); fOp.position.set(X, 0.5, 0.7); tOp.position.set(X + sg * (fsc + 0.9), 1.0, 0.7); }
    if (fLap.visible) { const sg = Math.sign(FL) || -1; fLap.setLen(fsc); fLap.rotation.set(0, 0, sg > 0 ? -PI / 2 : PI / 2); fLap.position.set(X, 0.5, -0.7); tLap.position.set(X + sg * (fsc + 1.1), 1.0, -0.7); }
    hist.push([t, phi * 1000, e * 1000, v]); while (hist.length && hist[0][0] < t - 2) hist.shift();
    renderer.render(scene, camera);
    hud([{ data: hist.map((h) => [h[0], h[1]]), color: css("--chap"), label: "Φ = B·ℓ·x (mWb)", max: P.B * l * 1.2 * 1000 }, { data: hist.map((h) => [h[0], h[2]]), color: css("--accent"), label: "e = −B·ℓ·v (mV)", max: Math.max(50, P.B * l * 3 * 1000) },
      { data: hist.map((h) => [h[0], h[3]]), color: css("--ok"), label: "v (m/s)", max: 3 }], 2, t, mode === "hand" ? "you are moving the rod" : mode === "coast" ? "let go: the Laplace force brakes the rod · slow motion ×0.3" : "slow motion ×0.3");
    chips(out, [["x =", F(x * 100, 1) + " cm"], ["v =", F(v, 2) + " m/s"], ["e =", F(e * 1000, 1) + " mV", Math.abs(e) > 1e-6 ? (e > 0 ? "good" : "bad") : ""], ["i =", F(i * 1000, 1) + " mA"],
      ["F (Laplace) =", F(Math.abs(FL) * 1000, 2) + " mN, opposes v"], ["lamp R·i² =", F(Pj * 1000, 2) + " mW"]]);
    requestAnimationFrame(frame);
  }
  L.bindRange(root, "B", (v) => { P.B = v; arrowsB.forEach((a) => { a.setLen(0.6 + 1.4 * v); a.userData.m.opacity = 0.25 + 0.6 * v; }); });
  requestAnimationFrame(frame);
}

/* ================================================= 6. the wings of a plane */
function planeLab(root) {
  const cam = { r: 15, yaw: 0.7, pitch: 0.45 };
  const ctx = base(root, cam, new THREE.Vector3(0, 0, 0), [0.46, 0.8]);
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout");
  scene.background = null;
  const ground = new THREE.GridHelper(80, 40, 0x7fb07a, 0x9cc197); ground.position.y = -4; scene.add(ground);
  const plane = new THREE.Group(); scene.add(plane);
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.4, metalness: 0.2 }), dark = new THREE.MeshStandardMaterial({ color: 0x334155 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 5.2, 8, 20), white); body.rotation.z = PI / 2; plane.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 12), dark); nose.scale.set(0.6, 0.7, 0.7); nose.position.x = 3.1; plane.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 1), new THREE.MeshStandardMaterial({ color: 0xb8c2cf, metalness: 0.6, roughness: 0.3 })); wing.position.set(0.2, -0.1, 0); plane.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 2.2), white); tail.position.set(-2.7, 0.1, 0); plane.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.08), white); fin.position.set(-2.7, 0.65, 0); plane.add(fin);
  const tipP = textSprite("+", "#d1453b", 0.9), tipM = textSprite("−", "#2f6fd6", 0.9); plane.add(tipP); plane.add(tipM);
  const eTxt = textSprite("", "#5b45c4", 0.5, "rgba(255,255,255,.9)"); scene.add(eTxt);
  const charges = []; for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: GOLD })); c.userData.u = k / 10; charges.push(c); plane.add(c); }
  // vertical component of the Earth's field: arrows on a grid that scroll past
  const FA = []; const field = new THREE.Group(); scene.add(field);
  for (let x = -18; x <= 18; x += 3) for (let z = -9; z <= 9; z += 3) { const a = arrowMesh(VIOLET, 0.45); a.setLen(1.4); a.rotation.z = PI; a.position.set(x, -1.5, z); a.userData.x = x; field.add(a); FA.push(a); }
  const bLab = textSprite("Bv (downwards)", css("--chap") || "#5b45c4", 0.6); bLab.position.set(-8, 1.4, -8); scene.add(bLab);
  const P = { speed: 900, span: 35, Bv: 35 };
  ["speed", "span"].forEach((n) => L.bindRange(root, n, (v) => (P[n] = v)));
  L.bindRange(root, "Bv", (v) => { P.Bv = v; FA.forEach((a) => { a.userData.m.opacity = 0.15 + v / 80; a.setLen(0.6 + v / 30); }); });
  let last = 0, sc = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    const span = P.span / 35 * 7;               // 35 m drawn as 7 units
    wing.scale.z = span; tipP.position.set(0.2, 0.55, -span / 2 - 0.1); tipM.position.set(0.2, 0.55, span / 2 + 0.1);
    sc += dt * P.speed / 100;
    FA.forEach((a) => { let x = ((a.userData.x - sc) % 36 + 54) % 36 - 18; a.position.x = x; });
    ground.position.x = -(sc % 2);
    plane.position.y = 0.15 * Math.sin(ts / 700);
    const e = P.Bv * 1e-6 * P.span * P.speed / 3.6;
    charges.forEach((c) => { c.userData.u = (c.userData.u + dt * 0.4) % 1; c.position.set(0.2, 0.08, -span / 2 + c.userData.u * span); });   // free electrons drift towards the − tip
    eTxt.setText(`e = ${e.toFixed(2)} V`); eTxt.position.set(0.2, 2.2 + plane.position.y, 0);
    renderer.render(scene, camera);
    chips(out, [["v =", F(P.speed / 3.6, 1) + " m/s"], ["ℓ =", P.span + " m"], ["e = Bv·ℓ·v =", F(e, 3) + " V", "good"], ["light a lamp?", "no: a wire joining the tips gets the same e.m.f."]]);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ================================================= 7. frame crossing a field region */
function frameLab(root) {
  const cam = { r: 16, yaw: 0.35, pitch: 0.8 };
  const ctx = base(root, cam, new THREE.Vector3(3.5, 0, 0));
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  const S = 20;                                  // 1 unit = 5 cm  (S units per metre)
  const a = 0.10, D = 0.25;
  const table = new THREE.Mesh(new THREE.BoxGeometry(18, 0.3, 7), new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.9 })); table.position.set(3.5, -0.4, 0); scene.add(table);
  const zone = new THREE.Mesh(new THREE.BoxGeometry(D * S, 2.6, 6), new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.08, depthWrite: false })); zone.position.set(D * S / 2, 1.05, 0); scene.add(zone);
  const zoneEdge = new THREE.LineSegments(new THREE.EdgesGeometry(zone.geometry), new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.6 })); zoneEdge.position.copy(zone.position); scene.add(zoneEdge);
  const arrowsB = [];
  for (let x = 0.5; x < D * S; x += 1.0) for (let z = -2.5; z <= 2.5; z += 1.0) { const ar = arrowMesh(VIOLET, 0.6); ar.rotation.z = PI; ar.position.set(x, 2.2, z); scene.add(ar); arrowsB.push(ar); }
  const bTxt = textSprite("B (downwards)", css("--chap") || "#5b45c4", 0.42); bTxt.position.set(D * S / 2, 3.0, -3); scene.add(bTxt);
  const fr = new THREE.Group(); scene.add(fr); let frMeshes = [];
  const copper = copperMat();
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1, a * S), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); inside.rotation.x = -PI / 2; inside.position.y = 0.03; scene.add(inside);
  const dots = []; const dmat = new THREE.MeshBasicMaterial({ color: GOLD });
  for (let k = 0; k < 24; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), dmat); d.userData.u = k / 24; dots.push(d); scene.add(d); }
  const fLap = arrowMesh(RED, 1); scene.add(fLap); const tLap = textSprite("braking force", "#d1453b", 0.38); scene.add(tLap);
  const P = { vv: 0.25, B: 0.5, N: 10 };
  L.bindRange(root, "vv", (v) => (P.vv = v));
  L.bindRange(root, "B", (v) => { P.B = v; arrowsB.forEach((ar) => { ar.setLen(0.6 + 1.2 * v); ar.userData.m.opacity = 0.25 + 0.6 * v; }); });
  L.bindRange(root, "N", (v) => { P.N = v; buildFrame(); });
  function buildFrame() {
    frMeshes.forEach((m) => fr.remove(m)); frMeshes = [];
    const k = clamp(Math.round(P.N / 5), 1, 8), s = a * S;
    for (let i = 0; i < k; i++) {
      const pts = [[0, 0], [s, 0], [s, s], [0, s]].map(([u, w]) => new THREE.Vector3(u - s, 0.12 + i * 0.07, w - s / 2));
      const cp = new THREE.CurvePath(); for (let j = 0; j < 4; j++) cp.add(new THREE.LineCurve3(pts[j], pts[(j + 1) % 4]));
      const m = new THREE.Mesh(new THREE.TubeGeometry(cp, 80, 0.06, 8, true), copper); fr.add(m); frMeshes.push(m);
    }
  }
  const sIn = (xf) => Math.max(0, Math.min(xf, D) - Math.max(xf - a, 0));   // length of the frame inside the region (xf: front side)
  let xf = -0.04, run = false, t = 0, hist = [], phiPrev = null, eS = 0;
  const startX = -0.04, endX = D + a + 0.04;
  root.querySelector('[data-act="play"]').addEventListener("click", () => { if (xf >= endX) { xf = startX; hist = []; t = 0; phiPrev = null; } run = !run; });
  root.querySelector('[data-act="reset"]').addEventListener("click", () => { xf = startX; run = false; hist = []; t = 0; phiPrev = null; });
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15); let grabOff = 0;
  const dragging = grab(ctx, cam, () => frMeshes, (ray, e, start) => { run = false; const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) { if (start) grabOff = xf - p.x / S; xf = clamp(p.x / S + grabOff, startX, endX); } });
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    if (run) { xf += P.vv * dt * 0.5; if (xf >= endX) { xf = endX; run = false; } }
    if (run || dragging()) t += dt;
    fr.position.x = xf * S;
    const s = sIn(xf), phi = P.N * P.B * a * s;
    let e = 0; if (dt > 0 && phiPrev !== null) e = -(phi - phiPrev) / (dt * (run ? 0.5 : 1)); phiPrev = phi;   // e computed in real (unslowed) time
    eS += (e - eS) * Math.min(1, dt * 30); const i = eS / 2;
    inside.visible = s > 1e-4; inside.scale.x = s * S; inside.position.x = (Math.max(xf - a, 0) + s / 2) * S;
    copper.emissive.setHex(GOLD); copper.emissiveIntensity = clamp(Math.abs(eS) * 3, 0, 0.6);
    const side = a * S, per = 4 * side;
    dots.forEach((d) => { d.userData.u = (d.userData.u - dt * clamp(i * 12, -3, 3) * 0.3 + 1) % 1; let u = d.userData.u * per, px, pz;   /* n along B (down): positive = clockwise seen from above */
      if (u < side) { px = -side + u; pz = side / 2; } else if ((u -= side) < side) { px = 0; pz = side / 2 - u; } else if ((u -= side) < side) { px = -u; pz = -side / 2; } else { u -= side; px = -side; pz = -side / 2 + u; }
      d.position.set(xf * S + px, 0.22, pz); d.visible = Math.abs(i) > 1e-3; });
    fLap.visible = tLap.visible = Math.abs(eS) > 1e-3; if (fLap.visible) { fLap.setLen(1.4); fLap.rotation.set(0, 0, PI / 2); fLap.position.set(xf * S - side / 2, 0.6, 0); tLap.position.set(xf * S - side / 2 - 1.5, 1.3, 0); }
    if (run || dragging()) { hist.push([xf, phi * 1000, eS * 1000]); }
    renderer.render(scene, camera);
    const pM = P.N * P.B * a * a * 1000, eM = P.N * P.B * a * P.vv * 1000;
    const tick = [[0, "enters"], [a, "inside"], [D, "leaves"], [D + a, "out"]];
    hud([{ data: hist.map((h) => [h[0], h[1]]), color: css("--chap"), label: "Φ (mWb) vs position of the front side", max: pM * 1.15, x0: startX, x1: endX, cursor: xf, ticks: tick },
      { data: hist.map((h) => [h[0], h[2]]), color: css("--accent"), label: "e (mV)", max: Math.max(1, eM * 1.4), x0: startX, x1: endX, cursor: xf }], 1, 0, "the motion is shown at half speed");
    const phase = xf <= 0 ? "outside" : xf < a ? "entering: Φ increases" : xf <= D ? "completely inside: Φ constant" : xf < D + a ? "leaving: Φ decreases" : "outside";
    chips(out, [["phase:", phase], ["Φ =", F(phi * 1000, 2) + " mWb"], ["e =", F(eS * 1000, 1) + " mV", Math.abs(eS) > 1e-4 ? (eS > 0 ? "good" : "bad") : ""], ["|e| = N·B·a·v =", F(eM, 1) + " mV at the set speed"]]);
    requestAnimationFrame(frame);
  }
  buildFrame(); requestAnimationFrame(frame);
}

/* ================================================= 8. alternator */
function altLab(root) {
  const cam = { r: 13, yaw: 0.6, pitch: 0.35 };
  const ctx = base(root, cam, new THREE.Vector3(0, 0.2, 0));
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), hud = hudPlot(root.querySelector("canvas.hud"));
  const baseM = new THREE.Mesh(new THREE.BoxGeometry(12, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.7 })); baseM.position.y = -2.4; scene.add(baseM);
  const poleN = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 3), new THREE.MeshStandardMaterial({ color: RED, roughness: 0.4 })); poleN.position.set(-3.4, 0, 0); scene.add(poleN);
  const poleS = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 3), new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.4 })); poleS.position.set(3.4, 0, 0); scene.add(poleS);
  const tN = textSprite("N", "#fff", 0.8); tN.position.set(-3.4, 0, 1.6); scene.add(tN); const tS = textSprite("S", "#fff", 0.8); tS.position.set(3.4, 0, 1.6); scene.add(tS);
  const fl = new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.6 }), fcone = new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.8 });
  for (let y = -1.2; y <= 1.21; y += 0.6) for (let z = -1.2; z <= 1.21; z += 0.6) {
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.7, y, z), new THREE.Vector3(2.7, y, z)]), fl));
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), fcone); c.rotation.z = -PI / 2; c.position.set(1.9, y, z); scene.add(c);
  }
  const bTxt = textSprite("B", css("--chap") || "#5b45c4", 0.6); bTxt.position.set(0, 1.9, -1.6); scene.add(bTxt);
  const rot = new THREE.Group(); scene.add(rot); let loops = [];
  const copper = copperMat();
  const Wc = 2.2, Hc = 2.0;
  function buildCoil(N) {
    loops.forEach((m) => rot.remove(m)); loops = [];
    const k = clamp(Math.round(N / 50), 1, 8);
    for (let j = 0; j < k; j++) { const d = (j - (k - 1) / 2) * 0.08; const pts = [new THREE.Vector3(d, -Hc / 2, -Wc / 2), new THREE.Vector3(d, Hc / 2, -Wc / 2), new THREE.Vector3(d, Hc / 2, Wc / 2), new THREE.Vector3(d, -Hc / 2, Wc / 2)];
      const curve = new THREE.CurvePath(); for (let q = 0; q < 4; q++) curve.add(new THREE.LineCurve3(pts[q], pts[(q + 1) % 4]));
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.045, 6, true), copper); rot.add(m); loops.push(m); }
  }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(Wc, Hc), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); pane.rotation.y = PI / 2; rot.add(pane);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 12), new THREE.MeshStandardMaterial({ color: 0xbbbbbb, metalness: 0.8 })); shaft.position.y = -0.6; rot.add(shaft);
  const crank = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 1.1), new THREE.MeshStandardMaterial({ color: 0x1f7a4d })); crank.position.set(0, 1.75, 0.45); rot.add(crank);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), new THREE.MeshStandardMaterial({ color: 0x1f7a4d })); knob.position.set(0, 1.75, 1.0); rot.add(knob);
  const nArr = arrowMesh(RED, 1); nArr.setLen(1.9); nArr.rotation.z = -PI / 2; rot.add(nArr);
  const nT = textSprite("n", "#c0262d", 0.5); nT.position.set(2.2, 0.25, 0); rot.add(nT);
  const ringM = new THREE.MeshStandardMaterial({ color: 0xd9b45a, metalness: 0.9, roughness: 0.25 });
  [-1.75, -2.05].forEach((y) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 24), ringM); r.rotation.x = PI / 2; r.position.y = y; scene.add(r); });
  const setLamp = lamp(scene, new THREE.Vector3(1.6, -1.6, 2.3));
  const wm = new THREE.MeshStandardMaterial({ color: 0x222831 });
  scene.add(tube([new THREE.Vector3(0.3, -1.75, 0), new THREE.Vector3(0.9, -1.9, 1.2), new THREE.Vector3(1.5, -2.0, 2.2)], 0.035, wm));
  scene.add(tube([new THREE.Vector3(0.3, -2.05, 0), new THREE.Vector3(1.2, -2.2, 1.0), new THREE.Vector3(1.8, -2.0, 2.3)], 0.035, wm));
  const P = { w: 6, N: 100, B: 0.1 }; const Sa = 0.04 * 0.05;
  L.bindRange(root, "w", (v) => (P.w = v));
  L.bindRange(root, "N", (v) => { P.N = v; buildCoil(v); });
  L.bindRange(root, "B", (v) => { P.B = v; fl.opacity = 0.2 + 2 * v; fcone.opacity = 0.3 + 2 * v; });
  let ang = 0, run = true, t = 0, hist = [], slow = 1, phiPrev = null, eS = 0;
  const playB = root.querySelector('[data-act="play"]');
  playB.addEventListener("click", () => { run = !run; playB.textContent = run ? "❚❚ Pause" : "▶ Turn"; });
  root.querySelector('[data-act="slow"]').addEventListener("click", (e) => { slow = slow === 1 ? 0.2 : 1; e.target.textContent = slow === 1 ? "🐢 Slow motion" : "🐇 Real speed"; });
  let gx = 0, ga = 0;
  const dragging = grab(ctx, cam, () => [knob, crank, ...loops], (ray, e, start) => { if (start) { gx = e.clientX; ga = ang; run = false; playB.textContent = "▶ Turn"; } ang = ga + (e.clientX - gx) * 0.02; });
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) * slow : 0; last = ts;
    if (run) ang += P.w * dt;
    if (run || dragging()) t += dt;
    rot.rotation.y = -ang;
    const phi = P.N * P.B * Sa * Math.cos(ang);
    let e = 0; if (dt > 0 && phiPrev !== null) e = -(phi - phiPrev) / dt * slow; phiPrev = phi;   // e in real time
    if (run) e = P.N * P.B * Sa * P.w * Math.sin(ang);
    eS += (e - eS) * Math.min(1, dt * 30);
    const Em = P.N * P.B * Sa * P.w;
    setLamp((eS / 0.15) ** 2);
    copper.emissive.setHex(GOLD); copper.emissiveIntensity = clamp(Math.abs(eS) / 0.3, 0, 0.6);
    pane.material.opacity = 0.08 + 0.25 * Math.abs(Math.cos(ang));
    if (run || dragging()) { hist.push([t, phi * 1000, eS * 1000]); while (hist.length && hist[0][0] < t - 3) hist.shift(); }
    renderer.render(scene, camera);
    hud([{ data: hist.map((h) => [h[0], h[1]]), color: css("--chap"), label: "Φ = N·B·S·cos ωt (mWb)", max: P.N * P.B * Sa * 1000 * 1.15 }, { data: hist.map((h) => [h[0], h[2]]), color: css("--accent"), label: "e = N·B·S·ω·sin ωt (mV)", max: Math.max(1, Em * 1000 * 1.15) }], 3, t, dragging() ? "you are turning the crank" : "oscilloscope · last 3 s");
    chips(out, [["θ = ωt =", Math.round(((ang * 180 / PI) % 360 + 360) % 360) + "°"], ["Φ =", F(phi * 1000, 3) + " mWb"], ["e =", F(eS * 1000, 1) + " mV", eS > 0 ? "good" : "bad"],
      ["Em = N·B·S·ω =", F(Em * 1000, 1) + " mV"], ["f = ω/2π =", F(P.w / (2 * PI), 2) + " Hz"]]);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ================================================= lazy start */
const LABS = [["sim3d-flux", fluxLab], ["sim3d-coil", coilLab], ["sim3d-lenz", lenzLab], ["sim3d-tube", tubeLab], ["sim3d-rails", railsLab], ["sim3d-plane", planeLab], ["sim3d-frame", frameLab], ["sim3d-alt", altLab]];
const started = {};
function start() {
  LABS.forEach(([id, fn]) => {
    const el = document.getElementById(id);
    if (!el || started[id] || !visible(el)) return;
    started[id] = true;
    if (!webglOK()) { el.querySelector(".stage").innerHTML = '<p class="muted" style="padding:20px">3D is not available on this device.</p>'; return; }
    try { fn(el); } catch (e) { console.error(id, e); el.querySelector(".stage").innerHTML = '<p class="muted" style="padding:20px">3D could not start on this device.</p>'; }
  });
}
window.addEventListener("lsp-open", () => setTimeout(start, 40));
window.addEventListener("lsp-panel", () => setTimeout(start, 40));
if (document.readyState !== "loading") setTimeout(start, 60); else document.addEventListener("DOMContentLoaded", () => setTimeout(start, 60));
