/* =========================================================
   LS Physics Platform — shared behaviour
   ========================================================= */
(function () {
  "use strict";
  const LSP = (window.LSP = window.LSP || {});

  /* ---------- safe storage (per-viewer conveniences only) ---------- */
  LSP.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  /* ---------- theme toggle ---------- */
  function applyTheme(t) { if (t) document.documentElement.setAttribute("data-theme", t); else document.documentElement.removeAttribute("data-theme"); }
  applyTheme(LSP.store.get("lsp-theme", null));
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme-toggle]");
    if (!b) return;
    const dark = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() === "#111418";
    const next = dark ? "light" : "dark";
    applyTheme(next); LSP.store.set("lsp-theme", next);
    window.dispatchEvent(new Event("lsp-theme"));
  });

  /* ---------- colours from CSS (for canvas) ---------- */
  LSP.css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();


  /* ---------- lab view: chapter page opened with ?lab=<sim id> shows that lab alone ---------- */
  function initLab() {
    let id = null; try { id = new URLSearchParams(location.search).get("lab"); } catch (e) {}
    const sim = id && document.getElementById(id);
    if (!sim || !sim.classList.contains("sim")) return;
    const chap = document.body.dataset.chapter, panel = sim.closest(".panel"), step = sim.closest("details.step");
    const book = (window.LSP_LABS || []).find((c) => c.chapter === chap);
    const flat = book ? book.sessions.flatMap((s) => s.labs.map((l) => Object.assign({ session: s.name }, l))) : [];
    const k = flat.findIndex((l) => l.id === id), info = flat[k] || {};
    const sumH = step && (step.querySelector("summary h2") || step.querySelector("summary")), sumTxt = sumH ? sumH.textContent.replace(/▶/g, "").replace(/^\s*\d+/, "").trim() : "";
    const tab = panel && document.querySelector(`.subtab[data-panel="${panel.id}"]`);
    const esc = (t) => String(t || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const link = (l, txt, cls) => l ? `<a class="btn ghost ${cls}" href="?lab=${l.id}">${txt}</a>` : "";
    const kinds = { "3D": "3D lab", Live: "Live model", Game: "Challenge", Lab: "Measurement lab" };
    document.body.classList.add("labmode");
    const v = document.createElement("section"); v.className = "labview";
    v.innerHTML = `
      <div class="labbar">
        <a class="btn ghost" href="../../index.html#labs">← All labs</a>
        <span class="grow"></span>${link(flat[k - 1], "‹ Previous", "")}${link(flat[k + 1], "Next ›", "")}
      </div>
      <div class="labhead">
        <div class="kicker">${esc(info.session || (tab ? tab.textContent : ""))}${info.kind ? ` · <span class="labkind k-${info.kind}">${kinds[info.kind]}</span>` : ""}</div>
        <h1>${esc(info.title || sumTxt)}</h1>
        ${info.goal ? `<p class="labgoal">${esc(info.goal)}</p>` : ""}
      </div>
      <div class="labslot"></div>
      <div class="labfoot">
        ${info.tries ? `<div class="labtries"><h3>Try this</h3><ol>${info.tries.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` : ""}
        <div class="lablesson"><h3>The lesson behind it</h3><p>${esc(sumTxt)}</p>
          ${step && panel ? `<a class="btn" href="${location.pathname}#${panel.id}:${step.id}">Open this lesson step →</a>` : ""}</div>
      </div>`;
    const main = document.querySelector("main") || document.body;
    main.prepend(v); v.querySelector(".labslot").appendChild(sim);
    document.title = (info.title || sumTxt) + " · Lab · LS Physics";
    setTimeout(() => { window.dispatchEvent(new CustomEvent("lsp-open", { detail: id })); }, 80);
  }


  /* ---------- simulations: the picture stays in view while the controls change it ----------
     Each .sim is split into .sim-vis (stage, canvases, live values) and .sim-panel (buttons, sliders, notes).
     Wide screens: side by side, the picture sticky. Portrait phones and tablets: the picture sticks under the top bar
     and the controls scroll beneath it (unless the picture is too tall for the screen). */
  function initSimLayout() {
    document.querySelectorAll(".sim").forEach((sim) => {
      if (sim.classList.contains("split")) return;
      const kids = [...sim.children].filter((c) => !c.classList.contains("sim-h"));
      const visK = kids.filter((c) => c.matches(".stage, canvas, svg.live, .readout"));
      const panK = kids.filter((c) => !visK.includes(c));
      if (!visK.length || !panK.length) return;
      const vis = document.createElement("div"); vis.className = "sim-vis";
      const pan = document.createElement("div"); pan.className = "sim-panel";
      visK.forEach((c) => vis.appendChild(c)); panK.forEach((c) => pan.appendChild(c));
      sim.appendChild(vis); sim.appendChild(pan); sim.classList.add("split");
    });
    const side = window.matchMedia("(min-width: 900px), (min-width: 640px) and (orientation: landscape)");
    let top = 64;
    const fit = (sim) => { const v = sim.querySelector(".sim-vis"); if (!v) return; sim.classList.toggle("nostick", !side.matches && v.offsetHeight > (window.innerHeight - top) * 0.74); };
    const measure = () => {
      top = 0; [".topbar", ".subnav"].forEach((q) => { const e = document.querySelector(q); if (e && e.offsetParent !== null && getComputedStyle(e).position === "sticky") top += e.offsetHeight; });
      document.documentElement.style.setProperty("--simtop", top + 6 + "px");
      document.querySelectorAll(".sim.split").forEach(fit);
    };
    if ("ResizeObserver" in window) { const ro = new ResizeObserver((es) => es.forEach((e) => fit(e.target.closest(".sim")))); document.querySelectorAll(".sim.split > .sim-vis").forEach((v) => ro.observe(v)); }
    window.addEventListener("resize", measure); window.addEventListener("lsp-panel", () => setTimeout(measure, 60)); window.addEventListener("lsp-open", () => setTimeout(measure, 60));
    if (side.addEventListener) side.addEventListener("change", measure);
    measure(); setTimeout(measure, 400);
  }

  /* ---------- sub-tabs (panels) with URL hash ---------- */
  function initSubtabs() {
    const tabs = [...document.querySelectorAll(".subtab")];
    if (!tabs.length) return;
    const show = (id, push) => {
      tabs.forEach((t) => t.setAttribute("aria-selected", t.dataset.panel === id ? "true" : "false"));
      document.querySelectorAll(".panel").forEach((p) => (p.hidden = p.id !== id));
      if (push) history.replaceState(null, "", "#" + id);
      window.dispatchEvent(new CustomEvent("lsp-panel", { detail: id }));
      window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    };
    tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.panel, true)));
    const [h, st] = location.hash.slice(1).split(":");
    show(tabs.some((t) => t.dataset.panel === h) ? h : tabs[0].dataset.panel, false);
    const d = st && document.getElementById(st);
    if (d && d.tagName === "DETAILS") {
      d.open = true;
      const go = () => window.scrollTo({ top: d.getBoundingClientRect().top + window.scrollY - 120, behavior: "instant" });
      [150, 600, 1200].forEach((ms) => setTimeout(go, ms));   // again after the page is revealed and the figures have their size
    }
    document.querySelectorAll("[data-goto]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); show(a.dataset.goto, true); }));
  }

  /* ---------- accordions: remember progress ---------- */
  function initSteps() {
    const key = "lsp-steps-" + (document.body.dataset.chapter || "x");
    const done = LSP.store.get(key, {});
    document.querySelectorAll("details.step").forEach((d) => {
      const id = d.id;
      if (done[id]) d.dataset.done = "1";
      d.addEventListener("toggle", () => {
        if (d.open) {
          done[id] = 1; d.dataset.done = "1"; LSP.store.set(key, done);
          window.dispatchEvent(new CustomEvent("lsp-open", { detail: id }));
        }
      });
    });
    const exp = document.querySelector("[data-expand-all]");
    if (exp) exp.addEventListener("click", () => {
      const all = [...document.querySelectorAll("details.step")];
      const open = all.some((d) => !d.open);
      all.forEach((d) => (d.open = open));
      exp.textContent = open ? "Collapse all" : "Expand all";
    });
  }

  /* ---------- glossary modal ---------- */
  function initModal() {
    const back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><button class="x" aria-label="Close">×</button><h3></h3><div class="mbody"></div></div>';
    document.body.appendChild(back);
    const close = () => back.classList.remove("show");
    back.addEventListener("click", (e) => { if (e.target === back || e.target.classList.contains("x")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    LSP.popup = (title, html) => {
      back.querySelector("h3").textContent = title;
      back.querySelector(".mbody").innerHTML = html;
      back.classList.add("show");
      back.querySelector(".x").focus();
    };
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-pop]");
      if (!t) return;
      const tpl = document.getElementById("pop-" + t.dataset.pop);
      if (tpl) LSP.popup(tpl.dataset.title || t.textContent, tpl.innerHTML);
    });
  }

  /* ---------- answers / hints ---------- */
  function initReveal() {
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-show]");
      if (!b) return;
      const box = b.closest("li,.sit,.exercise").querySelector("." + b.dataset.show);
      if (!box) return;
      const open = box.hidden;
      box.hidden = !open;
      b.setAttribute("aria-expanded", open ? "true" : "false");
      b.textContent = (open ? "Hide " : "Show ") + (b.dataset.show === "ans" ? "answer" : "hint");
    });
    document.querySelectorAll("[data-reveal-all]").forEach((b) => b.addEventListener("click", () => {
      const ex = b.closest(".exercise");
      const boxes = [...ex.querySelectorAll(".ans")];
      const open = boxes.some((x) => x.hidden);
      boxes.forEach((x) => (x.hidden = !open));
      ex.querySelectorAll('[data-show="ans"]').forEach((q) => { q.setAttribute("aria-expanded", open); q.textContent = (open ? "Hide" : "Show") + " answer"; });
      b.textContent = open ? "Hide all answers" : "Show all answers";
    }));
  }

  /* ---------- part solutions (library tests) ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-toggle-sol]");
    if (!b) return;
    const box = b.parentElement.nextElementSibling;
    if (!box) return;
    const open = box.hidden;
    box.hidden = !open;
    b.setAttribute("aria-expanded", open ? "true" : "false");
    b.textContent = open ? "Hide solution" : "Show solution";
  });

  /* ---------- numeric self-check ---------- */
  function initChecks() {
    document.querySelectorAll(".check[data-ans]").forEach((c) => {
      const ans = parseFloat(c.dataset.ans), tol = parseFloat(c.dataset.tol || "0.03");
      c.insertAdjacentHTML("afterbegin", `<span>${c.dataset.label || "Your answer:"}</span><input inputmode="decimal" aria-label="answer"><span>${c.dataset.unit || ""}</span><button class="btn ghost" type="button">Check</button><span class="res" aria-live="polite"></span>`);
      const inp = c.querySelector("input"), res = c.querySelector(".res");
      const go = () => {
        const v = parseFloat(inp.value.replace(",", ".").replace("−", "-"));
        if (isNaN(v)) { res.textContent = ""; return; }
        const ok = Math.abs(v - ans) <= Math.abs(ans) * tol + 1e-9;
        res.textContent = ok ? "✔ correct" : "✘ try again";
        res.className = "res " + (ok ? "ok" : "no");
      };
      c.querySelector("button").addEventListener("click", go);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    });
  }

  /* ---------- flashcards ---------- */
  function initFlash() {
    document.addEventListener("click", (e) => { const f = e.target.closest(".flash"); if (f) f.classList.toggle("on"); });
    const all = document.querySelector("[data-flip-all]");
    if (all) all.addEventListener("click", () => {
      const cards = [...document.querySelectorAll(".flash")];
      const on = cards.some((c) => !c.classList.contains("on"));
      cards.forEach((c) => c.classList.toggle("on", on));
    });
  }

  /* ---------- quick quizzes ---------- */
  function initQuiz() {
    document.querySelectorAll(".qq .item").forEach((it) => {
      it.querySelectorAll("button[data-a]").forEach((b) => b.addEventListener("click", () => {
        const right = b.dataset.a === it.dataset.correct;
        it.classList.remove("right", "wrong"); it.classList.add(right ? "right" : "wrong");
        let fb = it.querySelector(".fb");
        if (!fb) { fb = document.createElement("div"); fb.className = "fb"; it.appendChild(fb); }
        fb.textContent = (right ? "✔ " : "✘ ") + it.dataset.why;
      }));
    });
  }

  /* ---------- canvas helper ---------- */
  LSP.canvas = function (cv, aspect) {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const w = cv.clientWidth || cv.parentElement.clientWidth || 600;
    if (w < 560 && cv.dataset.aspectSm) aspect = +cv.dataset.aspectSm;
    else if (w < 560) aspect = Math.min(0.9, aspect * 1.45);
    const h = Math.round(w * aspect);
    cv.style.height = h + "px";
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  };
  LSP.arrow = function (ctx, x1, y1, x2, y2, color, width) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) return;
    const a = Math.atan2(y2 - y1, x2 - x1), hd = Math.min(12, 4 + width * 2.6);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * hd * 0.8, y2 - Math.sin(a) * hd * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hd * Math.cos(a - 0.42), y2 - hd * Math.sin(a - 0.42));
    ctx.lineTo(x2 - hd * Math.cos(a + 0.42), y2 - hd * Math.sin(a + 0.42));
    ctx.closePath(); ctx.fill();
  };
  LSP.fmt = (v, d = 2) => {
    if (!isFinite(v)) return "—";
    const a = Math.abs(v);
    if (a !== 0 && (a >= 1e5 || a < 1e-2)) {
      const e = Math.floor(Math.log10(a)), m = v / Math.pow(10, e);
      return m.toFixed(1) + "×10" + String(e).replace(/-/g, "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]);
    }
    return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toString().replace("-", "−");
  };
  LSP.bindRange = function (root, name, cb) {
    const r = root.querySelector(`input[name="${name}"]`), o = root.querySelector(`output[for="${name}"]`);
    const upd = () => { if (o) o.textContent = (r.dataset.fmt ? LSP.fmt(+r.value, +r.dataset.fmt) : r.value) + (r.dataset.unit ? " " + r.dataset.unit : ""); cb && cb(+r.value); };
    r.addEventListener("input", upd); upd();
    return () => +r.value;
  };

  document.addEventListener("DOMContentLoaded", () => {
    initSimLayout(); initLab(); initSubtabs(); initSteps(); initModal(); initReveal(); initChecks(); initFlash(); initQuiz();
  });
})();
