/* =========================================================
   Self-induction — live models (2D canvas)
   Conventions of the LS official exams (receiver convention for the coil):
   u(AB) = r i + L di/dt,  e = −L di/dt,  τ = L / R(total),
   growth i = I0 (1 − e^(−t/τ)),  decay i = I0 e^(−t/τ).
   #sim-ui    : draw i(t), read u = L di/dt  (the triangular-current exam method)
   #sim-tau   : find τ on the curve (game: tangent at the origin, 63 % and 37 %)
   #sim-match : match the target curve by choosing L and R (game)
   ========================================================= */
(function () {
  "use strict";
  const L = window.LSP;
  const C = () => ({
    ink: L.css("--ink"), muted: L.css("--muted"), chap: L.css("--chap"), acc: L.css("--accent"), paper: L.css("--paper"),
    grid: L.css("--grid"), ok: L.css("--ok"), line: L.css("--line"), bad: L.css("--bad"), bg: L.css("--bg"), soft: L.css("--chap-soft")
  });
  const F = L.fmt, PI = Math.PI, RED = "#d1453b";
  const sims = {};
  const visible = (el) => el && el.offsetParent !== null && el.clientWidth > 0;
  const chips = (el, items) => { el.innerHTML = items.filter(Boolean).map(([k, v, cls]) => `<span class="chip ${cls || ""}">${k} <b>${v}</b></span>`).join(""); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function text(ctx, s, x, y, col, size, align, bold) {
    ctx.fillStyle = col; ctx.font = `${bold ? "700 " : ""}${size || 13}px Atkinson Hyperlegible, system-ui, sans-serif`;
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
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
  const pos = (cv, e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const niceTicks = (max, n) => { const raw = max / (n || 4), p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p, s = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; const out = []; for (let v = 0; v <= max + 1e-9; v += s) out.push(+v.toFixed(10)); return out; };

  /* ------------------------------------------------ 1. draw i(t), read u = r i + L di/dt */
  sims["sim-ui"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout");
    let g, map = null, drag = -1;
    const T = [0, 5, 10, 15, 20, 25, 30];                 // ms
    const presets = {
      tri: [-20, 20, -20, 20, -20, 20, -20],              // the exam classic: triangular current
      ramp: [0, 10, 20, 30, 30, 30, 30],
      plateau: [0, 30, 30, 30, 0, 0, 0],
      saw: [-20, 20, -20, -20, 20, -20, -20]
    };
    let P = presets.tri.slice(), tc = 0, lastT = 0, running = false;
    const Lh = L.bindRange(root, "L", () => draw()), rr = L.bindRange(root, "r", () => draw());
    root.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { P = presets[b.dataset.preset].slice(); tc = 0; draw(); }));
    function tick(ts) { if (!visible(cv)) { running = false; lastT = 0; return; } const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0; lastT = ts; tc = (tc + dt * 6) % 30; draw(); requestAnimationFrame(tick); }
    const kick = () => { if (!running) { running = true; lastT = 0; requestAnimationFrame(tick); } };
    cv.addEventListener("pointerdown", (e) => { if (!map) return; const [x, y] = pos(cv, e); let best = -1, bd = 26; T.forEach((t, i) => { const d = Math.hypot(map.X(t) - x, map.Y(P[i]) - y); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { drag = best; cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
    cv.addEventListener("pointermove", (e) => { if (drag < 0) return; const [, y] = pos(cv, e); P[drag] = clamp(Math.round(map.inv(y) / 5) * 5, -40, 40); draw(); });
    cv.addEventListener("pointerup", () => (drag = -1));
    cv.style.touchAction = "none";
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const Lv = Lh(), rv = rr();
      const l = 52, r = w - 16, top = { l, r, t: 18, b: h * 0.45 }, bot = { l, r, t: h * 0.58, b: h - 24 };
      const A = frame(ctx, c, top, [0, 30], [-40, 40], { xt: T, xl: (v) => v + " ms", yt: [-40, -20, 0, 20, 40], yl: (v) => v, xn: "t", yn: "i (mA) — drag the dots" });
      map = { X: A.X, Y: A.Y, inv: (y) => -40 + (top.b - y) / (top.b - top.t) * 80 };
      line(ctx, T.map((t, i) => [A.X(t), A.Y(P[i])]), c.chap, 3);
      T.forEach((t, i) => { ctx.fillStyle = c.chap; ctx.beginPath(); ctx.arc(A.X(t), A.Y(P[i]), 7, 0, 2 * PI); ctx.fill(); });
      const S = []; for (let i = 0; i < 6; i++) S.push((P[i + 1] - P[i]) / (T[i + 1] - T[i]));   // mA/ms = A/s
      const uL = S.map((s) => Lv * s);                                                          // V
      const um = Math.max(2, ...uL.map((u, i) => Math.abs(u) + rv * Math.max(Math.abs(P[i]), Math.abs(P[i + 1])) / 1000)) * 1.15;
      const yt = niceTicks(um, 2); const yticks = yt.concat(yt.slice(1).map((v) => -v));
      const B = frame(ctx, c, bot, [0, 30], [-um, um], { xt: T, xl: (v) => v + " ms", yt: yticks, yl: (v) => F(v, 1), xn: "t", yn: rv > 0 ? "u = r i + L di/dt (V)" : "u = L di/dt (V)" });
      uL.forEach((u, i) => {
        const a = [B.X(T[i]), B.Y(u + rv * P[i] / 1000)], b = [B.X(T[i + 1]), B.Y(u + rv * P[i + 1] / 1000)];
        line(ctx, [a, b], u > 0 ? c.ok : u < 0 ? c.bad : c.muted, 3.2);
        if (i < 5) line(ctx, [b, [B.X(T[i + 1]), B.Y(uL[i + 1] + rv * P[i + 1] / 1000)]], c.muted, 1, [3, 3]);
      });
      const k = Math.min(5, Math.floor(tc / 5)), u = (tc - T[k]) / 5, iT = P[k] + (P[k + 1] - P[k]) * u, sT = S[k], uT = Lv * sT + rv * iT / 1000;
      ctx.strokeStyle = RED; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(A.X(tc), top.t); ctx.lineTo(A.X(tc), bot.b); ctx.stroke(); ctx.setLineDash([]);
      line(ctx, [[A.X(tc - 2.5), A.Y(iT - sT * 2.5)], [A.X(tc + 2.5), A.Y(iT + sT * 2.5)]], RED, 2.4);
      ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(A.X(tc), A.Y(iT), 5, 0, 2 * PI); ctx.fill(); ctx.beginPath(); ctx.arc(B.X(tc), B.Y(uT), 5, 0, 2 * PI); ctx.fill();
      const e = -Lv * sT;
      chips(out, [[`t = ${tc.toFixed(1)} ms: di/dt =`, F(sT, 2) + " A/s"], ["L di/dt =", F(Lv * sT, 2) + " V"], ["e = −L di/dt =", F(e, 2) + " V", e > 0 ? "good" : e < 0 ? "bad" : ""],
        ["u =", F(uT, 2) + " V"], [Math.abs(sT) < 1e-9 ? "i constant ⇒" : (sT > 0 ? "i increases ⇒" : "i decreases ⇒"), Math.abs(sT) < 1e-9 ? "no self-induction" : (sT > 0 ? "the coil opposes the rise" : "the coil opposes the fall")]]);
      kick();
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 2. find τ (game): growth or decay */
  sims["sim-tau"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout"), fb = root.querySelector(".taufb");
    let g, map = null, guess = null, shown = false, mode = "grow", score = 0, rounds = 0, drag = false;
    let R = 100, Lh = 0.5, E = 6;                    // Ω, H, V
    const tau = () => Lh / R * 1000, I0 = () => E / R * 1000;   // ms, mA
    const newRound = () => {
      R = [20, 40, 50, 80, 100, 150, 200][Math.floor(Math.random() * 7)];
      Lh = [0.1, 0.2, 0.3, 0.4, 0.5, 0.8, 1][Math.floor(Math.random() * 7)];
      E = [4, 5, 6, 8, 10, 12][Math.floor(Math.random() * 6)];
      guess = null; shown = false; fb.textContent = "Drag the red line to where you think t = τ, then press Check."; fb.className = "taufb muted"; draw();
    };
    root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.mode; root.querySelectorAll("[data-mode]").forEach((x) => x.classList.toggle("on", x === b)); newRound(); }));
    root.querySelector('[data-act="new"]').addEventListener("click", newRound);
    root.querySelector('[data-act="check"]').addEventListener("click", () => {
      if (guess === null) { fb.textContent = "First drag the red line onto the curve."; return; }
      const err = Math.abs(guess - tau()) / tau(); shown = true; rounds++;
      if (err <= 0.1) { score++; fb.textContent = `✔ Well read: τ = L/R = ${F(Lh, 2)} / ${R} = ${F(tau(), 2)} ms (you said ${F(guess, 2)} ms).`; fb.className = "taufb ok"; }
      else fb.textContent = `✘ τ = ${F(tau(), 2)} ms (you said ${F(guess, 2)} ms). Look where the tangent at t = 0 meets the asymptote, or where i = ${mode === "grow" ? "63 %" : "37 %"} of I₀.`, fb.className = "taufb no";
      draw();
    });
    const xmax = () => 5 * tau();
    cv.addEventListener("pointerdown", (e) => { if (!map) return; drag = true; cv.setPointerCapture(e.pointerId); const [x] = pos(cv, e); guess = clamp(map.invX(x), 0, xmax()); if (!shown) draw(); e.preventDefault(); });
    cv.addEventListener("pointermove", (e) => { if (!drag || shown) return; const [x] = pos(cv, e); guess = clamp(map.invX(x), 0, xmax()); draw(); });
    cv.addEventListener("pointerup", () => (drag = false));
    cv.style.touchAction = "none";
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const l = 56, r = w - 16, box = { l, r, t: 24, b: h - 30 }, ta = tau(), I = I0(), xm = xmax();
      const xt = niceTicks(xm, w < 560 ? 4 : 8), yt = niceTicks(I * 1.15, 4);
      const A = frame(ctx, c, box, [0, xm], [0, I * 1.2], { xt, xl: (v) => F(v, 2), yt, yl: (v) => F(v, 1), xn: "t (ms)", yn: "i (mA)" });
      map = { invX: (x) => (x - l) / (r - l) * xm };
      line(ctx, [[A.X(0), A.Y(I)], [A.X(xm), A.Y(I)]], c.muted, 1.2, [6, 5]); text(ctx, mode === "grow" ? "I₀ = E/R" : "I₀", A.X(xm) - 4, A.Y(I) - 10, c.muted, 11, "right");
      const pts = []; for (let k = 0; k <= 160; k++) { const t = xm * k / 160, v = mode === "grow" ? I * (1 - Math.exp(-t / ta)) : I * Math.exp(-t / ta); pts.push([A.X(t), A.Y(v)]); }
      line(ctx, pts, c.chap, 3.2);
      if (shown) {
        if (mode === "grow") line(ctx, [[A.X(0), A.Y(0)], [A.X(Math.min(xm, ta * 1.2)), A.Y(I * Math.min(xm, ta * 1.2) / ta)]], c.acc, 2, [6, 4]);
        else line(ctx, [[A.X(0), A.Y(I)], [A.X(ta), A.Y(0)]], c.acc, 2, [6, 4]);
        const lv = mode === "grow" ? 0.63 * I : 0.37 * I;
        line(ctx, [[A.X(0), A.Y(lv)], [A.X(ta), A.Y(lv)], [A.X(ta), A.Y(0)]], c.ok, 1.6, [3, 3]);
        text(ctx, (mode === "grow" ? "0.63 I₀" : "0.37 I₀"), A.X(0) + 6, A.Y(lv) - 9, c.ok, 11, "left", true);
        text(ctx, "τ", A.X(ta), box.b - 8, c.ok, 14, "center", true);
      }
      if (guess !== null) { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(A.X(guess), box.t); ctx.lineTo(A.X(guess), box.b); ctx.stroke(); text(ctx, "your τ", A.X(guess) + 4, box.t + 6, RED, 11, "left", true); }
      chips(out, [["circuit:", `E = ${E} V · R(total) = ${R} Ω · L = ${shown ? F(Lh, 2) + " H" : "?"}`], ["I₀ =", F(I, 1) + " mA"], ["score", score + " / " + rounds, score && score === rounds ? "good" : ""]]);
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); newRound(); return { resize: size, draw };
  };

  /* ------------------------------------------------ 3. match the curve (game) */
  sims["sim-match"] = function (root) {
    const cv = root.querySelector("canvas"), out = root.querySelector(".readout"), fb = root.querySelector(".matchfb");
    let g, tgt = { L: 0.4, R: 80 }, won = 0, done = false;
    const E = 6;
    const Lg = L.bindRange(root, "L", () => { draw(); }), Rg = L.bindRange(root, "R", () => { draw(); });
    const newTarget = () => {
      tgt = { L: [0.1, 0.2, 0.3, 0.5, 0.6, 0.8, 1][Math.floor(Math.random() * 7)], R: [20, 30, 40, 60, 80, 100, 120][Math.floor(Math.random() * 7)] };
      done = false; fb.textContent = "Move L and R until your curve sits on the dashed target."; fb.className = "matchfb muted"; draw();
    };
    root.querySelector('[data-act="new"]').addEventListener("click", newTarget);
    function draw() {
      if (!g) return; const { ctx, w, h } = g, c = C(); ctx.clearRect(0, 0, w, h);
      const Lv = Lg(), Rv = Rg(), tT = tgt.L / tgt.R * 1000, IT = E / tgt.R * 1000, tY = Lv / Rv * 1000, IY = E / Rv * 1000;
      const xm = 60, ym = 320;
      const l = 56, r = w - 16, box = { l, r, t: 22, b: h - 30 };
      const A = frame(ctx, c, box, [0, xm], [0, ym], { xt: [0, 10, 20, 30, 40, 50, 60], xl: (v) => v, yt: [0, 100, 200, 300], yl: (v) => v, xn: "t (ms)", yn: "i (mA)" });
      const curve = (ta, I) => { const p = []; for (let k = 0; k <= 160; k++) { const t = xm * k / 160; p.push([A.X(t), A.Y(Math.min(ym, I * (1 - Math.exp(-t / ta))))]); } return p; };
      line(ctx, curve(tT, IT), c.muted, 3, [8, 6]);
      line(ctx, curve(tY, IY), c.chap, 3);
      const ok = Math.abs(tY - tT) / tT < 0.06 && Math.abs(IY - IT) / IT < 0.06;
      if (ok && !done) { done = true; won++; fb.textContent = `✔ Matched! Same I₀ = E/R = ${F(IT, 0)} mA and same τ = L/R = ${F(tT, 1)} ms.`; fb.className = "matchfb ok"; }
      if (!ok && !done) { const hints = []; if (Math.abs(IY - IT) / IT >= 0.06) hints.push(IY > IT ? "your plateau is too high → increase R" : "your plateau is too low → decrease R"); else if (Math.abs(tY - tT) / tT >= 0.06) hints.push(tY > tT ? "you rise too slowly → decrease L" : "you rise too fast → increase L"); fb.textContent = hints.join(" · "); fb.className = "matchfb muted"; }
      chips(out, [["yours: I₀ = E/R =", F(IY, 0) + " mA"], ["τ = L/R =", F(tY, 1) + " ms"], ["matched", String(won), won ? "good" : ""]]);
    }
    function size() { g = L.canvas(cv, +cv.dataset.aspect); draw(); }
    size(); newTarget(); return { resize: size, draw };
  };

  /* ------------------------------------------------ derivation stepper */
  function initSteppers() {
    document.querySelectorAll(".stepper").forEach((st) => {
      const lines = [...st.querySelectorAll(".sl")], b = st.querySelector("[data-next]");
      if (!b) return;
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
  document.addEventListener("DOMContentLoaded", () => { initSteppers(); setTimeout(initVisible, 30); });
  window.addEventListener("lsp-open", () => setTimeout(initVisible, 30));
  window.addEventListener("lsp-panel", () => setTimeout(initVisible, 30));
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { Object.keys(live).forEach((id) => { const cv = document.getElementById(id).querySelector("canvas"); if (visible(cv)) live[id].resize(); }); }, 150); });
  window.addEventListener("lsp-theme", () => Object.values(live).forEach((s) => s.draw && s.draw()));
})();
