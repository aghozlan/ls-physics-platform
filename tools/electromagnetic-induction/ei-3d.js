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

/* ================================================= PREREQUISITES — shared field-line tools */
function traceLine(Bf, p0, sgn, h, maxN, stop) {
  const pts = [p0.clone()]; let p = p0.clone();
  for (let i = 0; i < maxN; i++) {
    const b = Bf(p), m = b.length(); if (m < 1e-12) break;
    const mid = p.clone().addScaledVector(b, 0.5 * sgn * h / m), b2 = Bf(mid), m2 = b2.length(); if (m2 < 1e-12) break;
    p = p.clone().addScaledVector(b2, sgn * h / m2); pts.push(p);
    if (stop(p, i, pts)) break;
  }
  return pts;
}
function clearGroup(g) { while (g.children.length) { const c = g.children.pop(); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } }
function drawLines(g, lines, color, opts) {
  const o = Object.assign({ r: 0.028, heads: 2, opacity: 0.9 }, opts || {});
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o.opacity }), hm = new THREE.MeshBasicMaterial({ color });
  const cone = new THREE.ConeGeometry(o.r * 4.2, o.r * 11, 12), up = new THREE.Vector3(0, 1, 0);
  lines.forEach((pts) => {
    if (pts.length < 4) return;
    const step = Math.max(1, Math.floor(pts.length / 220)), ds = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ds), ds.length * 2, o.r, 6, false), mat));
    for (let k = 1; k <= o.heads; k++) {
      const i = Math.floor(pts.length * k / (o.heads + 1)); if (i < 1 || i >= pts.length - 1) continue;
      const c = new THREE.Mesh(cone, hm); c.position.copy(pts[i]);
      c.quaternion.setFromUnitVectors(up, pts[i + 1].clone().sub(pts[i - 1]).normalize()); g.add(c);
    }
  });
}
function compassNeedle(scale) {           // a real compass: housing, card, red N tip and blue S tip; local +x = N tip
  const g = new THREE.Group(), s = scale || 1;
  const house = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * s, 0.66 * s, 0.14 * s, 40), new THREE.MeshStandardMaterial({ color: 0x3b4250, metalness: 0.5, roughness: 0.4 }));
  const card = new THREE.Mesh(new THREE.CylinderGeometry(0.56 * s, 0.56 * s, 0.02, 40), new THREE.MeshStandardMaterial({ color: 0xf7f4ea })); card.position.y = 0.075 * s;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.58 * s, 0.58 * s, 0.03, 40), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05 })); glass.position.y = 0.2 * s;
  g.add(house); g.add(card); g.add(glass);
  const nd = new THREE.Group(); nd.position.y = 0.12 * s;
  const n = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 0.5 * s, 4), new THREE.MeshStandardMaterial({ color: RED, roughness: 0.4 })); n.rotation.z = -PI / 2; n.position.x = 0.25 * s; n.scale.z = 0.35;
  const so = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 0.5 * s, 4), new THREE.MeshStandardMaterial({ color: 0x34495e, roughness: 0.4 })); so.rotation.z = PI / 2; so.position.x = -0.25 * s; so.scale.z = 0.35;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * s, 0.035 * s, 0.08 * s, 12), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8 })); pin.position.y = 0.03 * s;
  nd.add(n); nd.add(so); nd.add(pin); g.add(nd);
  g.userData.needle = nd; g.userData.th = 0; g.userData.w = 0; g.userData.parts = [house, card, glass, n, so];
  return g;
}
function swingNeedle(c, bx, bz, strength, dt) {   // damped needle: turns towards the horizontal field (bx, bz)
  if (strength <= 0) { c.userData.w *= Math.exp(-3 * dt); c.userData.th += c.userData.w * dt; c.userData.needle.rotation.y = c.userData.th; return; }
  const tgt = Math.atan2(-bz, bx); let d = tgt - c.userData.th; d = Math.atan2(Math.sin(d), Math.cos(d));
  for (let k = 0; k < 4; k++) { c.userData.w += (70 * Math.min(1, strength) * Math.sin(d) - 7 * c.userData.w) * dt / 4; c.userData.th += c.userData.w * dt / 4; d = Math.atan2(Math.sin(tgt - c.userData.th), Math.cos(tgt - c.userData.th)); }
  c.userData.needle.rotation.y = c.userData.th;
}
function miniNeedles(scene, n) {           // many small needles (instanced): red half + white half
  const geo = new THREE.ConeGeometry(0.07, 0.34, 4); geo.rotateZ(-PI / 2); geo.translate(0.17, 0, 0); geo.scale(1, 1, 0.4);
  const r = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: RED }), n), w = new THREE.InstancedMesh(geo.clone().rotateY(PI), new THREE.MeshStandardMaterial({ color: 0x34495e }), n);
  scene.add(r); scene.add(w); r.count = w.count = 0;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  return { set(list) { list.forEach(([p, ang], i) => { q.setFromAxisAngle(Y, ang); m.compose(p, q, one); r.setMatrixAt(i, m); w.setMatrixAt(i, m); }); r.count = w.count = list.length; r.instanceMatrix.needsUpdate = w.instanceMatrix.needsUpdate = true; }, show(v) { r.visible = w.visible = v; } };
}

