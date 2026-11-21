/* =========================================================
   Electromagnetic Induction — live models (2D canvas)
   Conventions of the LS official exams: Φ = N B S cos θ, θ = (n, B),
   n given by the chosen positive direction (right-hand rule), e = −dΦ/dt,
   e > 0 ⇒ the induced current flows in the positive direction.
   ========================================================= */
(function () {
  "use strict";
  const L = window.LSP;
  const C = () => ({
    ink: L.css("--ink"), muted: L.css("--muted"), chap: L.css("--chap"), acc: L.css("--accent"), paper: L.css("--paper"),
    grid: L.css("--grid"), ok: L.css("--ok"), line: L.css("--line"), bad: L.css("--bad"), bg: L.css("--bg"), soft: L.css("--chap-soft")
  });
  const F = L.fmt, PI = Math.PI, RED = "#d1453b", BLUE = "#2f6fd6", COPPER = "#c8743a", GOLD = "#e0a526";
  const sims = {};
  const visible = (el) => el && el.offsetParent !== null && el.clientWidth > 0;
  const chips = (el, items) => { el.innerHTML = items.map(([k, v, cls]) => `<span class="chip ${cls || ""}">${k} <b>${v}</b></span>`).join(""); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function text(ctx, s, x, y, col, size, align, bold) {
    ctx.fillStyle = col; ctx.font = `${bold ? "700 " : ""}${size || 13}px Atkinson Hyperlegible, system-ui, sans-serif`;
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
  }
  function rrect(ctx, x, y, w, h, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
  }
  const line = (ctx, pts, col, w, dash) => {
    ctx.strokeStyle = col; ctx.lineWidth = w || 2; ctx.setLineDash(dash || []); ctx.lineJoin = "round"; ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]);
  };
  function frame(ctx, c, box, xr, yr, lab) {
    const { l, r, t, b } = box, X = (v) => l + (v - xr[0]) / (xr[1] - xr[0]) * (r - l), Y = (v) => b - (v - yr[0]) / (yr[1] - yr[0]) * (b - t);
    ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
    (lab.xt || []).forEach((v) => { ctx.beginPath(); ctx.moveTo(X(v), t); ctx.lineTo(X(v), b); ctx.stroke(); if (lab.xl) text(ctx, lab.xl(v), X(v), b + 12, c.muted, 11, "center"); });
    (lab.yt || []).forEach((v) => { ctx.beginPath(); ctx.moveTo(l, Y(v)); ctx.lineTo(r, Y(v)); ctx.stroke(); if (lab.yl) text(ctx, lab.yl(v), l - 5, Y(v), c.muted, 11, "right"); });
    ctx.strokeStyle = c.muted; ctx.lineWidth = 1.3; ctx.beginPath();
    const y0 = clamp(Y(0), t, b); ctx.moveTo(l, y0); ctx.lineTo(r, y0); ctx.moveTo(l, t); ctx.lineTo(l, b); ctx.stroke();
    if (lab.xn) text(ctx, lab.xn, r, y0 - 9, c.muted, 12, "right");
    if (lab.yn) text(ctx, lab.yn, l + 6, t + 2, c.muted, 12, "left", true);
    return { X, Y };
  }
  function magnetBar(ctx, x, y, w, h, nRight, labels) {
    const half = w / 2;
    rrect(ctx, x - half, y - h / 2, half, h, 4, nRight ? BLUE : RED);
    rrect(ctx, x, y - h / 2, half, h, 4, nRight ? RED : BLUE);
    if (labels !== false) { text(ctx, nRight ? "S" : "N", x - half / 2, y, "#fff", 14, "center", true); text(ctx, nRight ? "N" : "S", x + half / 2, y, "#fff", 14, "center", true); }
  }
  // circulation arrow on an ellipse (cx, cy, rx, ry), dir = +1 anticlockwise on screen
  function circArrow(ctx, cx, cy, rx, ry, dir, col, w) {
    ctx.strokeStyle = col; ctx.lineWidth = w || 2.5; ctx.beginPath();
    const a0 = -PI * 0.15, a1 = a0 - dir * PI * 1.55;
    ctx.ellipse(cx, cy, rx, ry, 0, a0, a1, dir > 0); ctx.stroke();
    const ex = cx + rx * Math.cos(a1), ey = cy + ry * Math.sin(a1), tx = -dir * -rx * Math.sin(a1), ty = -dir * ry * Math.cos(a1);
    const ang = Math.atan2(-dir * ry * Math.cos(a1), dir * rx * Math.sin(a1));
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 11 * Math.cos(ang - 0.45), ey - 11 * Math.sin(ang - 0.45)); ctx.lineTo(ex - 11 * Math.cos(ang + 0.45), ey - 11 * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill();
    void tx; void ty;
  }

  /* ------------------------------------------------ 1. flux explorer */
  sims["sim-flux"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g, flip = false;
    const v = {};
    ["N", "B", "S", "th"].forEach((k) => L.bindRange(root, k, (x) => { v[k] = x; draw(); }));
    root.querySelector("[data-act=flip]").addEventListener("click", () => { flip = !flip; draw(); });
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const cx = w * 0.42, cy = h * 0.52, R = Math.min(w * 0.17, h * 0.33);
      // field lines (B along +x)
      for (let k = -3; k <= 3; k++) { const y = cy + k * h * 0.12; L.arrow(ctx, 20, y, w * 0.8, y, c.chap + "88", 1.4); }
      text(ctx, "B", w * 0.8 + 8, cy - h * 0.36, c.chap, 15, "left", true);
      const th = (flip ? 180 - v.th : v.th) * PI / 180;     // angle (n, B)
      const nAng = th;                                       // n in the horizontal plane at angle θ from +x
      const P = (x, y, z) => [cx + x - 0.5 * z, cy - y + 0.22 * z];
      const e1 = [-Math.sin(nAng), 0, Math.cos(nAng)];       // horizontal vector of the loop plane
      const pts = []; for (let i = 0; i <= 72; i++) { const u = i / 72 * 2 * PI; pts.push(P(R * Math.cos(u) * e1[0], R * Math.sin(u), R * Math.cos(u) * e1[2])); }
      const frac = Math.abs(Math.cos(th));
      ctx.fillStyle = `rgba(224,165,38,${0.12 + 0.4 * frac})`; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill();
      for (let k = 0; k < Math.min(6, Math.ceil(v.N / 80)); k++) line(ctx, pts.map(([x, y]) => [x + k * 2.2 * Math.cos(nAng), y - k * 0.8 * Math.sin(nAng)]), COPPER, 2.2);
      // positive direction arrow on the loop (anticlockwise seen from the tip of n)
      const q = P(0, R, 0), q2 = P(R * 0.45 * e1[0], R * 0.97, R * 0.45 * e1[2]);
      L.arrow(ctx, q[0], q[1], q2[0], q2[1], c.ink, 2.6);
      text(ctx, "+", q[0] + 10, q[1] - 10, c.ink, 15, "center", true);
      // normal vector
      const nEnd = P(R * 1.15 * Math.cos(nAng), 0, R * 1.15 * Math.sin(nAng));
      L.arrow(ctx, cx, cy, nEnd[0], nEnd[1], RED, 3); text(ctx, "n", nEnd[0] + 8, nEnd[1] - 8, RED, 15, "left", true);
      // angle arc
      ctx.strokeStyle = c.muted; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const a = th * i / 20, p = P(R * 0.45 * Math.cos(a), 0, R * 0.45 * Math.sin(a)); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke();
      text(ctx, "θ", P(R * 0.55 * Math.cos(th / 2), 0, R * 0.55 * Math.sin(th / 2))[0] + 6, P(0, 0, R * 0.55 * Math.sin(th / 2))[1] + 10, c.muted, 14, "left", true);
      // flux bar
      const S = v.S * 1e-4, phi = v.N * v.B * S * Math.cos(th);
      const bx = w * 0.86, bh = h * 0.7, by = h * 0.15, max = Math.max(1e-9, v.N * v.B * S);
      rrect(ctx, bx, by, 26, bh, 6, c.grid);
      const mid = by + bh / 2, hh = clamp(phi / max, -1, 1) * bh / 2;
      ctx.fillStyle = phi >= 0 ? c.ok : c.bad; ctx.fillRect(bx + 3, Math.min(mid, mid - hh), 20, Math.abs(hh));
      line(ctx, [[bx - 4, mid], [bx + 30, mid]], c.muted, 1.2); text(ctx, "Φ", bx + 13, by - 10, c.ink, 15, "center", true); text(ctx, "+NBS", bx + 32, by + 6, c.muted, 11); text(ctx, "−NBS", bx + 32, by + bh - 6, c.muted, 11);
      chips(out, [["Φ = N·B·S·cos θ =", F(phi * 1000, 3) + " mWb", phi > 1e-9 ? "good" : phi < -1e-9 ? "bad" : ""], ["θ = (n, B) =", Math.round(th * 180 / PI) + "°"],
        ["cos θ =", F(Math.cos(th), 3)], [Math.abs(Math.cos(th)) < 0.02 ? "B ∥ plane of the loop:" : "", Math.abs(Math.cos(th)) < 0.02 ? "Φ = 0" : ""]].filter((x) => x[0]));
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 2. Lenz detective */
  sims["sim-lenz"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout"), fb = root.querySelector(".lenzfb");
    let g, pole = "N", motion = "in", t = 0, run = false, last = 0, guess = {}, revealed = false;
    root.querySelectorAll("[data-pole]").forEach((b) => b.addEventListener("click", () => { pole = b.dataset.pole; reset(); }));
    root.querySelectorAll("[data-motion]").forEach((b) => b.addEventListener("click", () => { motion = b.dataset.motion; reset(); }));
    root.querySelectorAll("[data-face]").forEach((b) => b.addEventListener("click", () => { guess.face = b.dataset.face; mark(); }));
    root.querySelectorAll("[data-turn]").forEach((b) => b.addEventListener("click", () => { guess.turn = b.dataset.turn; mark(); }));
    root.querySelector("[data-act=play]").addEventListener("click", () => { t = 0; run = true; revealed = true; last = 0; requestAnimationFrame(loop); verdict(); });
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
    function reset() { t = 0; run = false; revealed = false; guess = {}; fb.className = "lenzfb"; fb.textContent = "Make your two predictions, then press ▶ Play."; mark(); draw(); }
    function loop(ts) { if (!run) return; const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; t += dt; if (t > 2.2) { t = 2.2; run = false; } draw(); if (run) requestAnimationFrame(loop); }
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const cy = h * 0.5, coilX = w * 0.56, cw = w * 0.12, ch = h * 0.5;
      const p = Math.min(1, t / 2), x0 = motion === "in" ? w * 0.08 : w * 0.34, x1 = motion === "in" ? w * 0.34 : w * 0.08;
      const mx = x0 + (x1 - x0) * (p < 1 ? p : 1), mw = w * 0.2;
      // magnet: pole facing the coil on the right end
      magnetBar(ctx, mx, cy, mw, h * 0.16, pole === "N");
      if (run || t > 0) L.arrow(ctx, mx, cy - h * 0.16, mx + (motion === "in" ? 1 : -1) * w * 0.07, cy - h * 0.16, c.ink, 2.4);
      // coil (side view): loops
      for (let i = 0; i < 9; i++) { const x = coilX + i * cw / 8; ctx.strokeStyle = COPPER; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, cy, 7, ch / 2, 0, 0, 2 * PI); ctx.stroke(); }
      const a = answer(), moving = run && t < 2;
      if (revealed) {
        // induced pole on the face of the coil facing the magnet
        text(ctx, a.face, coilX - 22, cy, a.face === "N" ? RED : BLUE, 22, "center", true);
        if (moving || t >= 2) {
          // induced field arrow inside the coil
          const dir = a.face === "N" ? -1 : 1; // B' leaves through an N face (towards the magnet = −x)
          L.arrow(ctx, coilX + cw / 2 - dir * 34, cy, coilX + cw / 2 + dir * 34, cy, c.chap, 3); text(ctx, "B′ (induced)", coilX + cw / 2, cy - 18, c.chap, 12, "center", true);
        }
      }
      // face view inset
      const fx = w * 0.88, fy = h * 0.42, fr = Math.min(w * 0.08, h * 0.24);
      ctx.strokeStyle = COPPER; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 2 * PI); ctx.stroke();
      text(ctx, "face seen from the magnet", fx, fy + fr + 18, c.muted, 11, "center");
      if (revealed && (moving || t >= 2)) circArrow(ctx, fx, fy, fr * 0.72, fr * 0.72, a.turn === "acw" ? 1 : -1, c.chap, 3);
      else text(ctx, "?", fx, fy, c.muted, 24, "center", true);
      chips(out, [["case:", `${pole} pole ${motion === "in" ? "approaching" : "moving away"}`], ["|Φ| through the coil", motion === "in" ? "increases" : "decreases"], ["Lenz: the coil", motion === "in" ? "repels" : "attracts", "good"]]);
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); reset(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 3. magnet dropped in two tubes */
  sims["sim-tube"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g, run = false, last = 0, s = null;
    const H = 1.0, vt = 0.22;
    root.querySelector("[data-act=drop]").addEventListener("click", () => { s = { t: 0, a: { y: 0, v: 0, t: null }, b: { y: 0, v: 0, t: null } }; run = true; last = 0; requestAnimationFrame(loop); });
    function loop(ts) {
      if (!run) return; const dt = last ? Math.min(0.033, (ts - last) / 1000) : 0; last = ts; s.t += dt;
      const sub = 8;
      for (let i = 0; i < sub; i++) {
        const d = dt / sub;
        if (s.a.y < H) { s.a.v += 9.8 * d; s.a.y += s.a.v * d; if (s.a.y >= H) { s.a.y = H; s.a.t = s.t; } }
        if (s.b.y < H) { s.b.v += (9.8 - 9.8 * s.b.v / vt) * d; s.b.y += s.b.v * d; if (s.b.y >= H) { s.b.y = H; s.b.t = s.t; } }
      }
      if (s.a.t !== null && s.b.t !== null) run = false;
      draw(); if (run) requestAnimationFrame(loop);
    }
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const top = 26, bot = h - 34, tw = Math.min(54, w * 0.12);
      [[w * 0.3, "plastic (PVC) tube", "#c9ccd2", s && s.a], [w * 0.7, "copper tube", COPPER, s && s.b]].forEach(([x, name, colr, st], k) => {
        rrect(ctx, x - tw / 2, top, tw, bot - top, 8, colr + "55", colr, 2);
        text(ctx, name, x, bot + 16, c.ink, 13, "center", true);
        const y = top + 10 + (st ? st.y / H : 0) * (bot - top - 34);
        rrect(ctx, x - 9, y, 18, 15, 3, RED); rrect(ctx, x - 9, y + 15, 18, 15, 3, BLUE);
        if (st && st.t !== null) text(ctx, F(st.t, 2) + " s", x + tw / 2 + 8, bot - 10, k ? c.chap : c.muted, 15, "left", true);
        if (k === 1 && st && st.y > 0.05 && st.y < H) {
          // eddy currents: rings above and below the magnet
          [-1, 1].forEach((sg) => { ctx.strokeStyle = c.chap; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + 12 + sg * 26, tw / 2 + 4, 5, 0, 0, 2 * PI); ctx.stroke(); });
        }
      });
      chips(out, [["free fall in PVC:", s && s.a.t !== null ? F(s.a.t, 2) + " s" : "—"], ["fall in copper:", s && s.b.t !== null ? F(s.b.t, 2) + " s" : (s ? "still falling…" : "—"), "good"],
        ["why?", "eddy currents in the copper oppose the motion (Lenz)"]]);
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 4. Faraday graph lab: drag Φ(t), read e(t) */
  sims["sim-faraday"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g, map = null, drag = -1;
    const T = [0, 1, 2, 3, 4, 5];
    const presets = { ramp: [0, 4, 8, 8, 8, 8], tri: [0, 6, 0, -6, 0, 0], plateau: [0, 6, 6, 6, 0, 0], step: [0, 0, 8, 8, -4, -4] };
    let P = presets.plateau.slice();
    root.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { P = presets[b.dataset.preset].slice(); draw(); }));
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener("pointerdown", (e) => { if (!map) return; const [x, y] = pos(e); let best = -1, bd = 26; T.forEach((t, i) => { const d = Math.hypot(map.X(t) - x, map.Y(P[i]) - y); if (d < bd) { bd = d; best = i; } }); if (best > 0) { drag = best; cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
    cv.addEventListener("pointermove", (e) => { if (drag < 0) return; const [, y] = pos(e); P[drag] = clamp(Math.round(map.inv(y)), -10, 10); draw(); });
    cv.addEventListener("pointerup", () => (drag = -1));
    cv.style.touchAction = "none";
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const l = 52, r = w - 18, top = { l, r, t: 18, b: h * 0.47 }, bot = { l, r, t: h * 0.58, b: h - 24 };
      const A = frame(ctx, c, top, [0, 5], [-10, 10], { xt: T, xl: (v) => v + " s", yt: [-10, -5, 0, 5, 10], yl: (v) => v, xn: "t", yn: "Φ (mWb) — drag the dots" });
      map = { X: A.X, Y: A.Y, inv: (y) => -10 + (top.b - y) / (top.b - top.t) * 20 };
      line(ctx, T.map((t, i) => [A.X(t), A.Y(P[i])]), c.chap, 3);
      T.forEach((t, i) => { ctx.fillStyle = i ? c.chap : c.muted; ctx.beginPath(); ctx.arc(A.X(t), A.Y(P[i]), i ? 7 : 4, 0, 2 * PI); ctx.fill(); });
      const E = []; for (let i = 0; i < 5; i++) E.push(-(P[i + 1] - P[i]) / (T[i + 1] - T[i]));   // mV
      const B = frame(ctx, c, bot, [0, 5], [-12, 12], { xt: T, xl: (v) => v + " s", yt: [-10, -5, 0, 5, 10], yl: (v) => v, xn: "t", yn: "e = −dΦ/dt (mV)" });
      E.forEach((e, i) => {
        line(ctx, [[B.X(T[i]), B.Y(e)], [B.X(T[i + 1]), B.Y(e)]], e > 0 ? c.ok : e < 0 ? c.bad : c.muted, 3.2);
        if (i < 4) line(ctx, [[B.X(T[i + 1]), B.Y(e)], [B.X(T[i + 1]), B.Y(E[i + 1])]], c.muted, 1, [3, 3]);
        const mx = (B.X(T[i]) + B.X(T[i + 1])) / 2;
        text(ctx, e > 0 ? "i > 0 ↻+" : e < 0 ? "i < 0" : "i = 0", mx, bot.t - 10, e > 0 ? c.ok : e < 0 ? c.bad : c.muted, 11, "center", true);
      });
      chips(out, E.map((e, i) => [`[${i}; ${i + 1}] s: e =`, F(e, 1) + " mV", e > 0 ? "good" : e < 0 ? "bad" : ""]));
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 5. the coil as a generator (e, r) + power distribution */
  sims["sim-circuit"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g, ph = 0, run = true, last = 0;
    const v = {};
    ["rate", "r", "R"].forEach((k) => L.bindRange(root, k, (x) => { v[k] = x; draw(); }));
    function loop(ts) { if (!run) return; const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; ph += dt; draw(); if (visible(cv)) requestAnimationFrame(loop); else { run = false; } }
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const e = -v.rate, i = e / (v.r + v.R), uBA = e - v.r * i;     // current oriented A → B inside the coil
      const L0 = w * 0.08, R0 = w * 0.6, T0 = h * 0.2, B0 = h * 0.8;
      // wires
      line(ctx, [[L0, T0], [R0, T0], [R0, B0], [L0, B0], [L0, T0]], c.muted, 2);
      // coil on the left branch, inside a dashed box (equivalent generator)
      rrect(ctx, L0 - 34, h * 0.32, 68, h * 0.36, 8, c.paper, c.chap, 1.5); ctx.setLineDash([5, 4]); rrect(ctx, L0 - 40, h * 0.29, 80, h * 0.42, 10, null, c.chap, 1.2); ctx.setLineDash([]);
      for (let k = 0; k < 6; k++) { ctx.strokeStyle = COPPER; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(L0, h * 0.37 + k * h * 0.05, 18, 5, 0, 0, 2 * PI); ctx.stroke(); }
      text(ctx, "coil (e, r)", L0 + 46, h * 0.31, c.chap, 12, "left", true);
      text(ctx, "A", L0 - 14, T0 + 2, c.ink, 14, "right", true); text(ctx, "B", L0 - 14, B0 - 2, c.ink, 14, "right", true);
      // resistor on the right branch
      rrect(ctx, R0 - 12, h * 0.38, 24, h * 0.24, 4, c.paper, c.ink, 2); text(ctx, "R", R0 + 20, h * 0.5, c.ink, 14, "left", true);
      // moving charges (conventional current)
      const sp = clamp(i * 60, -40, 40), n = 22, per = 2 * (R0 - L0) + 2 * (B0 - T0);
      const at = (s) => { s = ((s % per) + per) % per; if (s < B0 - T0) return [L0, T0 + s]; s -= B0 - T0; if (s < R0 - L0) return [L0 + s, B0]; s -= R0 - L0; if (s < B0 - T0) return [R0, B0 - s]; s -= B0 - T0; return [R0 - s, T0]; };
      ctx.fillStyle = GOLD; for (let k = 0; k < n; k++) { const [x, y] = at(k * per / n + ph * sp * 3); ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 2 * PI); ctx.fill(); }
      if (Math.abs(i) > 1e-6) { const d = i > 0 ? -1 : 1, mx = (R0 + L0) / 2; L.arrow(ctx, mx - 22 * d, T0 - 14, mx + 22 * d, T0 - 14, c.chap, 2.4); text(ctx, "i", mx, T0 - 28, c.chap, 14, "center", true); }
      // power bars
      const bx = w * 0.7, bw = w * 0.27, pTot = e * i, pr = v.r * i * i, pR = uBA * i, max = Math.max(1e-6, Math.abs(pTot)) * 1.05;
      [["e·i (total, from the flux change)", pTot, c.chap], ["r·i² (heat in the coil)", pr, c.bad], ["u_BA·i (given to R)", pR, c.ok]].forEach(([lab, p, col], k) => {
        const y = h * 0.18 + k * h * 0.24; text(ctx, lab, bx, y, c.ink, 12, "left");
        rrect(ctx, bx, y + 10, bw, 14, 5, c.grid); rrect(ctx, bx, y + 10, Math.max(2, bw * clamp(p / max, 0, 1)), 14, 5, col);
        text(ctx, F(p * 1000, 2) + " mW", bx + bw, y, c.muted, 12, "right", true);
      });
      chips(out, [["e = −dΦ/dt =", F(e, 3) + " V"], ["i = e/(R + r) =", F(i * 1000, 2) + " mA", "good"], ["u_BA = e − r·i =", F(uBA, 3) + " V"], ["check: e·i = r·i² + u_BA·i", "✔"]]);
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); if (!run) { run = true; last = 0; } requestAnimationFrame(loop); draw(); }
    size(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 6. frame crossing a field region */
  sims["sim-frame"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g, t = 0, run = false, last = 0;
    const v = {};
    const a = 0.10, b = 0.05, D = 0.20;          // frame length along the motion, frame width, width of the field region (m)
    const tEnd = () => (D + 2 * a + 0.04) / v.vv;
    ["vv", "B", "N"].forEach((k) => L.bindRange(root, k, (x) => { v[k] = x; if (v.vv) t = Math.min(t, tEnd()); draw(); }));
    root.querySelector("[data-act=play]").addEventListener("click", () => { if (t >= tEnd()) t = 0; run = !run; last = 0; if (run) requestAnimationFrame(loop); });
    root.querySelector("[data-act=reset]").addEventListener("click", () => { t = 0; run = false; draw(); });
    const front = (tt) => -a - 0.02 + v.vv * tt + a;         // abscissa of the front side (x = 0: entrance)
    const s = (xf) => Math.max(0, Math.min(xf, D) - Math.max(xf - a, 0));   // length of the frame inside the region
    function loop(ts) { if (!run) return; const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; t += dt * 0.6; if (t >= tEnd()) { t = tEnd(); run = false; } draw(); if (run) requestAnimationFrame(loop); }
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const sc = (w - 60) / (D + 2 * a + 0.08), ox = 30 + (a + 0.04) * sc, top = 16, fh = h * 0.34;
      // field region (B into the page: crosses)
      rrect(ctx, ox, top, D * sc, fh, 6, c.soft, c.chap, 1.2);
      for (let x = ox + 10; x < ox + D * sc - 4; x += 18) for (let y = top + 10; y < top + fh - 4; y += 18) { ctx.strokeStyle = c.chap; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke(); }
      text(ctx, "B (into the page)", ox + D * sc / 2, top + fh + 12, c.chap, 12, "center", true);
      const xf = front(t), y0 = top + fh / 2;
      const fx = ox + (xf - a) * sc, fw = a * sc, fhh = Math.min(b * sc * 1.6, fh * 0.6);
      const sIn = s(xf); ctx.fillStyle = "rgba(224,165,38,.35)"; ctx.fillRect(ox + Math.max(xf - a, 0) * sc, y0 - fhh / 2, sIn * sc, fhh);
      rrect(ctx, fx, y0 - fhh / 2, fw, fhh, 3, null, COPPER, 3);
      L.arrow(ctx, fx + fw + 4, y0, fx + fw + 34, y0, c.ink, 2.2); text(ctx, "v", fx + fw + 38, y0 - 10, c.ink, 13, "left", true);
      // graphs
      const T1 = tEnd(), PhiMax = v.N * v.B * a * b, Emax = v.N * v.B * b * v.vv;
      const phi = (tt) => v.N * v.B * b * s(front(tt)), e = (tt) => { const d = 1e-4; return -(phi(tt + d) - phi(tt - d)) / (2 * d); };
      const l = 54, r = w - 14, g1 = { l, r, t: top + fh + 28, b: top + fh + 28 + (h - fh - 70) / 2 - 8 }, g2 = { l, r, t: g1.b + 22, b: h - 18 };
      const A = frame(ctx, c, g1, [0, T1], [0, PhiMax * 1.25], { yt: [PhiMax], yl: () => "Φmax", xn: "t", yn: "Φ" });
      const ptsA = []; for (let k = 0; k <= 300; k++) { const tt = T1 * k / 300; ptsA.push([A.X(tt), A.Y(phi(tt))]); } line(ctx, ptsA, c.chap, 2.6);
      const Bm = frame(ctx, c, g2, [0, T1], [-Emax * 1.4, Emax * 1.4], { yt: [-Emax, Emax], yl: (v2) => (v2 > 0 ? "+Bbv·N" : "−Bbv·N"), xn: "t", yn: "e" });
      const ptsB = []; for (let k = 0; k <= 300; k++) { const tt = T1 * k / 300; ptsB.push([Bm.X(tt), Bm.Y(e(tt))]); } line(ctx, ptsB, c.acc, 2.6);
      [A, Bm].forEach((M, k) => line(ctx, [[M.X(t), k ? g2.t : g1.t], [M.X(t), k ? g2.b : g1.b]], c.bad, 1.2, [4, 4]));
      const ev = e(t), phase = xf <= 0 ? "outside" : xf < a ? "entering: Φ increases" : xf <= D ? "completely inside: Φ constant" : xf < D + a ? "leaving: Φ decreases" : "outside";
      chips(out, [["phase:", phase], ["Φ =", F(phi(t) * 1000, 3) + " mWb"], ["e =", F(ev * 1000, 2) + " mV", ev > 1e-9 ? "good" : ev < -1e-9 ? "bad" : ""], ["|e|max = N·B·b·v =", F(Emax * 1000, 2) + " mV"]]);
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 7. plane wings as a moving conductor */
  sims["sim-plane"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g, x = 0, run = true, last = 0;
    const v = {};
    ["speed", "span", "Bv"].forEach((k) => L.bindRange(root, k, (val) => { v[k] = val; draw(); }));
    function loop(ts) { if (!run) return; const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; x += dt * v.speed / 400; draw(); if (visible(cv)) requestAnimationFrame(loop); else run = false; }
    function plane(ctx, cx, cy, s, col) {
      ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(cx + 60 * s, cy); ctx.lineTo(cx - 50 * s, cy - 6 * s); ctx.lineTo(cx - 50 * s, cy + 6 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 10 * s, cy); ctx.lineTo(cx - 14 * s, cy - v.span * 1.1 * s); ctx.lineTo(cx - 24 * s, cy - v.span * 1.1 * s); ctx.lineTo(cx - 8 * s, cy);
      ctx.lineTo(cx - 24 * s, cy + v.span * 1.1 * s); ctx.lineTo(cx - 14 * s, cy + v.span * 1.1 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 40 * s, cy); ctx.lineTo(cx - 52 * s, cy - 16 * s); ctx.lineTo(cx - 56 * s, cy - 16 * s); ctx.lineTo(cx - 50 * s, cy); ctx.lineTo(cx - 56 * s, cy + 16 * s); ctx.lineTo(cx - 52 * s, cy + 16 * s); ctx.closePath(); ctx.fill();
    }
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      // dots = vertical component of the Earth's field (out of the page)
      for (let gx = 12; gx < w; gx += 26) for (let gy = 12; gy < h - 30; gy += 26) { ctx.fillStyle = c.chap + "77"; ctx.beginPath(); ctx.arc((gx - (x * 30) % 26 + 26) % w, gy, 2, 0, 2 * PI); ctx.fill(); }
      const cx = w * 0.45, cy = (h - 30) / 2, s = Math.min(1.6, (h - 50) / (v.span * 2.4));
      plane(ctx, cx, cy, s, c.ink);
      const tipY = v.span * 1.1 * s;
      L.arrow(ctx, cx - 19 * s, cy - tipY - 2, cx - 19 * s, cy + tipY + 2, c.ok, 2); text(ctx, "ℓ (wingspan)", cx - 19 * s - 8, cy - tipY + 10, c.ok, 12, "right", true);
      L.arrow(ctx, cx + 70 * s, cy, cx + 70 * s + 60, cy, c.bad, 2.6); text(ctx, "v", cx + 70 * s + 64, cy - 10, c.bad, 14, "left", true);
      const e = v.Bv * 1e-6 * v.span * v.speed / 3.6;
      text(ctx, "• Bv: vertical component of the Earth's magnetic field", 10, h - 14, c.muted, 12, "left");
      chips(out, [["v =", F(v.speed / 3.6, 1) + " m/s"], ["e = Bv·ℓ·v =", F(e, 3) + " V", "good"], ["light a lamp?", "no: no closed circuit can collect it"]]);
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); if (!run) { run = true; last = 0; } requestAnimationFrame(loop); draw(); }
    size(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 8. energy chain of the rod on rails */
  sims["sim-energy"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g;
    const v = {};
    ["vv", "B", "l", "R"].forEach((k) => L.bindRange(root, k, (x) => { v[k] = x; draw(); }));
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const l = v.l / 100, e = v.B * l * v.vv, i = e / v.R, Fl = i * l * v.B, Pop = Fl * v.vv, PJ = v.R * i * i;
      // scene: rails seen from above
      const x0 = 30, x1 = w * 0.55, yA = h * 0.22, yB = h * 0.22 + clamp(v.l * 7, 40, h * 0.5);
      line(ctx, [[x1, yA], [x0, yA], [x0, yB], [x1, yB]], c.muted, 3);
      rrect(ctx, x0 - 10, (yA + yB) / 2 - 18, 20, 36, 4, c.paper, c.ink, 2); text(ctx, "R", x0 + 16, (yA + yB) / 2, c.ink, 13, "left", true);
      const rx = x0 + (x1 - x0) * 0.62;
      ctx.fillStyle = "rgba(224,165,38,.25)"; ctx.fillRect(x0, yA, rx - x0, yB - yA);
      line(ctx, [[rx, yA - 10], [rx, yB + 10]], COPPER, 6);
      for (let x = x0 + 14; x < x1; x += 22) for (let y = yA + 12; y < yB - 4; y += 22) { ctx.fillStyle = c.chap; ctx.beginPath(); ctx.arc(x, y, 2, 0, 2 * PI); ctx.fill(); }
      text(ctx, "B (out of the page)", x0, yB + 22, c.chap, 12, "left", true);
      const fs = clamp(Fl * 40, 14, 70);
      L.arrow(ctx, rx + 4, (yA + yB) / 2 - 8, rx + 4 + fs, (yA + yB) / 2 - 8, c.ok, 3); text(ctx, "F (operator)", rx + 8 + fs, (yA + yB) / 2 - 18, c.ok, 12, "left", true);
      L.arrow(ctx, rx - 4, (yA + yB) / 2 + 10, rx - 4 - fs, (yA + yB) / 2 + 10, c.bad, 3); text(ctx, "F_L (Laplace)", rx - 8 - fs, (yA + yB) / 2 + 24, c.bad, 12, "right", true);
      // energy chain bars
      const bx = w * 0.62, bw = w * 0.34, max = Math.max(1e-6, Pop) * 1.05;
      [["mechanical power F·v", Pop, c.ok], ["electric power e·i", e * i, c.chap], ["Joule power R·i²", PJ, c.bad]].forEach(([lab, p, col], k) => {
        const y = h * 0.18 + k * h * 0.24; text(ctx, lab, bx, y, c.ink, 12, "left");
        rrect(ctx, bx, y + 10, bw, 14, 5, c.grid); rrect(ctx, bx, y + 10, Math.max(2, bw * p / max), 14, 5, col);
        text(ctx, F(p * 1000, 2) + " mW", bx + bw, y, c.muted, 12, "right", true);
      });
      chips(out, [["e = B·ℓ·v =", F(e * 1000, 2) + " mV"], ["i = e/R =", F(i * 1000, 2) + " mA"], ["F_L = i·ℓ·B =", F(Fl * 1000, 3) + " mN"], ["F·v = e·i = R·i²", "✔ energy conserved", "good"]]);
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); return { resize: size, draw };
  };

  /* ------------------------------------------------ cause-of-variation quiz (no canvas) */
  function initSort() {
    document.querySelectorAll(".sortgame").forEach((box) => {
      box.querySelectorAll(".scard").forEach((card) => card.querySelectorAll("button[data-c]").forEach((b) => b.addEventListener("click", () => {
        const ok = b.dataset.c === card.dataset.cause;
        card.querySelectorAll("button[data-c]").forEach((x) => x.classList.remove("on", "right", "wrong"));
        b.classList.add(ok ? "right" : "wrong");
        let fb = card.querySelector(".fb"); if (!fb) { fb = document.createElement("div"); fb.className = "fb"; card.appendChild(fb); }
        fb.textContent = (ok ? "✔ " : "✘ ") + card.dataset.why;
        const done = box.querySelectorAll(".scard .right").length, tot = box.querySelectorAll(".scard").length, sc = box.querySelector(".score");
        if (sc) sc.textContent = done + " / " + tot;
      })));
    });
  }
  /* ------------------------------------------------ derivation stepper */
  function initSteppers() {
    document.querySelectorAll(".stepper").forEach((st) => {
      const lines = [...st.querySelectorAll(".sl")], b = st.querySelector("[data-next]");
      let i = 1; const show = () => lines.forEach((l, j) => (l.hidden = j >= i));
      show();
      b.addEventListener("click", () => {
        if (i >= lines.length) { i = 1; show(); b.textContent = "Next line ▸"; return; }
        lines[i].hidden = false; lines[i].classList.add("pop"); i++;
        b.textContent = i >= lines.length ? "↺ Start again" : "Next line ▸";
      });
    });
  }

  /* ------------------------------------------------ lazy init + resize */
  const live = {};
  function initVisible() {
    Object.keys(sims).forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const cv = el.querySelector("canvas");
      if (!live[id] && visible(cv)) live[id] = sims[id](el);
      else if (live[id] && visible(cv) && Math.abs(cv.clientWidth - (cv._w || 0)) > 4) live[id].resize();
      if (cv) cv._w = cv.clientWidth;
    });
  }
  document.addEventListener("DOMContentLoaded", () => { initSteppers(); initSort(); setTimeout(initVisible, 30); });
  window.addEventListener("lsp-open", () => setTimeout(initVisible, 30));
  window.addEventListener("lsp-panel", () => setTimeout(initVisible, 30));
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { Object.keys(live).forEach((id) => { const cv = document.getElementById(id).querySelector("canvas"); if (visible(cv)) live[id].resize(); }); }, 150); });
  window.addEventListener("lsp-theme", () => Object.values(live).forEach((s) => s.draw && s.draw()));
})();
