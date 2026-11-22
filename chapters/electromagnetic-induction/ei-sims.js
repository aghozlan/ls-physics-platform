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

  /* ------------------------------------------------ 4. Faraday graph lab: drag Φ(t), read e(t) */
  sims["sim-faraday"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g, map = null, drag = -1;
    const T = [0, 1, 2, 3, 4, 5];
    const presets = { ramp: [0, 4, 8, 8, 8, 8], tri: [0, 6, 0, -6, 0, 0], plateau: [0, 6, 6, 6, 0, 0], step: [0, 0, 8, 8, -4, -4] };
    let P = presets.plateau.slice(), tc = 0, lastT = 0, running = false;
    root.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { P = presets[b.dataset.preset].slice(); tc = 0; draw(); }));
    function tick(ts) { if (!visible(cv)) { running = false; lastT = 0; return; } const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0; lastT = ts; tc = (tc + dt * 0.8) % 5; draw(); requestAnimationFrame(tick); }
    const kick = () => { if (!running) { running = true; lastT = 0; requestAnimationFrame(tick); } };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener("pointerdown", (e) => { if (!map) return; const [x, y] = pos(e); let best = -1, bd = 26; T.forEach((t, i) => { const d = Math.hypot(map.X(t) - x, map.Y(P[i]) - y); if (d < bd) { bd = d; best = i; } }); if (best > 0) { drag = best; cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
    cv.addEventListener("pointermove", (e) => { if (drag < 0) return; const [, y] = pos(e); P[drag] = clamp(Math.round(map.inv(y)), -10, 10); draw(); });
    cv.addEventListener("pointerup", () => (drag = -1));
    cv.style.touchAction = "none";
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const wide = w >= 520, l = 52, r = wide ? w - 150 : w - 18, top = { l, r, t: 18, b: h * 0.47 }, bot = { l, r, t: h * 0.58, b: h - 24 };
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
      // moving cursor: the instant t, the tangent to Φ(t), and a galvanometer reading e
      const k = Math.min(4, Math.floor(tc)), u = tc - k, phiT = P[k] + (P[k + 1] - P[k]) * u, eT = E[k];
      ctx.strokeStyle = RED; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(A.X(tc), top.t); ctx.lineTo(A.X(tc), bot.b); ctx.stroke(); ctx.setLineDash([]);
      line(ctx, [[A.X(tc - 0.45), A.Y(phiT + (P[k + 1] - P[k]) * -0.45)], [A.X(tc + 0.45), A.Y(phiT + (P[k + 1] - P[k]) * 0.45)]], RED, 2.4);
      ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(A.X(tc), A.Y(phiT), 5, 0, 2 * PI); ctx.fill(); ctx.beginPath(); ctx.arc(B.X(tc), B.Y(eT), 5, 0, 2 * PI); ctx.fill();
      if (wide) {
        const gx = w - 72, gy = h * 0.5, R = 56;
        rrect(ctx, gx - 66, gy - 72, 132, 120, 12, "#2e3440"); rrect(ctx, gx - 58, gy - 64, 116, 82, 8, "#f7f4ea");
        ctx.strokeStyle = "#222"; for (let q = -5; q <= 5; q++) { const a = -PI / 2 + q * PI / 15; ctx.lineWidth = q % 5 ? 1 : 2; ctx.beginPath(); ctx.moveTo(gx + R * Math.cos(a), gy + 10 + R * Math.sin(a)); ctx.lineTo(gx + (R - (q % 5 ? 6 : 10)) * Math.cos(a), gy + 10 + (R - (q % 5 ? 6 : 10)) * Math.sin(a)); ctx.stroke(); }
        const a = -PI / 2 + clamp(eT / 10, -1, 1) * PI / 3; ctx.strokeStyle = "#c0262d"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(gx, gy + 10); ctx.lineTo(gx + (R - 4) * Math.cos(a), gy + 10 + (R - 4) * Math.sin(a)); ctx.stroke();
        text(ctx, "−", gx - 46, gy + 4, "#222", 14, "center", true); text(ctx, "+", gx + 46, gy + 4, "#222", 14, "center", true); text(ctx, "G", gx, gy + 34, "#e0a526", 14, "center", true);
        text(ctx, `t = ${tc.toFixed(1)} s`, gx, gy - 88, c.ink, 13, "center", true); text(ctx, `e = ${F(eT, 1)} mV`, gx, gy + 66, eT > 0 ? c.ok : eT < 0 ? c.bad : c.muted, 13, "center", true);
        text(ctx, "red line = tangent", gx, gy + 86, c.muted, 11, "center");
      }
      chips(out, [[`now t = ${tc.toFixed(1)} s: slope of Φ =`, F(-eT, 1) + " mWb/s"], ["e = −slope =", F(eT, 1) + " mV", eT > 0 ? "good" : eT < 0 ? "bad" : ""]].concat(E.map((e, i) => [`[${i}; ${i + 1}] s:`, F(e, 1) + " mV"])));
      kick();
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

  /* ------------------------------------------------ 8. energy chain of the rod on rails */
  sims["sim-energy"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g;
    const v = {};
    let ph = 0, lastE = 0, runE = false;
    ["vv", "B", "l", "R"].forEach((k) => L.bindRange(root, k, (x) => { v[k] = x; draw(); }));
    function tickE(ts) { if (!visible(cv)) { runE = false; lastE = 0; return; } const dt = lastE ? Math.min(0.05, (ts - lastE) / 1000) : 0; lastE = ts; ph += dt * v.vv * 0.35; draw(); requestAnimationFrame(tickE); }
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      if (!runE) { runE = true; lastE = 0; requestAnimationFrame(tickE); }
      const l = v.l / 100, e = v.B * l * v.vv, i = e / v.R, Fl = i * l * v.B, Pop = Fl * v.vv, PJ = v.R * i * i;
      // scene: rails seen from above
      const x0 = 30, x1 = w * 0.55, yA = h * 0.22, yB = h * 0.22 + clamp(v.l * 7, 40, h * 0.5);
      line(ctx, [[x1, yA], [x0, yA], [x0, yB], [x1, yB]], c.muted, 3);
      rrect(ctx, x0 - 10, (yA + yB) / 2 - 18, 20, 36, 4, c.paper, c.ink, 2); text(ctx, "R", x0 + 16, (yA + yB) / 2, c.ink, 13, "left", true);
      const rx = x0 + 40 + (x1 - x0 - 60) * (ph % 1);
      ctx.fillStyle = "rgba(224,165,38,.25)"; ctx.fillRect(x0, yA, rx - x0, yB - yA);
      line(ctx, [[rx, yA - 10], [rx, yB + 10]], COPPER, 6);
      for (let x = x0 + 14; x < x1; x += 22) for (let y = yA + 12; y < yB - 4; y += 22) { ctx.fillStyle = c.chap; ctx.globalAlpha = 0.35 + v.B * 0.65; ctx.beginPath(); ctx.arc(x, y, 1.2 + v.B * 3, 0, 2 * PI); ctx.fill(); ctx.globalAlpha = 1; }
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