/* ================================================= P1. magnets, field lines and the magnetic needle */
function magnetsLab(root) {
  const cam = { r: 15, yaw: 0.35, pitch: 0.95 };
  const ctx = base(root, cam, new THREE.Vector3(0, -0.4, 0), [0.56, 0.95]);
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout");
  const TY = -0.6;                                          // table top
  const table = new THREE.Mesh(new THREE.BoxGeometry(20, 0.3, 13), new THREE.MeshStandardMaterial({ color: 0xece6d6, roughness: 0.95 })); table.position.y = TY - 0.15; scene.add(table);
  const north = textSprite("↑ geographic north", "#6b7280", 0.42); north.position.set(-7.2, TY + 0.1, -6); scene.add(north);
  let mode = "bar", flip = false, showLines = true, showFil = false, showGrid = false, earth = true;
  const magG = new THREE.Group(), linesG = new THREE.Group(); scene.add(magG); scene.add(linesG);
  let charges = [];
  const redM = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.35 }), blueM = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.35 }), steelM = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.7, roughness: 0.3 });
  const EARTH = 0.02;
  const Bmag = (p) => { const b = new THREE.Vector3(); charges.forEach(([c, q]) => { const r = p.clone().sub(c), d = r.length(); if (d > 1e-3) b.addScaledVector(r, q / (d * d * d)); }); return b; };
  const Btot = (p) => { const b = Bmag(p); if (earth) b.z -= EARTH; return b; };
  let solids = [], K = 1, boxes = [];
  function buildMagnet() {
    clearGroup(magG); solids = []; charges = [];
    const s = flip ? -1 : 1, mN = flip ? blueM : redM, mS = flip ? redM : blueM, lN = flip ? "S" : "N", lS = flip ? "N" : "S";
    if (mode === "bar") {
      const a = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 0.8), mN), b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 0.8), mS);
      a.position.set(1, TY + 0.4, 0); b.position.set(-1, TY + 0.4, 0); magG.add(a); magG.add(b); solids.push(a, b);
      const t1 = textSprite(lN, "#fff", 0.5); t1.position.set(1.4, TY + 0.85, 0); const t2 = textSprite(lS, "#fff", 0.5); t2.position.set(-1.4, TY + 0.85, 0); magG.add(t1); magG.add(t2);
      charges = [[new THREE.Vector3(1.75, TY + 0.4, 0), s], [new THREE.Vector3(-1.75, TY + 0.4, 0), -s]];
    } else {
      const yb = TY + 0.4;
      const a = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.8, 0.8), mN), b = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.8, 0.8), mS);
      a.position.set(0.25, yb, 1.3); b.position.set(0.25, yb, -1.3); magG.add(a); magG.add(b); solids.push(a, b);
      const bend = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.4, 16, 40, PI), steelM); const bg = new THREE.Group(); bend.rotation.x = PI / 2; bg.add(bend); bg.rotation.y = -PI / 2; bg.position.set(-1.2, yb, 0); magG.add(bg); solids.push(bend);
      const t1 = textSprite(lN, "#fff", 0.5); t1.position.set(1.2, yb + 0.45, 1.3); const t2 = textSprite(lS, "#fff", 0.5); t2.position.set(1.2, yb + 0.45, -1.3); magG.add(t1); magG.add(t2);
      for (let x = 0.15; x <= 1.62; x += 0.35) for (let y = -0.25; y <= 0.26; y += 0.25) { charges.push([new THREE.Vector3(x, yb + y, 0.9), s / 15 * 0.8]); charges.push([new THREE.Vector3(x, yb + y, -0.9), -s / 15 * 0.8]); }
      [-0.2, 0.2].forEach((y) => { charges.push([new THREE.Vector3(1.7, yb + y, 1.3), s * 0.1]); charges.push([new THREE.Vector3(1.7, yb + y, -1.3), -s * 0.1]); });
    }
    magG.updateMatrixWorld(true); boxes = solids.map((m) => new THREE.Box3().setFromObject(m).expandByScalar(0.05));
    if (mode === "U") K = 100 / Bmag(new THREE.Vector3(0.9, TY + 0.4, 0)).length();     // display scale: about 100 mT in the gap
    else K = 40 / Bmag(new THREE.Vector3(2.5, TY + 0.4, 0)).length();                   // about 40 mT 0.75 cm from the N face
  }
  const inside = (p) => boxes.some((bb) => bb.containsPoint(p));
  function buildLines() {
    clearGroup(linesG); if (!showLines) return;
    const lines = [], box = (p) => Math.abs(p.x) > 9.5 || Math.abs(p.z) > 6.3 || p.y < TY || p.y > 5;
    const sinks = charges.filter((c) => c[1] < 0).map((c) => c[0]), srcs = charges.filter((c) => c[1] > 0);
    const nearSink = (p) => sinks.some((c) => p.distanceTo(c) < (mode === "bar" ? 0.55 : 0.2));
    const starts = [];
    if (mode === "bar") {
      const c = srcs[0][0], ax = flip ? -1 : 1;
      [18, 38, 60, 85, 115].forEach((th) => [0, 90, 180].forEach((ph) => {
        const t = th * PI / 180, f = ph * PI / 180, d = new THREE.Vector3(ax * Math.cos(t), Math.sin(t) * Math.sin(f), Math.sin(t) * Math.cos(f));
        const p = c.clone().addScaledVector(d, 0.62); if (p.y >= TY + 0.02 && !inside(p)) starts.push(p);
      }));
    } else {
      const zN = flip ? -0.8 : 0.8;
      for (let x = 0.2; x <= 1.6; x += 0.35) for (let y = -0.2; y <= 0.21; y += 0.4) starts.push(new THREE.Vector3(x, TY + 0.4 + y, zN));
      const zt = flip ? -1.3 : 1.3; [-0.3, 0.3].forEach((dz) => [0, 0.3].forEach((dy) => starts.push(new THREE.Vector3(1.78, TY + 0.4 + dy, zt + dz))));
      [-0.3, 0, 0.3].forEach((dx) => starts.push(new THREE.Vector3(0.2 + dx + 0.6, TY + 0.85, zt)));
    }
    starts.forEach((p0) => lines.push(traceLine(Bmag, p0, 1, 0.07, 700, (p, i) => box(p) || nearSink(p) || (i > 4 && inside(p)))));
    drawLines(linesG, lines, VIOLET, { r: 0.024, heads: 2, opacity: 0.85 });
  }
  // iron filings on the table
  const NF = 2400, fil = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.015, 0.035), new THREE.MeshBasicMaterial({ color: 0xffffff }), NF); scene.add(fil);
  function buildFilings() {
    fil.visible = showFil; if (!showFil) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color(), base2 = new THREE.Color(0xece6d6), dark = new THREE.Color(0x2d2f33);
    let k = 0; const rnd = (i) => (Math.sin(i * 12.9898) * 43758.5453) % 1;
    for (let x = -9.4; x <= 9.4 && k < NF; x += 0.36) for (let z = -6.1; z <= 6.1 && k < NF; z += 0.36) {
      const p = new THREE.Vector3(x + rnd(k) * 0.12, TY + 0.01, z + rnd(k + 7) * 0.12); if (inside(p.clone().setY(TY + 0.4))) continue;
      const b = Bmag(p.clone().setY(TY + 0.3)), bh = Math.hypot(b.x, b.z); q.setFromAxisAngle(Y, Math.atan2(-b.z, b.x));
      m.compose(p, q, one); fil.setMatrixAt(k, m); fil.setColorAt(k, c.copy(base2).lerp(dark, clamp(Math.sqrt(bh * K / 12), 0.12, 1))); k++;
    }
    fil.count = k; fil.instanceMatrix.needsUpdate = true; if (fil.instanceColor) fil.instanceColor.needsUpdate = true;
  }
  const grid = miniNeedles(scene, 200);
  function buildGrid() {
    grid.show(showGrid); if (!showGrid) return; const list = [];
    for (let x = -8; x <= 8.1; x += 1.6) for (let z = -5; z <= 5.1; z += 1.25) {
      const p = new THREE.Vector3(x, TY + 0.06, z); if (inside(p.clone().setY(TY + 0.4)) || p.distanceTo(new THREE.Vector3(0, TY, 0)) < 0.1) continue;
      const b = Btot(p.clone().setY(TY + 0.3)); list.push([p, Math.atan2(-b.z, b.x)]);
    }
    grid.set(list);
  }
  // the compass the student moves
  const comp = compassNeedle(1.45); comp.position.set(4.2, TY, 2.6); scene.add(comp);
  const bArrow = arrowMesh(VIOLET, 0.95); scene.add(bArrow);
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TY);
  grab(ctx, cam, () => comp.userData.parts, (ray) => { const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) { p.x = clamp(p.x, -9, 9); p.z = clamp(p.z, -5.8, 5.8); if (!inside(p.clone().setY(TY + 0.4))) comp.position.set(p.x, TY, p.z); } });
  function rebuild() { buildMagnet(); buildLines(); buildFilings(); buildGrid(); }
  const seg = (sel, attr, fn) => root.querySelectorAll(sel).forEach((b) => b.addEventListener("click", () => { fn(b.dataset[attr]); root.querySelectorAll(sel).forEach((x) => x.classList.toggle("on", x === b)); }));
  seg("[data-mode]", "mode", (m) => { mode = m; rebuild(); });
  const tog = (act, fn) => { const b = root.querySelector(`[data-act="${act}"]`); b.addEventListener("click", () => { fn(); b.classList.toggle("on"); }); return b; };
  tog("lines", () => { showLines = !showLines; buildLines(); }).classList.add("on");
  tog("filings", () => { showFil = !showFil; buildFilings(); });
  tog("grid", () => { showGrid = !showGrid; buildGrid(); });
  tog("earth", () => { earth = !earth; buildGrid(); }).classList.add("on");
  root.querySelector('[data-act="flip"]').addEventListener("click", () => { flip = !flip; rebuild(); });
  root.querySelector('[data-mode="bar"]').classList.add("on");
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    const p = comp.position.clone().setY(TY + 0.3), bm = Bmag(p), b = Btot(p), bh = Math.hypot(b.x, b.z);
    swingNeedle(comp, b.x, b.z, bh / EARTH, dt);
    const mT = bm.length() * K;
    bArrow.visible = mT > 0.3; if (bArrow.visible) { bArrow.setLen(clamp(0.7 + Math.log10(1 + mT) * 0.9, 0.7, 2.6)); bArrow.position.set(comp.position.x, TY + 0.95, comp.position.z); bArrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(bm.x, 0, bm.z).normalize()); }
    renderer.render(scene, camera);
    const inGap = mode === "U" && Math.abs(comp.position.z) < 0.9 && comp.position.x > 0 && comp.position.x < 1.7;
    const where = mT < 0.3 ? (earth ? "far from the magnet: only the Earth's field acts" : "far from the magnet: almost no field") : inGap ? "between the branches: uniform field" : mT > 25 ? "close to a pole: strong field" : "around the magnet";
    chips(out, [["B (magnet) ≈", mT < 0.3 ? "≈ 0" : F(mT, mT < 10 ? 1 : 0) + " mT"], ["needle:", where], ["the N end of the needle points", "along B", "good"], earth ? ["Earth's field:", "on (needle alone points north)"] : ["Earth's field:", "off"]]);
    requestAnimationFrame(frame);
  }
  rebuild(); requestAnimationFrame(frame);
}

/* ================================================= P2. magnetic field created by a current */
function currentLab(root) {
  const cam = { r: 15, yaw: 0.6, pitch: 0.55 };
  const ctx = base(root, cam, new THREE.Vector3(0, 0, 0), [0.56, 0.95]);
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout"), Nin = root.querySelector('input[name="N"]');
  const U = 0.05, MU = 4 * PI * 1e-7;                       // 1 unit = 5 cm
  let mode = "wire", P = { I: 3, N: 200 }, segs = [], mult = 1;
  const condG = new THREE.Group(), linesG = new THREE.Group(), circG = new THREE.Group(); scene.add(condG); scene.add(linesG); scene.add(circG);
  const copper = copperMat();
  const card = new THREE.Mesh(new THREE.BoxGeometry(12, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.9 })); scene.add(card);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 14), new THREE.MeshStandardMaterial({ color: 0x9c7a55, roughness: 0.85 })); bench.position.y = -5.4; scene.add(bench);
  const battery = new THREE.Group(); scene.add(battery);
  const batBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.2), new THREE.MeshStandardMaterial({ color: 0x2e3440, roughness: 0.6 })); battery.add(batBody);
  const tP = textSprite("+", "#d1453b", 0.8), tM = textSprite("−", "#2f6fd6", 0.8); battery.add(tP); battery.add(tM);
  const gLab = textSprite("generator", "#e5e7eb", 0.32); gLab.position.set(0, 0.05, 0.62); battery.add(gLab);
  const faceA = textSprite("", "#d1453b", 0.55, "rgba(255,255,255,.88)"), faceB = textSprite("", "#2f6fd6", 0.55, "rgba(255,255,255,.88)"); scene.add(faceA); scene.add(faceB);
  const iTxt = textSprite("I", "#c8743a", 0.6); scene.add(iTxt);
  const dots = []; const dm = new THREE.MeshBasicMaterial({ color: GOLD });
  for (let k = 0; k < 90; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), dm); d.userData.u = k / 90; dots.push(d); scene.add(d); }
  let path = (u) => new THREE.Vector3();                     // parameter u ∈ [0, 1] along the conductor, in the sense of positive I
  const wm = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.6 });
  let solidParts = [];
  const LS = 8, RS = 1.5, RC = 2;                            // solenoid: ℓ = 40 cm, R = 7.5 cm ; flat coil: R = 10 cm
  function buildConductor() {
    clearGroup(condG); segs = []; solidParts = [];
    const sI = P.I >= 0 ? 1 : -1;
    card.visible = mode === "wire";
    if (mode === "wire") {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 10, 16), copper); condG.add(w); solidParts.push(w);
      condG.add(tube([new THREE.Vector3(0, 5, 0), new THREE.Vector3(0, 5.6, 0), new THREE.Vector3(7.5, 5.6, 0), new THREE.Vector3(7.5, -4.4, 0)], 0.05, wm));
      condG.add(tube([new THREE.Vector3(0, -5, 0), new THREE.Vector3(0, -4.8, 0), new THREE.Vector3(5.6, -4.8, 0)], 0.05, wm));
      battery.position.set(6.6, -4.7, 0);
      path = (u) => new THREE.Vector3(0, -5 + 10 * u, 0);    // I > 0: upwards
      mult = 1;
    } else if (mode === "sol") {
      const n = clamp(Math.round(P.N / 40), 8, 26), pts = [];
      for (let i = 0; i <= n * 36; i++) { const u = i / (n * 36), a = u * n * 2 * PI; pts.push(new THREE.Vector3(-LS / 2 + LS * u, -RS * Math.cos(a), RS * Math.sin(a))); }
      class H extends THREE.Curve { getPoint(t) { const a = t * n * 2 * PI; return new THREE.Vector3(-LS / 2 + LS * t, -RS * Math.cos(a), RS * Math.sin(a)); } }
      const m = new THREE.Mesh(new THREE.TubeGeometry(new H(), n * 40, 0.07, 8, false), copper); condG.add(m); solidParts.push(m);
      const former = new THREE.Mesh(new THREE.CylinderGeometry(RS - 0.1, RS - 0.1, LS + 0.4, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.22, side: THREE.DoubleSide })); former.rotation.z = PI / 2; condG.add(former);
      for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
      mult = P.N / n;
      condG.add(tube([new THREE.Vector3(-LS / 2, -RS, 0), new THREE.Vector3(-LS / 2, -3.2, 0.5), new THREE.Vector3(-1.1, -4.4, 2.5)], 0.05, wm));
      condG.add(tube([new THREE.Vector3(LS / 2, -RS, 0), new THREE.Vector3(LS / 2, -3.2, 0.5), new THREE.Vector3(1.1, -4.4, 2.5)], 0.05, wm));
      battery.position.set(0, -4.7, 2.5);
      path = (u) => { const a = u * n * 2 * PI; return new THREE.Vector3(-LS / 2 + LS * u, -RS * 1.06 * Math.cos(a), RS * 1.06 * Math.sin(a)); };
    } else {
      const n = clamp(Math.round(P.N / 10), 1, 8), pts = [];
      for (let k = 0; k < n; k++) { const xo = (k - (n - 1) / 2) * 0.11; const loop = new THREE.Mesh(new THREE.TorusGeometry(RC, 0.06, 10, 80), copper); loop.rotation.y = PI / 2; loop.position.x = xo; condG.add(loop); solidParts.push(loop); }
      for (let i = 0; i <= 96; i++) { const a = i / 96 * 2 * PI; pts.push(new THREE.Vector3(0, -RC * Math.cos(a), RC * Math.sin(a))); }
      for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
      mult = P.N;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 1.2), new THREE.MeshStandardMaterial({ color: 0x3a3f47 })); stand.position.set(0, -RC - 0.25, 0); condG.add(stand);
      condG.add(tube([new THREE.Vector3(0, -RC, -0.1), new THREE.Vector3(-0.3, -3.4, 0.6), new THREE.Vector3(-1.1, -4.4, 2.5)], 0.05, wm));
      condG.add(tube([new THREE.Vector3(0, -RC, 0.1), new THREE.Vector3(0.3, -3.4, 0.6), new THREE.Vector3(1.1, -4.4, 2.5)], 0.05, wm));
      battery.position.set(0, -4.7, 2.5);
      path = (u) => { const a = u * 2 * PI * 3; return new THREE.Vector3(0, -RC * 1.05 * Math.cos(a), RC * 1.05 * Math.sin(a)); };
    }
    // + terminal on the side where the current leaves the generator
    const plusLeft = sI > 0;
    tP.position.set(plusLeft ? -0.6 : 0.6, 0.85, 0); tM.position.set(plusLeft ? 0.6 : -0.6, 0.85, 0);
  }
  const Bat = (p) => {                                         // field in tesla at p (scene units)
    if (mode === "wire") { const r = Math.hypot(p.x, p.z) * U; if (r < 1e-4) return new THREE.Vector3(); const k = 2e-7 * P.I / r; return new THREE.Vector3(p.z, 0, -p.x).normalize().multiplyScalar(k); }
    const b = new THREE.Vector3(), dl = new THREE.Vector3(), r = new THREE.Vector3(), c = new THREE.Vector3();
    for (const [a, e] of segs) { dl.subVectors(e, a).multiplyScalar(U); r.subVectors(p, a).addScaledVector(dl, -0.5 / U).multiplyScalar(U); const d = r.length(); if (d < 1e-4) continue; c.crossVectors(dl, r).multiplyScalar(1 / (d * d * d)); b.add(c); }
    return b.multiplyScalar(1e-7 * P.I * mult);
  };
  function buildLines() {
    clearGroup(linesG); if (Math.abs(P.I) < 1e-6) return;
    const lines = [];
    if (mode === "wire") {
      [0.7, 1.4, 2.3, 3.4, 4.7].forEach((r) => { const pts = []; for (let i = 0; i <= 120; i++) { const a = (P.I > 0 ? 1 : -1) * i / 120 * 2 * PI; pts.push(new THREE.Vector3(r * Math.sin(a), 0.06, r * Math.cos(a))); } lines.push(pts); });
      [-2.5, 2.5].forEach((y) => [1.4, 3.4].forEach((r) => { const pts = []; for (let i = 0; i <= 120; i++) { const a = (P.I > 0 ? 1 : -1) * i / 120 * 2 * PI; pts.push(new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a))); } lines.push(pts); }));
      drawLines(linesG, lines, VIOLET, { r: 0.03, heads: 3 });
      return;
    }
    const starts = [new THREE.Vector3(0, 0, 0)], R0 = mode === "sol" ? [0.55, 1.05] : [0.7, 1.3, 1.75];
    R0.forEach((r) => [0, PI / 2, PI, 1.5 * PI].forEach((a) => starts.push(new THREE.Vector3(0, r * Math.cos(a), r * Math.sin(a)))));
    const box = (p) => Math.abs(p.x) > 11 || Math.abs(p.y) > 6.5 || Math.abs(p.z) > 7;
    starts.forEach((p0) => {
      const f = traceLine(Bat, p0, 1, 0.12, 520, (p, i) => box(p) || (i > 30 && p.distanceTo(p0) < 0.13));
      const closed = f.length > 30 && f[f.length - 1].distanceTo(p0) < 0.2;
      if (closed) { lines.push(f); return; }
      const bwd = traceLine(Bat, p0, -1, 0.12, 520, (p) => box(p)).reverse(); lines.push(bwd.concat(f.slice(1)));
    });
    drawLines(linesG, lines, VIOLET, { r: 0.028, heads: 3 });
  }
  // faces of the solenoid / coil
  function faces() {
    faceA.visible = faceB.visible = mode !== "wire" && Math.abs(P.I) > 1e-6; iTxt.visible = true;
    if (mode === "wire") { iTxt.position.set(-0.6, P.I >= 0 ? 3.6 : -3.2, 0); iTxt.setText(P.I >= 0 ? "I ↑" : "I ↓", "#c8743a"); return; }
    const bx = Bat(new THREE.Vector3(0, 0, 0)).x, xE = mode === "sol" ? LS / 2 + 1.3 : 1.2;
    faceA.setText(bx > 0 ? "N face" : "S face", bx > 0 ? "#d1453b" : "#2f6fd6"); faceA.position.set(xE, 1.6, 0);
    faceB.setText(bx > 0 ? "S face" : "N face", bx > 0 ? "#2f6fd6" : "#d1453b"); faceB.position.set(-xE, 1.6, 0);
    iTxt.setText("I", "#c8743a"); iTxt.position.set(0, mode === "sol" ? RS + 0.9 : RC + 0.7, 0.4);
  }
  const grid = miniNeedles(scene, 160); let showGrid = true;
  function buildGrid() {
    grid.show(showGrid && Math.abs(P.I) > 1e-6); if (!showGrid) return; const list = [];
    if (mode === "wire") { [1.4, 3.4].forEach((r) => { for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI, p = new THREE.Vector3(r * Math.cos(a), 0.1, r * Math.sin(a)), b = Bat(p); list.push([p, Math.atan2(-b.z, b.x)]); } }); }
    else for (let x = -9; x <= 9.1; x += 1.5) for (let z = -5.5; z <= 5.6; z += 1.1) {
      const p = new THREE.Vector3(x, 0, z), wireNear = mode === "sol" ? (Math.abs(x) < LS / 2 + 0.3 && Math.abs(Math.abs(z) - RS) < 0.35) : (Math.abs(x) < 0.4 && Math.abs(Math.abs(z) - RC) < 0.4);
      if (wireNear) continue; const b = Bat(p); list.push([p, Math.atan2(-b.z, b.x)]);
    }
    grid.set(list);
  }
  const comp = compassNeedle(1.25); scene.add(comp); comp.position.set(1.4, 0.04, 1.0);
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.04);
  grab(ctx, cam, () => comp.userData.parts, (ray) => { const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) comp.position.set(clamp(p.x, -9.5, 9.5), 0.04, clamp(p.z, -5.8, 5.8)); });
  function rebuild() { buildConductor(); buildLines(); faces(); buildGrid(); }
  const ranges = { wire: null, sol: [100, 1000, 100, 400], coil: [10, 80, 10, 20] };
  root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
    mode = b.dataset.mode; root.querySelectorAll("[data-mode]").forEach((x) => x.classList.toggle("on", x === b));
    const r = ranges[mode]; Nin.closest(".ctl").style.visibility = r ? "visible" : "hidden";
    if (r) { Nin.min = r[0]; Nin.max = r[1]; Nin.step = r[2]; Nin.value = r[3]; Nin.dispatchEvent(new Event("input")); }
    comp.position.set(mode === "wire" ? 1.4 : 0, 0.04, mode === "wire" ? 1.0 : 0); comp.userData.w = 0;
    rebuild();
  }));
  root.querySelector('[data-mode="wire"]').classList.add("on"); Nin.closest(".ctl").style.visibility = "hidden";
  let ready = false, tmr = null;
  const later = () => { clearTimeout(tmr); tmr = setTimeout(rebuild, 140); };
  L.bindRange(root, "I", (v) => { const flipSign = Math.sign(v) !== Math.sign(P.I); P.I = v; if (!ready) return; if (flipSign) later(); else { faces(); } });
  L.bindRange(root, "N", (v) => { P.N = v; if (ready) later(); });
  const gb = root.querySelector('[data-act="grid"]'); gb.classList.add("on"); gb.addEventListener("click", () => { showGrid = !showGrid; gb.classList.toggle("on", showGrid); buildGrid(); });
  root.querySelector('[data-act="lines"]').addEventListener("click", (e) => { linesG.visible = !linesG.visible; e.target.classList.toggle("on", linesG.visible); });
  root.querySelector('[data-act="lines"]').classList.add("on");
  ready = true;
  let last = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    const sp = P.I * 0.03;
    dots.forEach((d, k) => { d.userData.u = (d.userData.u + dt * sp + 1) % 1; d.position.copy(path(d.userData.u)); d.visible = Math.abs(P.I) > 1e-6 && (mode !== "coil" || k < 60); });
    copper.emissive.setHex(GOLD); copper.emissiveIntensity = Math.abs(P.I) / 5 * 0.35;
    const bp = Bat(comp.position.clone().setY(0)), bmag = bp.length();
    swingNeedle(comp, bp.x, bp.z, bmag > 1e-7 ? 1 : 0, dt);
    renderer.render(scene, camera);
    const d = Math.hypot(comp.position.x, comp.position.z) * U * 100;
    const fx = mode === "wire" ? [["B = 2×10⁻⁷ I / d =", F(2e-7 * Math.abs(P.I) / Math.max(0.005, d / 100) * 1e3, 3) + " mT at d = " + F(d, 1) + " cm", "good"]]
      : mode === "sol" ? [["inside: B = 4π×10⁻⁷ N I / ℓ =", F(MU * P.N * Math.abs(P.I) / (LS * U) * 1e3, 2) + " mT  (ℓ = 40 cm)", "good"]]
      : [["centre: B = 2π×10⁻⁷ N I / R =", F(2 * PI * 1e-7 * P.N * Math.abs(P.I) / (RC * U) * 1e3, 2) + " mT  (R = 10 cm)", "good"]];
    chips(out, fx.concat([["B at the compass ≈", Math.abs(P.I) < 1e-6 ? "0 (no current, no field)" : F(bmag * 1e3, bmag * 1e3 < 0.1 ? 3 : 2) + " mT"], ["I =", F(P.I, 1) + " A"], ["reverse I →", "B reverses"]]));
    requestAnimationFrame(frame);
  }
  rebuild(); requestAnimationFrame(frame);
}

/* ================================================= P3. Laplace's force: Laplace rails */
function laplaceLab(root) {
  const cam = { r: 11.5, yaw: 0.95, pitch: 0.3 };
  const ctx = base(root, cam, new THREE.Vector3(0.3, 0.7, 0), [0.54, 0.95]);
  const { renderer, scene, camera } = ctx;
  const out = root.querySelector(".readout");
  const board = new THREE.Mesh(new THREE.BoxGeometry(15, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.9 })); board.position.set(0, -1.15, 0); scene.add(board);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.85, roughness: 0.3 });
  const P = { I: 5, B: 0.2, l: 10, al: 90 }; let sI = 1, sB = 1, closed = false, x = 0, v = 0;
  const RY = 0.8, XL = -6, XR = 6;
  const railG = new THREE.Group(); scene.add(railG);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 20), copperMat()); rod.rotation.x = PI / 2; scene.add(rod);
  // U-shaped magnet straddling the rails: N branch above, S branch below, B vertical (tilted by the angle slider)
  const mag = new THREE.Group(); mag.position.set(0, RY, 0); scene.add(mag);
  const brT = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 4.2), new THREE.MeshStandardMaterial({ color: RED, roughness: 0.35 })), brB = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 4.2), new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.35 }));
  brT.position.set(0, 1.9, -0.5); brB.position.set(0, -1.9, -0.5); mag.add(brT); mag.add(brB);
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 0.6), new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.6, roughness: 0.35 })); back.position.set(0, 0, -2.6); mag.add(back);
  const lT = textSprite("N", "#fff", 0.6), lB = textSprite("S", "#fff", 0.6); lT.position.set(1.7, 1.9, 1.0); lB.position.set(1.7, -1.9, 1.0); mag.add(lT); mag.add(lB);
  const bArrows = []; for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) { const a = arrowMesh(VIOLET, 0.75); a.position.set(ix * 1.1, 1.45, iz * 1.0 + 0.0); a.rotation.z = PI; mag.add(a); bArrows.push(a); }
  const bTxt = textSprite("B", css("--chap") || "#5b45c4", 0.55); bTxt.position.set(-1.9, 0.9, 1.2); mag.add(bTxt);
  // generator and switch at the left end
  const gen = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.4), new THREE.MeshStandardMaterial({ color: 0x2e3440 })); gen.position.set(XL - 1.4, -0.5, 0); scene.add(gen);
  const gP = textSprite("+", "#d1453b", 0.7), gM = textSprite("−", "#2f6fd6", 0.7); scene.add(gP); scene.add(gM);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.7 })); sw.geometry.translate(0.45, 0, 0); scene.add(sw);
  const wm = new THREE.MeshStandardMaterial({ color: 0x222831 });
  const fArrow = arrowMesh(0x1f7a4d, 1), iArrow = arrowMesh(0xc8743a, 1); scene.add(fArrow); scene.add(iArrow);
  const fTxt = textSprite("F", "#1f7a4d", 0.6), iTxt = textSprite("I", "#c8743a", 0.55); scene.add(fTxt); scene.add(iTxt);
  const dots = []; const dm = new THREE.MeshBasicMaterial({ color: GOLD });
  for (let k = 0; k < 46; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), dm); d.userData.u = k / 46; dots.push(d); scene.add(d); }
  let W = 2, leads = [];
  function buildRails() {
    clearGroup(railG); W = P.l / 5;
    [-1, 1].forEach((s) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, XR - XL, 12), steel); r.rotation.z = PI / 2; r.position.set((XL + XR) / 2, RY, s * W / 2); railG.add(r);
      [XL + 0.4, XR - 0.4, -2.2, 2.2].forEach((xx) => { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, RY + 1.0, 8), new THREE.MeshStandardMaterial({ color: 0x55606e })); post.position.set(xx, (RY - 1.0) / 2, s * W / 2); railG.add(post); }); });
    railG.add(tube([new THREE.Vector3(XL, RY, -W / 2), new THREE.Vector3(XL - 0.8, RY, -W / 2), new THREE.Vector3(XL - 1.2, 0.1, -0.4)], 0.045, wm));
    railG.add(tube([new THREE.Vector3(XL, RY, W / 2), new THREE.Vector3(XL - 0.5, RY, W / 2), new THREE.Vector3(XL - 0.7, 0.1, 0.5)], 0.045, wm));
    sw.position.set(XL - 0.8, RY + 0.02, W / 2);
    rod.scale.y = W + 0.8;
  }
  const seg = root.querySelectorAll.bind(root);
  const btnClose = root.querySelector('[data-act="close"]');
  btnClose.addEventListener("click", () => { closed = !closed; btnClose.textContent = closed ? "⏻ Open the switch" : "⏻ Close the switch"; });
  root.querySelector('[data-act="revI"]').addEventListener("click", () => { sI = -sI; });
  root.querySelector('[data-act="flipB"]').addEventListener("click", () => { sB = -sB; });
  root.querySelector('[data-act="reset"]').addEventListener("click", () => { x = 0; v = 0; });
  ["I", "B", "al"].forEach((n) => L.bindRange(root, n, (val) => (P[n] = val)));
  L.bindRange(root, "l", (val) => { P.l = val; buildRails(); });
  // drag the rod back by hand
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -RY);
  grab(ctx, cam, () => [rod], (ray) => { const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) { x = clamp(p.x, XL + 0.6, XR - 0.6); v = 0; } });
  let last = 0, spin = 0;
  function frame(ts) {
    if (!visible(root)) { last = 0; return requestAnimationFrame(frame); }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    const al = P.al * PI / 180, beta = PI / 2 - al;              // magnet tilted about the rails: B makes α with the rod
    mag.rotation.x = -beta * sB;
    const inField = Math.abs(x) < 1.65, I = closed ? P.I : 0, l = P.l / 100;
    const Fm = I * l * P.B * Math.sin(al), Fx = Fm * sI * sB;        // N, along +x or −x
    const a = (inField ? Fx : 0) * 6 - 1.6 * v;
    v += a * dt; x += v * dt; if (x > XR - 0.6) { x = XR - 0.6; v = 0; } if (x < XL + 0.6) { x = XL + 0.6; v = 0; }
    spin += v * dt / 0.13; rod.position.set(x, RY + 0.2, 0); rod.rotation.set(PI / 2, spin, 0);
    // swap the colours and letters when B is reversed
    brT.material.color.setHex(sB > 0 ? RED : BLUE); brB.material.color.setHex(sB > 0 ? BLUE : RED); lT.setText(sB > 0 ? "N" : "S"); lB.setText(sB > 0 ? "S" : "N");
    bArrows.forEach((ar) => { ar.setLen(0.8 + P.B * 3); ar.userData.m.opacity = 0.35 + P.B; });
    sw.rotation.z = closed ? 0 : 0.6;
    // generator polarity: I > 0 crosses the rod towards +z
    gP.position.set(XL - 1.4, 0.25, sI > 0 ? -0.4 : 0.4); gM.position.set(XL - 1.4, 0.25, sI > 0 ? 0.4 : -0.4);
    const on = closed && I > 0;
    // current dots: generator → rail (−z) → rod (−z → +z) → rail (+z) → generator, reversed if sI < 0
    const Lr = x - XL, per = 2 * Lr + W;
    dots.forEach((d) => { d.visible = on; if (!on) return; d.userData.u = (d.userData.u + dt * sI * 0.5 * (P.I / 5) / Math.max(1, per / 6) + 1) % 1; let s = d.userData.u * per, px, pz;
      if (s < Lr) { px = XL + s; pz = -W / 2; } else if ((s -= Lr) < W) { px = x; pz = -W / 2 + s; } else { s -= W; px = x - s; pz = W / 2; }
      d.position.set(px, RY + (Math.abs(px - x) < 0.01 ? 0.36 : 0.12), pz); });
    rod.material.emissive.setHex(GOLD); rod.material.emissiveIntensity = on ? 0.3 : 0;
    iArrow.visible = iTxt.visible = on; if (on) { iArrow.setLen(1.4); iArrow.rotation.set(sI > 0 ? PI / 2 : -PI / 2, 0, 0); iArrow.position.set(x, RY + 0.75, sI > 0 ? -0.7 : 0.7); iTxt.position.set(x - 0.45, RY + 1.05, 0); }
    const show = on && inField && Math.abs(Fm) > 1e-5;
    fArrow.visible = fTxt.visible = show; if (show) { const len = clamp(0.8 + Fm * 8, 0.8, 3.2); fArrow.setLen(len); fArrow.rotation.set(0, 0, Fx > 0 ? -PI / 2 : PI / 2); fArrow.position.set(x, RY + 0.2, 0); fTxt.position.set(x + Math.sign(Fx) * (len + 0.4), RY + 0.6, 0); }
    renderer.render(scene, camera);
    chips(out, [["F = I·ℓ·B·sin α =", F(Fm * 1000, 1) + " mN", Fm > 1e-6 ? "good" : ""], ["α = (ℓ, B) =", P.al + "°"], ["direction of F:", !on ? "no current → no force" : !inField ? "rod outside the field → no force" : Fx > 0 ? "towards +x (to the right)" : "towards −x (to the left)"],
      ["rule:", "F = I ℓ ∧ B: the trihedron (Iℓ, B, F) is direct"]]);
    requestAnimationFrame(frame);
  }
  buildRails(); requestAnimationFrame(frame);
}

/* ================================================= lazy start */
const LABS = [["sim3d-magnets", magnetsLab], ["sim3d-current", currentLab], ["sim3d-laplace", laplaceLab], ["sim3d-flux", fluxLab], ["sim3d-coil", coilLab], ["sim3d-lenz", lenzLab], ["sim3d-tube", tubeLab], ["sim3d-rails", railsLab], ["sim3d-plane", planeLab], ["sim3d-frame", frameLab], ["sim3d-alt", altLab]];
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
