/* =====================================================================
   APP — estructura común de todas las páginas.
   Construye cabecera, barra lateral, pie, azulejos, progreso,
   bloques de código (resaltado + «línea por línea»), cuestionarios,
   fórmulas (KaTeX bajo demanda) y monta las demos del laboratorio.

   Las páginas solo necesitan:
     <body data-root="../" data-course="1" data-module="3">
       <main id="contenido"><div class="page"> ... </div></main>
   ===================================================================== */
(function () {
  "use strict";

  var CUR = window.CURRICULUM;
  var body = document.body;
  var ROOT = body.getAttribute("data-root") || "./";
  var curCourse = parseInt(body.getAttribute("data-course") || "0", 10);
  var curModule = parseInt(body.getAttribute("data-module") || "0", 10);
  var curLesson = parseInt(body.getAttribute("data-lesson") || "0", 10);

  /* ---------- utilidades ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, props) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else n.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i]; if (c == null || c === false) continue;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return n;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function slugify(s) {
    return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  function courseById(id) { return CUR.courses.filter(function (c) { return c.id === id; })[0]; }
  function href(course, mod, lesson) {
    if (lesson) return ROOT + course.slug + "/" + mod.slug + "/" + lesson.slug + ".html";
    return ROOT + course.slug + "/" + (mod ? mod.slug + ".html" : "");
  }
  function moduleOf(c, m) { var co = courseById(c); return co && co.modules.filter(function (x) { return x.n === m; })[0]; }
  function lessonsOf(c, m) { var mo = moduleOf(c, m); return (mo && mo.lessons) || []; }
  var allModules = [];
  CUR.courses.forEach(function (c) { c.modules.forEach(function (m) { allModules.push({ c: c, m: m }); }); });

  /* ---------- almacenamiento seguro ---------- */
  var mem = {};
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } }
  };
  var DONE_KEY = "cuaderno-ia:hecho:v1";
  /* Registro de cambios con fecha (clave → [valor, ms]) para poder sincronizar entre dispositivos */
  var CHANGES_KEY = "cuaderno-ia:cambios:v1";
  function markChange(key, v) {
    var ch; try { ch = JSON.parse(store.get(CHANGES_KEY) || "{}") || {}; } catch (e) { ch = {}; }
    ch[key] = [v ? 1 : 0, Date.now()];
    store.set(CHANGES_KEY, JSON.stringify(ch));
    try { window.dispatchEvent(new CustomEvent("cuaderno:progreso", { detail: { key: key, value: v ? 1 : 0 } })); } catch (e) {}
  }
  function doneMap() { try { return JSON.parse(store.get(DONE_KEY) || "{}") || {}; } catch (e) { return {}; } }
  /* Un módulo con lecciones está «estudiado» cuando lo están todas sus lecciones. */
  function isLessonDone(c, m, l) { return !!doneMap()[c + "." + m + "." + l]; }
  function setLessonDone(c, m, l, v) { var k = c + "." + m + "." + l, d = doneMap(); if (v) d[k] = 1; else delete d[k]; store.set(DONE_KEY, JSON.stringify(d)); markChange(k, v); }
  function isDone(c, m) {
    var ls = lessonsOf(c, m);
    if (ls.length) return ls.every(function (l) { return isLessonDone(c, m, l.n); });
    return !!doneMap()[c + "." + m];
  }
  function setDone(c, m, v) { var k = c + "." + m, d = doneMap(); if (v) d[k] = 1; else delete d[k]; store.set(DONE_KEY, JSON.stringify(d)); markChange(k, v); }
  function lessonProgress(c, m) {
    var ls = lessonsOf(c, m), done = ls.filter(function (l) { return isLessonDone(c, m, l.n); }).length;
    return { done: done, total: ls.length };
  }
  function courseProgress(c) {
    var done = c.modules.filter(function (m) { return isDone(c.id, m.n); }).length;
    return { done: done, total: c.modules.length };
  }

  /* ---------- tema claro / oscuro ---------- */
  function effectiveTheme() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    store.set("cuaderno-ia:tema:v2", t);
    window.dispatchEvent(new Event("lab:theme"));
  }
  if (window.matchMedia) {
    var mq = matchMedia("(prefers-color-scheme: dark)");
    var onChange = function () { window.dispatchEvent(new Event("lab:theme")); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
  }

  /* ---------- azulejos (generados con semilla) ---------- */
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function prng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* Un cuarto de azulejo 5x5 que se refleja en los otros tres cuadrantes. */
  function tileSVG(seed, done) {
    var rnd = prng(hashStr(seed)), S = 8, N = 5, off = 10, shapes = "";
    var motifs = ["", "", "sq", "sq", "ci", "ci", "di", "ri", "qu"];
    var colors = ["t-a", "t-a", "t-a", "t-b", "t-b", "t-c", "t-d"];
    for (var i = 0; i < N; i++) {
      for (var j = 0; j < N; j++) {
        var m = motifs[Math.floor(rnd() * motifs.length)], cl = colors[Math.floor(rnd() * colors.length)];
        var cx = off + i * S + S / 2, cy = off + j * S + S / 2;
        if (!m) continue;
        if (m === "sq") shapes += '<rect class="' + cl + '" x="' + (cx - 2.8) + '" y="' + (cy - 2.8) + '" width="5.6" height="5.6"/>';
        else if (m === "ci") shapes += '<circle class="' + cl + '" cx="' + cx + '" cy="' + cy + '" r="3.2"/>';
        else if (m === "di") shapes += '<polygon class="' + cl + '" points="' + cx + "," + (cy - 3.8) + " " + (cx + 3.8) + "," + cy + " " + cx + "," + (cy + 3.8) + " " + (cx - 3.8) + "," + cy + '"/>';
        else if (m === "ri") shapes += '<circle class="' + cl + '" cx="' + cx + '" cy="' + cy + '" r="3.4"/><circle class="t-bg" cx="' + cx + '" cy="' + cy + '" r="1.5"/>';
        else shapes += '<path class="' + cl + '" d="M' + (cx - 3.6) + "," + (cy + 3.6) + " L" + (cx - 3.6) + "," + (cy - 3.6) + " A7.2,7.2 0 0 1 " + (cx + 3.6) + "," + (cy + 3.6) + ' Z"/>';
      }
    }
    var q = "<g>" + shapes + "</g>";
    var mirror = q +
      '<g transform="translate(100,0) scale(-1,1)">' + shapes + "</g>" +
      '<g transform="translate(0,100) scale(1,-1)">' + shapes + "</g>" +
      '<g transform="translate(100,100) scale(-1,-1)">' + shapes + "</g>";
    var rosette = '<circle class="t-b" cx="50" cy="50" r="6.5"/><circle class="t-bg" cx="50" cy="50" r="3.6"/><circle class="t-a" cx="50" cy="50" r="1.8"/>';
    return '<svg class="tile ' + (done ? "is-done" : "is-todo") + '" viewBox="0 0 100 100" role="img" aria-label="Azulejo del módulo" xmlns="http://www.w3.org/2000/svg">' +
      '<rect class="t-bg" x="0" y="0" width="100" height="100"/>' + mirror + rosette +
      '<rect class="t-frame" x="3" y="3" width="94" height="94"/></svg>';
  }
  function brandMark() {
    return '<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="1" y="1" width="26" height="26" fill="var(--surface)" stroke="var(--ink)" stroke-width="2"/>' +
      '<path d="M14 3 L25 14 L14 25 L3 14 Z" fill="var(--cobalto)"/><circle cx="14" cy="14" r="5" fill="var(--terracota)"/><circle cx="14" cy="14" r="2" fill="var(--surface)"/></svg>';
  }

  /* ---------- estructura de página ---------- */
  function buildChrome() {
    var main = $("main");
    if (!main) return;
    main.id = main.id || "contenido";
    var skip = el("a", { class: "skip", href: "#" + main.id, text: "Saltar al contenido" });

    var nav = el("nav", { "aria-label": "Cursos" });
    CUR.courses.forEach(function (c) {
      var a = el("a", { href: href(c), text: "Curso " + c.id, title: "Curso " + c.id + ": " + c.title, "aria-label": "Curso " + c.id + ": " + c.title });
      if (c.id === curCourse) a.setAttribute("aria-current", "true");
      nav.appendChild(a);
    });
    var menuBtn = el("button", { class: "icon-btn menu-btn", type: "button", "aria-expanded": "false", "aria-controls": "sidebar",
      html: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.6" fill="none"/></svg> Índice' });
    var themeBtn = el("button", { class: "icon-btn theme-btn", type: "button", "aria-label": "Cambiar entre tema claro y oscuro",
      html: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 2.5a5.5 5.5 0 0 0 0 11z" fill="currentColor"/></svg><span>Tema</span>' });
    var brand = el("a", { class: "brand", href: ROOT + "index.html", "aria-label": CUR.site.name + ", inicio", html: '<span class="brand-cine">CUADERNO <b>IA</b></span><small>IBM AI Engineering</small>' });
    var accountBtn = el("button", { class: "icon-btn cuenta-btn", type: "button", id: "cuenta-btn", "aria-haspopup": "dialog",
      html: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.5" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2.5 14c.8-2.8 3-4.2 5.5-4.2s4.7 1.4 5.5 4.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span class="cuenta-label">Entrar</span>' });
    var topbar = el("header", { class: "topbar" }, menuBtn, brand, nav, el("span", { class: "spacer" }), accountBtn, themeBtn);

    var side = buildSidebar();
    var shell = el("div", { class: "shell" });
    main.parentNode.insertBefore(shell, main);
    shell.appendChild(side);
    shell.appendChild(main);

    body.insertBefore(topbar, body.firstChild);
    /* Cuenta y sincronización: se carga aparte para no frenar la página */
    ["assets/js/cuenta-config.js", "assets/js/cuenta.js"].forEach(function (src) {
      var sc = document.createElement("script"); sc.src = ROOT + src; sc.async = false; document.head.appendChild(sc);
    });
    body.insertBefore(skip, body.firstChild);

    var foot = el("footer", { class: "footer" },
      el("p", { html: "<strong>" + esc(CUR.site.name) + "</strong> · apuntes de estudio del certificado IBM AI Engineering (Coursera)" }),
      el("p", { text: "Proyecto personal de aprendizaje, no afiliado a IBM ni a Coursera. Los ejemplos de código son orientativos: pruébalos y modifícalos." }));
    body.appendChild(foot);

    function closeMenu() { body.classList.remove("menu-open"); menuBtn.setAttribute("aria-expanded", "false"); }
    menuBtn.addEventListener("click", function () {
      var open = body.classList.toggle("menu-open"); menuBtn.setAttribute("aria-expanded", String(open));
    });
    side.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1100) closeMenu(); });
    body.addEventListener("click", function (e) { if (body.classList.contains("menu-open") && !e.target.closest(".sidebar,.menu-btn")) closeMenu(); });
    themeBtn.addEventListener("click", function () { setTheme(effectiveTheme() === "dark" ? "light" : "dark"); });
  }

  function buildSidebar() {
    var side = el("aside", { class: "sidebar", id: "sidebar", "aria-label": "Índice del temario" });
    side.appendChild(el("div", { class: "side-title", text: "Temario" }));
    CUR.courses.forEach(function (c) {
      var det = el("details", { class: "side-course" });
      if (c.id === curCourse) det.open = true;
      det.appendChild(el("summary", {}, el("span", { class: "cn", text: "C" + c.id }), c.title));
      var ul = el("ul", { class: "side-mods" });
      c.modules.forEach(function (m) {
        var a = el("a", { href: href(c, m) }, el("span", { class: "mn", text: String(m.n) }), el("span", { text: m.title }));
        if (isDone(c.id, m.n)) a.appendChild(el("span", { class: "done-dot", title: "Módulo estudiado" }));
        var li = el("li", {}, a);
        if (c.id === curCourse && m.n === curModule) {
          if (!curLesson) a.setAttribute("aria-current", "page");
          if (m.lessons && m.lessons.length) {
            var lul = el("ul", { class: "side-toc side-lessons" });
            m.lessons.forEach(function (l) {
              var lab = l.slug === "laboratorio";
              var la = el("a", { href: href(c, m, l), class: lab ? "is-lab" : "", text: lab ? "🧪 " + l.title : l.n + ". " + l.title });
              if (l.n === curLesson) la.setAttribute("aria-current", "page");
              if (isLessonDone(c.id, m.n, l.n)) la.classList.add("is-done");
              lul.appendChild(el("li", {}, la));
            });
            li.appendChild(lul);
          } else li.appendChild(el("ul", { class: "side-toc", id: "side-toc" }));
        }
        ul.appendChild(li);
      });
      det.appendChild(ul); side.appendChild(det);
    });
    if (CUR.upcoming) side.appendChild(el("p", { class: "side-soon", text: "Cursos " + CUR.upcoming.from + "–" + CUR.upcoming.to + ": " + CUR.upcoming.note }));
    return side;
  }

  /* ---------- numeración + índice de la página ---------- */
  function buildToc() {
    var page = $(".page"); if (!page) return;
    var k = 0, items = [];
    $$("h2", page).forEach(function (h) {
      if (h.closest(".resumen,.quiz,.demo,.callout")) return;
      if (!h.id) h.id = slugify(h.textContent) || "sec-" + (items.length + 1);
      if (!h.classList.contains("sin-num") && curModule && !curLesson) {
        k++; h.insertBefore(el("span", { class: "num", text: curModule + "." + k }), h.firstChild);
      }
      if (!h.classList.contains("sin-toc")) items.push(h);
    });
    var toc = $("#side-toc");
    if (!toc) return;
    items.forEach(function (h) {
      var label = h.cloneNode(true); var n = label.querySelector(".num"); if (n) n.remove();
      toc.appendChild(el("li", {}, el("a", { href: "#" + h.id, text: label.textContent.trim() })));
    });
    if ("IntersectionObserver" in window) {
      var links = $$("a", toc);
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          links.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id); });
        });
      }, { rootMargin: "-70px 0px -72% 0px" });
      items.forEach(function (h) { io.observe(h); });
    }
  }

  /* ---------- cabecera de módulo (azulejo) ---------- */
  function buildHero() {
    $$("[data-tile-seed]").forEach(function (b) {
      b.innerHTML = tileSVG(b.getAttribute("data-tile-seed"), b.getAttribute("data-tile-done") === "1");
    });
    if (curCourse && curModule) {
      var box = $(".hero .hero-tile");
      if (box) {
        if (curLesson) box.innerHTML = tileSVG("c" + curCourse + "m" + curModule + "l" + curLesson, isLessonDone(curCourse, curModule, curLesson));
        else { box.innerHTML = posterSVG("c" + curCourse + "m" + curModule); box.classList.add("hero-poster"); }
      }
    }
    /* tiempo de lectura de la lección: cuenta el texto principal, no «Profundizar» ni el código */
    $$('[data-render="read-time"]').forEach(function (b) {
      var page = $(".page"); if (!page) return;
      var clone = page.cloneNode(true);
      $$(".profundizar,.snippet,pre,.quiz,.demo,.done-bar,.modnav,script,style", clone).forEach(function (n) { n.remove(); });
      var words = clone.textContent.trim().split(/\s+/).length, min = Math.max(1, Math.round(words / 200));
      var lj = lessonsOf(curCourse, curModule).filter(function (l) { return l.n === curLesson; })[0];
      if (lj && lj.min) min = lj.min;
      b.textContent = min + " min de lectura";
    });
  }

  /* ---------- final de módulo: marcar + navegación ---------- */
  /* ---------- Animación «paso a paso» ----------
     <div class="anim-pasos" data-titulo="La cuenta, paso a paso">
       <div class="paso">…contenido del paso 1…</div>
       <div class="paso">…paso 2…</div>
     </div>
     Se convierte en un reproductor: un paso cada vez, con Anterior / Siguiente / Reproducir. */
  function buildPasos() {
    $$(".anim-pasos").forEach(function (box) {
      var pasos = $$(":scope > .paso", box); if (pasos.length < 2 || box.dataset.listo) return;
      box.dataset.listo = "1";
      var i = 0, timer = null;
      var head = el("div", { class: "ap-head" }, el("span", { class: "ap-tag", text: "Paso a paso" }), el("strong", { text: box.getAttribute("data-titulo") || "" }));
      var stage = el("div", { class: "ap-stage" }); pasos.forEach(function (p) { stage.appendChild(p); });
      var dots = el("div", { class: "ap-dots", "aria-hidden": "true" });
      pasos.forEach(function (_, k) { var d = el("button", { type: "button", tabindex: "-1" }); d.addEventListener("click", function () { stop(); go(k); }); dots.appendChild(d); });
      var prev = el("button", { class: "btn", type: "button", text: "← Anterior" });
      var next = el("button", { class: "btn primary", type: "button", text: "Siguiente →" });
      var play = el("button", { class: "btn", type: "button", text: "▶ Reproducir" });
      var count = el("span", { class: "ap-count", role: "status" });
      var bar = el("div", { class: "ap-bar" }, prev, play, next, count);
      box.appendChild(head); box.appendChild(stage); box.appendChild(dots); box.appendChild(bar);
      function go(k) {
        i = Math.max(0, Math.min(pasos.length - 1, k));
        pasos.forEach(function (p, j) { p.classList.toggle("on", j === i); p.classList.toggle("visto", j < i); });
        $$("button", dots).forEach(function (d, j) { d.classList.toggle("on", j === i); d.classList.toggle("visto", j < i); });
        prev.disabled = i === 0;
        next.textContent = i === pasos.length - 1 ? "↺ Repetir" : "Siguiente →";
        count.textContent = (i + 1) + " / " + pasos.length;
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; play.textContent = "▶ Reproducir"; } }
      prev.addEventListener("click", function () { stop(); go(i - 1); });
      next.addEventListener("click", function () { stop(); go(i === pasos.length - 1 ? 0 : i + 1); });
      play.addEventListener("click", function () {
        if (timer) { stop(); return; }
        if (i === pasos.length - 1) go(0);
        play.textContent = "❚❚ Pausa";
        timer = setInterval(function () { if (i === pasos.length - 1) stop(); else go(i + 1); }, parseInt(box.getAttribute("data-ms") || "2600", 10));
      });
      go(0);
    });
  }

  function buildLessonFooter() {
    var page = $(".page"); if (!page || !curLesson) return;
    var c = courseById(curCourse), m = moduleOf(curCourse, curModule), ls = (m && m.lessons) || [];
    var idx = -1; ls.forEach(function (l, i) { if (l.n === curLesson) idx = i; });
    var btn = el("button", { class: "btn primary", type: "button" });
    function paint() { btn.textContent = isLessonDone(curCourse, curModule, curLesson) ? "Desmarcar lección" : "Lección entendida ✓"; }
    paint();
    btn.addEventListener("click", function () {
      setLessonDone(curCourse, curModule, curLesson, !isLessonDone(curCourse, curModule, curLesson)); paint();
      var box = $(".hero-tile"); if (box) box.innerHTML = tileSVG("c" + curCourse + "m" + curModule + "l" + curLesson, isLessonDone(curCourse, curModule, curLesson));
      var a = $('.side-lessons a[aria-current="page"]'); if (a) a.classList.toggle("is-done", isLessonDone(curCourse, curModule, curLesson));
    });
    var p = lessonProgress(curCourse, curModule);
    page.appendChild(el("div", { class: "done-bar" },
      el("p", { text: "¿Lo has entendido? Marca la lección. Llevas " + p.done + " de " + p.total + " de este módulo." }), btn));
    var nav = el("nav", { class: "modnav", "aria-label": "Lección anterior y siguiente" });
    var prev = ls[idx - 1], next = ls[idx + 1];
    nav.appendChild(prev ? el("a", { class: "prev", href: href(c, m, prev) }, el("small", { text: "← Lección " + prev.n }), el("span", { text: prev.title }))
      : el("a", { class: "prev", href: href(c, m) }, el("small", { text: "← Módulo " + m.n }), el("span", { text: "Índice de lecciones" })));
    if (next) nav.appendChild(el("a", { class: "next", href: href(c, m, next) }, el("small", { text: "Lección " + next.n + " →" }), el("span", { text: next.title })));
    else {
      var mi = -1; allModules.forEach(function (x, i) { if (x.c.id === curCourse && x.m.n === curModule) mi = i; });
      var nm = allModules[mi + 1];
      nav.appendChild(nm ? el("a", { class: "next", href: href(nm.c, nm.m) }, el("small", { text: "Fin del módulo · siguiente →" }), el("span", { text: nm.m.title }))
        : el("a", { class: "next", href: ROOT + "index.html" }, el("small", { text: "Fin del recorrido →" }), el("span", { text: "Volver a la portada" })));
    }
    page.appendChild(nav);
  }

  function buildModuleFooter() {
    var page = $(".page"); if (!page || !curModule || curLesson) return;
    if (lessonsOf(curCourse, curModule).length) { buildModuleNavOnly(page); return; }
    var idx = -1;
    allModules.forEach(function (x, i) { if (x.c.id === curCourse && x.m.n === curModule) idx = i; });
    var btn = el("button", { class: "btn primary", type: "button" });
    function paint() { btn.textContent = isDone(curCourse, curModule) ? "Desmarcar módulo" : "Marcar como estudiado"; }
    paint();
    btn.addEventListener("click", function () {
      setDone(curCourse, curModule, !isDone(curCourse, curModule)); paint();
      var box = $(".hero-tile"); if (box) box.innerHTML = tileSVG("c" + curCourse + "m" + curModule, isDone(curCourse, curModule));
      var dot = $('.sidebar a[aria-current="page"] .done-dot'), a = $('.sidebar a[aria-current="page"]');
      if (isDone(curCourse, curModule) && !dot && a) a.appendChild(el("span", { class: "done-dot", title: "Módulo estudiado" }));
      if (!isDone(curCourse, curModule) && dot) dot.remove();
    });
    page.appendChild(el("div", { class: "done-bar" },
      el("p", { text: "¿Has entendido este módulo? Márcalo y su azulejo se coloreará en tu portada." }), btn));
    buildModuleNavOnly(page);
  }
  function buildModuleNavOnly(page) {
    var idx = -1;
    allModules.forEach(function (x, i) { if (x.c.id === curCourse && x.m.n === curModule) idx = i; });
    var nav = el("nav", { class: "modnav", "aria-label": "Módulo anterior y siguiente" });
    var prev = allModules[idx - 1], next = allModules[idx + 1];
    nav.appendChild(prev ? el("a", { class: "prev", href: href(prev.c, prev.m) }, el("small", { text: "← Anterior · Curso " + prev.c.id }), el("span", { text: prev.m.title })) : el("span"));
    nav.appendChild(next ? el("a", { class: "next", href: href(next.c, next.m) }, el("small", { text: "Siguiente · Curso " + next.c.id + " →" }), el("span", { text: next.m.title }))
      : el("a", { class: "next", href: ROOT + "index.html" }, el("small", { text: "Fin del recorrido actual →" }), el("span", { text: "Volver a la portada" })));
    page.appendChild(nav);
  }

  /* ---------- portada e índices de curso ---------- */
  function renderLists() {
    $$('[data-render="course-cards"]').forEach(function (box) {
      var grid = el("div", { class: "course-grid" });
      CUR.courses.forEach(function (c) {
        var p = courseProgress(c);
        var card = el("a", { class: "course-card", href: href(c) },
          el("div", { class: "cc-top", html: posterSVG("curso" + c.id, ["recta", "red", "red", "red", "red", "red"][c.id - 1] || null) + '<span class="cc-t">T' + c.id + "</span>" },
            el("div", {}, el("div", { class: "cc-n", text: "Curso " + c.id + " · " + c.modules.length + " módulos" }), el("h3", { text: c.title }))),
          el("div", { class: "cc-body" }, el("p", { text: c.blurb }),
            el("div", { class: "progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(p.total), "aria-valuenow": String(p.done), "aria-label": "Progreso del curso " + c.id }, el("i", { style: "width:" + (100 * p.done / p.total) + "%" })),
            el("div", { class: "progress-label", text: p.done + " de " + p.total + " módulos estudiados" })));
        // el azulejo va dentro de .cc-top antes del texto

        grid.appendChild(card);
      });
      box.appendChild(grid);
    });
    $$('[data-render="module-list"]').forEach(function (box) {
      var c = courseById(parseInt(box.getAttribute("data-course"), 10) || curCourse); if (!c) return;
      var ul = el("ul", { class: "module-list" });
      c.modules.forEach(function (m) {
        var tags = el("div", { class: "tags" }); m.tags.forEach(function (t) { tags.appendChild(el("span", { text: t })); });
        var a = el("a", { href: href(c, m), html: tileSVG("c" + c.id + "m" + m.n, isDone(c.id, m.n)) },
          el("div", {}, el("div", { class: "ml-n", text: "Módulo " + m.n + (isDone(c.id, m.n) ? " · estudiado ✓" : "") }),
            el("h3", { text: m.title }), el("p", { text: m.summary }), tags));
        var svg = a.querySelector("svg"); a.insertBefore(svg, a.firstChild);
        ul.appendChild(el("li", {}, a));
      });
      box.appendChild(ul);
    });
    $$('[data-render="lesson-list"]').forEach(function (box) {
      var c = courseById(curCourse), m = moduleOf(curCourse, curModule); if (!c || !m || !m.lessons) return;
      var p = lessonProgress(curCourse, curModule);
      box.appendChild(el("div", { class: "progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(p.total), "aria-valuenow": String(p.done), "aria-label": "Progreso del módulo" }, el("i", { style: "width:" + (p.total ? 100 * p.done / p.total : 0) + "%" })));
      box.appendChild(el("div", { class: "progress-label", text: p.done + " de " + p.total + " lecciones entendidas" }));
      var ol = el("ol", { class: "lesson-list" });
      m.lessons.forEach(function (l) {
        var done = isLessonDone(curCourse, curModule, l.n);
        var lab = l.slug === "laboratorio";
        var a = el("a", { href: href(c, m, l), class: (done ? "is-done " : "") + (lab ? "is-lab" : "") },
          el("span", { class: "ll-n", text: lab ? "Lab" : String(l.n) }),
          el("span", { class: "ll-body" }, el("span", { class: "ll-title", text: l.title }), l.blurb ? el("span", { class: "ll-blurb", text: l.blurb }) : null),
          el("span", { class: "ll-meta", text: done ? "✓ hecha" : (l.min ? l.min + " min" : "") }));
        ol.appendChild(el("li", {}, a));
      });
      box.appendChild(ol);
    });
    $$('[data-render="wall"]').forEach(function (box) {
      var wall = el("div", { class: "wall", role: "list" });
      allModules.forEach(function (x) {
        var a = el("a", { href: href(x.c, x.m), role: "listitem", title: "Curso " + x.c.id + " · Módulo " + x.m.n + ": " + x.m.title,
          "aria-label": "Curso " + x.c.id + ", módulo " + x.m.n + ": " + x.m.title, html: tileSVG("c" + x.c.id + "m" + x.m.n, isDone(x.c.id, x.m.n)) });
        wall.appendChild(a);
      });
      box.appendChild(wall);
    });
    $$('[data-render="progress-text"]').forEach(function (box) {
      var done = allModules.filter(function (x) { return isDone(x.c.id, x.m.n); }).length;
      box.textContent = done + " de " + allModules.length + " módulos estudiados";
    });
    $$('[data-render="soon"]').forEach(function (box) {
      box.textContent = CUR.upcoming ? "Cursos " + CUR.upcoming.from + " a " + CUR.upcoming.to + ". " + CUR.upcoming.note : "";
    });
  }


  /* =====================================================================
     ESTILO CINE · racha, objetivo del día, «Hoy», portadas y modo escenas
     ===================================================================== */
  var META_KEY = "cuaderno-ia:meta-diaria:v1";
  var MODO_KEY = "cuaderno-ia:modo-leccion:v1";
  var ESCENA_KEY = "cuaderno-ia:escena:v1";
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(ms) { var d = new Date(ms); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function changesMap() { try { return JSON.parse(store.get(CHANGES_KEY) || "{}") || {}; } catch (e) { return {}; } }
  /* Días en los que terminaste alguna lección (sale del registro de cambios, que también se sincroniza) */
  function studyDays() {
    var ch = changesMap(), days = {};
    Object.keys(ch).forEach(function (k) {
      var e = ch[k];
      if (k.split(".").length === 3 && Array.isArray(e) && e[0] && e[1]) { var dk = dayKey(e[1]); days[dk] = (days[dk] || 0) + 1; }
    });
    return days;
  }
  function streak() {
    var days = studyDays(), n = 0, d = new Date();
    if (!days[dayKey(d.getTime())]) d.setDate(d.getDate() - 1);   // si hoy aún no has estudiado, la racha sigue viva
    while (days[dayKey(d.getTime())]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function todayCount() { return studyDays()[dayKey(Date.now())] || 0; }
  function dailyGoal() { var g = parseInt(store.get(META_KEY) || "3", 10); return g >= 1 && g <= 10 ? g : 3; }

  /* Todas las lecciones en orden, con su número de episodio dentro del curso */
  var allLessons = [];
  CUR.courses.forEach(function (c) {
    var ep = 0;
    c.modules.forEach(function (m) {
      (m.lessons || []).forEach(function (l) {
        var lab = l.slug === "laboratorio";
        if (!lab) ep++;
        allLessons.push({ c: c, m: m, l: l, lab: lab, ep: lab ? 0 : ep, key: c.id + "." + m.n + "." + l.n });
      });
    });
  });
  function lessonIndex(c, m, l) { for (var i = 0; i < allLessons.length; i++) { var x = allLessons[i]; if (x.c.id === c && x.m.n === m && x.l.n === l) return i; } return -1; }
  function epLabel(x) { return x.lab ? "T" + x.c.id + " · LABORATORIO" : "T" + x.c.id + " · E" + x.ep; }
  function epLong(x) { return x.lab ? "Temporada " + x.c.id + " · Laboratorio del módulo " + x.m.n : "Temporada " + x.c.id + " · Episodio " + x.ep; }
  function lessonDoneX(x) { return isLessonDone(x.c.id, x.m.n, x.l.n); }
  /* El siguiente episodio: el primero sin terminar después del último que terminaste */
  function nextLessonIdx() {
    var ch = changesMap(), last = -1, ts = 0;
    allLessons.forEach(function (x, i) { var e = ch[x.key]; if (e && e[0] && e[1] > ts) { ts = e[1]; last = i; } });
    for (var j = last + 1; j < allLessons.length; j++) if (!lessonDoneX(allLessons[j])) return j;
    for (j = 0; j < allLessons.length; j++) if (!lessonDoneX(allLessons[j])) return j;
    return allLessons.length ? 0 : -1;
  }
  function escenas() { try { return JSON.parse(store.get(ESCENA_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function lessonPct(x) {
    if (lessonDoneX(x)) return 100;
    var e = escenas()[x.key]; return e && e[1] > 1 ? Math.round(100 * e[0] / (e[1] - 1)) : 0;
  }

  /* Portada dibujada para cada episodio: siempre la misma para la misma lección */
  function posterSVG(seed, kind) {
    var r = prng(hashStr(String(seed))), i, s = "", W = 320, H = 180;
    var kinds = ["recta", "curva", "arbol", "red", "grupos", "barras"];
    kind = kind || kinds[Math.floor(r() * kinds.length)];
    var g = "";
    for (i = 1; i < 6; i++) g += '<path d="M0 ' + (i * 30) + 'H' + W + '"/>';
    for (i = 1; i < 10; i++) g += '<path d="M' + (i * 34) + ' 0V' + H + '"/>';
    s += '<g class="p-grid">' + g + "</g>";
    if (kind === "recta") {
      var a = 140 + r() * 20, b = -.32 - r() * .12;
      for (i = 0; i < 8; i++) { var x = 30 + i * 36 + r() * 10, y = a + b * x * .9 + (r() - .5) * 34; s += '<circle class="p-a" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5"/>'; }
      s += '<path class="p-line" d="M18 ' + (a + b * 16).toFixed(1) + " L302 " + (a + b * 272).toFixed(1) + '"/>';
      s += '<path class="p-dash" d="M18 ' + (a + b * 144).toFixed(1) + ' H302"/>';
    } else if (kind === "curva") {
      s += '<path class="p-line" d="M16 150 C 130 150, 150 32, 304 30"/>';
      for (i = 0; i < 6; i++) { s += '<circle class="p-b" cx="' + (24 + i * 22 + r() * 8).toFixed(1) + '" cy="' + (148 + r() * 6).toFixed(1) + '" r="5"/>'; s += '<circle class="p-a" cx="' + (190 + i * 20 + r() * 8).toFixed(1) + '" cy="' + (28 + r() * 6).toFixed(1) + '" r="5"/>'; }
    } else if (kind === "arbol") {
      var nodes = [[160, 30], [90, 80], [230, 80], [55, 135], [125, 135], [200, 135], [265, 135]];
      [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(function (e) { s += '<path class="p-line thin" d="M' + nodes[e[0]] + "L" + nodes[e[1]] + '"/>'; });
      nodes.forEach(function (n, k) { s += k < 3 ? '<rect class="p-box" x="' + (n[0] - 16) + '" y="' + (n[1] - 11) + '" width="32" height="22" rx="6"/>' : '<circle class="' + (r() > .5 ? "p-a" : "p-b") + '" cx="' + n[0] + '" cy="' + n[1] + '" r="10"/>'; });
    } else if (kind === "red") {
      var cols = [[60, [45, 90, 135]], [160, [30, 70, 110, 150]], [260, [65, 115]]];
      for (var c1 = 0; c1 < 2; c1++) cols[c1][1].forEach(function (y1) { cols[c1 + 1][1].forEach(function (y2) { s += '<path class="p-wire" d="M' + cols[c1][0] + " " + y1 + "L" + cols[c1 + 1][0] + " " + y2 + '"/>'; }); });
      cols.forEach(function (col, k) { col[1].forEach(function (y) { s += '<circle class="' + (k === 2 ? "p-b" : "p-a") + ' ring" cx="' + col[0] + '" cy="' + y + '" r="11"/>'; }); });
    } else if (kind === "grupos") {
      [["p-a", 80, 60], ["p-b", 230, 70], ["p-c", 150, 135]].forEach(function (gp) {
        for (i = 0; i < 9; i++) s += '<circle class="' + gp[0] + '" cx="' + (gp[1] + (r() - .5) * 70).toFixed(1) + '" cy="' + (gp[2] + (r() - .5) * 46).toFixed(1) + '" r="5"/>';
      });
    } else {
      for (i = 0; i < 7; i++) { var h = 30 + i * 14 + r() * 22; s += '<rect class="' + (i === 6 ? "p-b" : "p-a") + ' bar" x="' + (28 + i * 40) + '" y="' + (165 - h).toFixed(1) + '" width="26" height="' + h.toFixed(1) + '" rx="5"/>'; }
      s += '<path class="p-line" d="M30 150 L290 40"/>';
    }
    return '<svg class="poster" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + "</svg>";
  }
  /* «R² no es un porcentaje de aciertos: compara tu recta…» → título corto + subtítulo */
  function splitTitle(t) {
    var k = t.indexOf(": ");
    if (k > 8 && k < t.length - 6) { var rest = t.slice(k + 2); return [t.slice(0, k), rest.charAt(0).toUpperCase() + rest.slice(1)]; }
    return [t, ""];
  }
  function kindFor(x) {
    var t = x.l.title.toLowerCase();
    if (x.lab) return "barras";
    if (/árbol|arbol|bosque|boost/.test(t)) return "arbol";
    if (/neuron|capa|red |redes|deep|keras|cnn|transformer|atención|lstm|rnn|gan|autoencoder|embedding/.test(t)) return "red";
    if (/cluster|grupo|k-means|kmeans|dbscan|agrupa/.test(t)) return "grupos";
    if (/logíst|sigmoide|probabil|clasific/.test(t)) return "curva";
    if (/regresi|recta|r²|error|métrica/.test(t)) return "recta";
    return null;
  }
  function posterFor(x) { return posterSVG(x.key, kindFor(x)); }

  var FLAME = '<svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/></svg>';
  function goalBar(extraClass) {
    var g = dailyGoal(), t = todayCount();
    var wrap = el("div", { class: "meta-dia " + (extraClass || "") });
    wrap.appendChild(el("div", { class: "dbar", role: "progressbar", "aria-label": "Objetivo de hoy", "aria-valuemin": "0", "aria-valuemax": String(g), "aria-valuenow": String(Math.min(t, g)) },
      el("i", { style: "width:" + Math.min(100, 100 * t / g) + "%" })));
    var b = el("button", { type: "button", class: "meta-txt", title: "Cambiar el objetivo diario", text: Math.min(t, g) + " / " + g + " hoy" + (t >= g ? " ✓" : "") });
    b.addEventListener("click", function () {
      var opts = [1, 2, 3, 5], k = (opts.indexOf(dailyGoal()) + 1) % opts.length;
      store.set(META_KEY, String(opts[k]));
      var nw = goalBar(extraClass); wrap.parentNode.replaceChild(nw, wrap); var nb = nw.querySelector(".meta-txt"); if (nb) nb.focus();
    });
    wrap.appendChild(b);
    return wrap;
  }
  function rachaChip() {
    var n = streak();
    return el("span", { class: "chip-racha" + (n ? "" : " cero"), title: n ? "Llevas " + n + (n === 1 ? " día" : " días") + " seguidos estudiando" : "Termina una lección hoy para empezar tu racha", html: FLAME + "<b>" + n + "</b>" });
  }
  function saludo() {
    var h = new Date().getHours();
    return (h < 6 ? "Buenas noches" : h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches") + ", " + (CUR.site.author || "") ;
  }

  /* ---------- Portada «Hoy» ---------- */
  function renderHoy() {
    $$('[data-render="hoy"]').forEach(function (box) {
      if (!allLessons.length) return;
      var ni = nextLessonIdx(), x = allLessons[ni], pct = lessonPct(x), started = pct > 0 && pct < 100;
      var t = todayCount(), g = dailyGoal(), n = streak();
      var motivo = t >= g ? "Objetivo de hoy cumplido. Si te apetece, uno más." :
        (g - t === 1 ? "Te queda 1 lección para tu objetivo de hoy: " : "Te quedan " + (g - t) + " lecciones para tu objetivo de hoy: ") + (t < g ? "unos " + ((g - t) * (x.l.min && x.l.min < 10 ? x.l.min : 4)) + " minutos." : "");
      var head = el("div", { class: "hoy-head" },
        el("div", {}, el("p", { class: "hoy-saludo", text: saludo() }), el("p", { class: "hoy-motivo", text: motivo })),
        rachaChip());
      box.appendChild(head);
      box.appendChild(goalBar());
      var hrefL = href(x.c, x.m, x.l);
      var bb = el("section", { class: "billboard", "aria-label": "Tu siguiente episodio" },
        el("a", { class: "bb-art", href: hrefL, tabindex: "-1", "aria-hidden": "true", html: posterFor(x) + '<span class="bb-glow"></span>' }),
        el("div", { class: "bb-txt" },
          el("p", { class: "bb-ep", text: epLong(x).toUpperCase() }),
          el("h1", { class: "bb-title", text: splitTitle(x.l.title)[0] }),
          splitTitle(x.l.title)[1] ? el("p", { class: "bb-sub", text: splitTitle(x.l.title)[1] }) : null,
          el("p", { class: "bb-meta", html: esc("Curso " + x.c.id + " · Módulo " + x.m.n + " · " + x.m.title) + ' · <b>' + (x.l.min || 4) + " min</b>" }),
          x.l.blurb ? el("p", { class: "bb-blurb", text: x.l.blurb }) : null,
          started ? el("div", { class: "bb-prog" }, el("i", { style: "width:" + pct + "%" })) : null,
          el("div", { class: "bb-btns" },
            el("a", { class: "btn primary big", href: hrefL, html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>' + (started ? "Seguir viendo" : "Ver lección") }),
            x.lab ? null : el("a", { class: "btn big", href: hrefL + "#chuleta", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9 8h6M9 12h6M9 16h3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>Chuleta' }))));
      box.appendChild(bb);

      /* Sigue viendo: este y los siguientes */
      box.appendChild(el("h2", { class: "fila-t sin-num sin-toc", id: "sigue", text: "Sigue viendo" + (CUR.site.author ? ", " + CUR.site.author : "") }));
      var fila = el("div", { class: "fila", role: "list" });
      allLessons.slice(ni, ni + 10).forEach(function (y) { fila.appendChild(episodeCard(y)); });
      box.appendChild(fila);

      /* Repaso de 1 minuto: tres lecciones ya hechas, distintas cada día */
      var hechas = allLessons.filter(function (y) { return !y.lab && lessonDoneX(y); });
      box.appendChild(el("h2", { class: "fila-t sin-num sin-toc", id: "repaso", text: "Repasa en 1 minuto" }));
      if (!hechas.length) box.appendChild(el("p", { class: "hoy-vacio", text: "Cuando termines tus primeras lecciones, aquí te saldrán tres para repasar su chuleta en un minuto." }));
      else {
        var rr = prng(hashStr("repaso" + dayKey(Date.now()))), pick = [], pool = hechas.slice();
        while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(rr() * pool.length), 1)[0]);
        var ol = el("ol", { class: "top3" });
        pick.forEach(function (y, k) {
          ol.appendChild(el("li", {}, el("a", { href: href(y.c, y.m, y.l) + "#chuleta" },
            el("span", { class: "t3-n", text: String(k + 1) }),
            el("span", { class: "t3-b" }, el("span", { class: "t3-t", text: y.l.title }), el("span", { class: "t3-m", text: epLabel(y) + " · chuleta · 1 min" })))));
        });
        box.appendChild(ol);
      }
    });
  }
  function episodeCard(y) {
    var p = lessonPct(y);
    return el("a", { class: "ep-card" + (lessonDoneX(y) ? " is-done" : ""), href: href(y.c, y.m, y.l), role: "listitem" },
      el("span", { class: "ep-thumb", html: posterFor(y) + (p ? '<i class="ep-bar"><i style="width:' + p + '%"></i></i>' : "") + (lessonDoneX(y) ? '<span class="ep-ok" aria-label="terminada">✓</span>' : "") }),
      el("span", { class: "ep-n", text: epLabel(y) + " · " + (y.l.min || 4) + " min" }),
      el("span", { class: "ep-t", text: y.l.title }));
  }

  /* ---------- Barra inferior (móvil) ---------- */
  function buildBottomNav() {
    if (body.classList.contains("modo-escenas")) return;
    var isHome = !curCourse;
    function item(h, label, svg, on) { return el("a", { href: h, class: on ? "on" : "", "aria-current": on ? "page" : null, html: svg + "<span>" + label + "</span>" }); }
    var nav = el("nav", { class: "bnav", "aria-label": "Secciones" },
      item(ROOT + "index.html", "Inicio", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" fill="currentColor"/></svg>', isHome),
      item(ROOT + "index.html#cursos", "Temporadas", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>', !isHome),
      item(ROOT + "index.html#repaso", "Repaso", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', false),
      item(ROOT + "index.html#pared", "Progreso", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2" fill="currentColor"/><rect x="13" y="4" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="4" y="13" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="7" height="7" rx="2" fill="currentColor"/></svg>', false));
    body.appendChild(nav);
    body.classList.add("con-bnav");
  }

  /* ---------- Lección en escenas ---------- */
  function buildEscenas() {
    var page = $(".page"); if (!page || !curLesson) return;
    var li = lessonIndex(curCourse, curModule, curLesson); if (li < 0) return;
    var X = allLessons[li];
    var modulo = href(X.c, X.m);
    /* portada del episodio en la cabecera de la lección */
    var hero = $(".hero", page);
    if (hero) {
      var tileBox = $(".hero-tile", hero); if (tileBox) { tileBox.innerHTML = posterFor(X); tileBox.classList.add("hero-poster"); }
      hero.classList.add("con-poster");
      var eb = $(".eyebrow", hero); if (eb) eb.insertBefore(el("span", { class: "ep-tag", text: epLabel(X) }), eb.firstChild);
      var h1 = $("h1", hero);
      if (h1 && !h1.querySelector(".h1-sub") && h1.children.length === 0) {
        var parts = splitTitle(h1.textContent);
        if (parts[1]) { h1.textContent = parts[0]; h1.appendChild(el("span", { class: "h1-sub", text: parts[1] })); }
      }
    }
    if (X.lab) return;
    var seguido = store.get(MODO_KEY) === "seguido";
    var bar = el("i"), prog = el("div", { class: "lbar-prog", role: "progressbar", "aria-label": "Progreso de la lección", "aria-valuemin": "0", "aria-valuemax": "100" }, bar);
    var modoBtn = el("button", { type: "button", class: "lbar-modo", text: seguido ? "Ver por escenas" : "Ver todo seguido" });
    modoBtn.addEventListener("click", function () { store.set(MODO_KEY, seguido ? "escenas" : "seguido"); location.reload(); });
    var lbar = el("div", { class: "lbar" },
      el("a", { class: "lbar-x", href: modulo, "aria-label": "Cerrar la lección y volver al módulo", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' }),
      prog, rachaChip(), modoBtn);
    page.insertBefore(lbar, page.firstChild);
    function setPct(p) { bar.style.width = Math.max(4, p) + "%"; prog.setAttribute("aria-valuenow", String(Math.round(p))); }

    if (seguido) {
      body.classList.add("modo-seguido");
      var onScroll = function () { var h = document.documentElement, max = h.scrollHeight - h.clientHeight; setPct(max > 0 ? 100 * h.scrollTop / max : 100); };
      window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
      return;
    }

    /* Agrupar: cada bloque grande es una escena; lo pequeño se une a la escena anterior */
    var kids = Array.prototype.slice.call(page.children).filter(function (n) { return n !== lbar; });
    var groups = [], cur = null, finales = [];
    kids.forEach(function (n) {
      if (n.matches(".done-bar,.modnav,.ir-lab")) { finales.push(n); return; }
      var starts = n.matches("header.hero,details.predice,section,figure.demo,.resumen,.anim-pasos");
      if (starts || !cur) { cur = { nodes: [], tipo: n.matches("details.predice") ? "predice" : n.matches("section.quiz") ? "quiz" : n.matches("header.hero") ? "portada" : "normal" }; groups.push(cur); }
      cur.nodes.push(n);
    });
    /* un resumen va con el mini test que lo sigue */
    var scenes = [];
    groups.forEach(function (gp) {
      var w = el("div", { class: "escena escena-" + gp.tipo });
      gp.nodes.forEach(function (n) { w.appendChild(n); });
      page.appendChild(w); scenes.push(w);
    });
    var fin = el("div", { class: "escena escena-final" });
    var finTxt = el("p", { class: "fin-sub" });
    fin.appendChild(el("div", { class: "fin-hero" },
      el("div", { class: "fin-ico", "aria-hidden": "true", html: FLAME }),
      el("p", { class: "fin-tag", text: "FIN DEL EPISODIO · " + epLabel(X) }),
      el("h2", { class: "sin-num sin-toc", text: "¡Lección terminada!" }), finTxt));
    var finGoal = el("div", { class: "fin-goal" }); fin.appendChild(finGoal);
    finales.forEach(function (n) { fin.appendChild(n); });
    page.appendChild(fin); scenes.push(fin);
    body.classList.add("modo-escenas");

    var n = scenes.length, i = 0;
    var prev = el("button", { type: "button", class: "lctl-prev", "aria-label": "Escena anterior", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' });
    var next = el("button", { type: "button", class: "lctl-next" });
    var count = el("span", { class: "lctl-n", "aria-live": "polite" });
    var ctl = el("div", { class: "lctl" }, el("div", { class: "lctl-in" }, prev, next, count));
    body.appendChild(ctl);

    function label() {
      var s = scenes[i];
      if (i === 0) return "Empezar";
      if (i === n - 1) return "Siguiente episodio";
      var d = s.querySelector("details.predice");
      if (d && !d.open && s.classList.contains("escena-predice")) return "Ver la respuesta";
      return i === n - 2 ? "Terminar" : "Seguir";
    }
    function paintFin() {
      var s = streak(), t = todayCount(), g = dailyGoal();
      finTxt.textContent = (s ? "Racha: " + s + (s === 1 ? " día" : " días") + " seguidos. " : "") + (t >= g ? "Objetivo de hoy cumplido." : "Hoy llevas " + t + " de " + g + ".");
      finGoal.innerHTML = ""; finGoal.appendChild(goalBar("en-fin"));
      var chip = $(".lbar .chip-racha"); if (chip) chip.parentNode.replaceChild(rachaChip(), chip);
    }
    function go(k, noScroll) {
      i = Math.max(0, Math.min(n - 1, k));
      scenes.forEach(function (s, j) { s.classList.toggle("on", j === i); });
      setPct(n > 1 ? 100 * i / (n - 1) : 100);
      prev.disabled = i === 0;
      next.innerHTML = "<span>" + label() + "</span>";
      count.textContent = (i + 1) + " / " + n;
      ctl.classList.toggle("es-final", i === n - 1);
      if (i === n - 1) {
        if (!isLessonDone(curCourse, curModule, curLesson)) {
          setLessonDone(curCourse, curModule, curLesson, true);
          var db = $(".done-bar .btn", fin); if (db) db.textContent = "Desmarcar lección";
          var sa = $('.side-lessons a[aria-current="page"]'); if (sa) sa.classList.add("is-done");
        }
        paintFin();
      }
      var all = escenas();
      if (i < n - 1) all[X.key] = [i, n]; else delete all[X.key];
      store.set(ESCENA_KEY, JSON.stringify(all));
      if (!noScroll) window.scrollTo(0, 0);
      try { window.dispatchEvent(new Event("resize")); } catch (e) {}
    }
    next.addEventListener("click", function () {
      var s = scenes[i], d = s.querySelector("details.predice");
      if (d && !d.open && s.classList.contains("escena-predice")) { d.open = true; next.innerHTML = "<span>" + label() + "</span>"; d.scrollIntoView({ block: "nearest" }); return; }
      if (i === n - 1) { var nx = $(".modnav a.next", fin); if (nx) location.href = nx.href; return; }
      go(i + 1);
    });
    prev.addEventListener("click", function () { go(i - 1); });
    scenes.forEach(function (s) { $$("details.predice", s).forEach(function (d) { d.addEventListener("toggle", function () { if (scenes[i] === s) next.innerHTML = "<span>" + label() + "</span>"; }); }); });
    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); next.click(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
    });
    function toHash() {
      if (!location.hash) return false;
      var t; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return false; }
      if (!t) return false;
      for (var j = 0; j < n; j++) if (scenes[j].contains(t)) { go(j, true); setTimeout(function () { t.scrollIntoView(); }, 30); return true; }
      return false;
    }
    window.addEventListener("hashchange", toHash);
    if (!toHash()) {
      var saved = escenas()[X.key];
      go(saved && saved[1] === n && !isLessonDone(curCourse, curModule, curLesson) ? saved[0] : 0, true);
    }
  }

  /* ---------- resaltado de código ---------- */
  var PY_KW = "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(" ");
  var PY_BI = "print len range int float str list dict set tuple enumerate zip map filter sum min max abs round sorted reversed isinstance super open type any all next iter input bool object self cls".split(" ");
  function highlight(code, lang) {
    if (lang === "text" || lang === "salida") return code.split("\n").map(function (l) { return esc(l); });
    var re = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?''')|((?:[rRfFbB]{1,2})?(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(@[A-Za-z_][\w.]*)|(\b[A-Za-z_]\w*\b)|([\s\S])/g;
    var toks = [], m, prev = "", kw = {}, bi = {};
    PY_KW.forEach(function (k) { kw[k] = 1; }); PY_BI.forEach(function (k) { bi[k] = 1; });
    var bash = lang === "bash" || lang === "shell";
    while ((m = re.exec(code))) {
      if (m[1]) toks.push(["c", m[1]]);
      else if (m[2]) toks.push(["s", m[2]]);
      else if (m[3]) toks.push(["s", m[3]]);
      else if (m[4]) toks.push(["n", m[4]]);
      else if (m[5]) toks.push(["d", m[5]]);
      else if (m[6]) {
        var w = m[6], next = code.charAt(re.lastIndex), t = "";
        if (!bash && kw[w]) t = "k";
        else if (prev === "def" || prev === "class") t = "f";
        else if (!bash && bi[w]) t = "b";
        else if (next === "(") t = "f";
        toks.push([t, w]); prev = w; continue;
      } else toks.push([/[=+\-*\/<>!%&|^~]/.test(m[7]) ? "o" : "", m[7]]);
      if (m[1] || m[2] || m[3] || m[4] || m[5]) prev = "";
    }
    var lines = [""], i, j, parts, cls;
    toks.forEach(function (tk) {
      parts = tk[1].split("\n");
      for (j = 0; j < parts.length; j++) {
        if (j > 0) lines.push("");
        if (parts[j] === "") continue;
        cls = tk[0];
        lines[lines.length - 1] += cls ? '<span class="tk-' + cls + '">' + esc(parts[j]) + "</span>" : esc(parts[j]);
      }
    });
    return lines;
  }
  function parseLines(spec) {
    var out = [];
    String(spec || "").split(",").forEach(function (part) {
      var m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/); if (!m) return;
      var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
      for (var i = a; i <= b; i++) out.push(i);
    });
    return out;
  }
  function buildCode() {
    $$("pre.code").forEach(function (pre) {
      var codeEl = pre.querySelector("code") || pre;
      var raw = codeEl.textContent.replace(/^\n+/, "").replace(/\s+$/, "");
      var snippet = pre.closest(".snippet");
      var lang = pre.getAttribute("data-lang") || (snippet && snippet.getAttribute("data-lang")) || "python";
      var lines = highlight(raw, lang);
      var c = el("code");
      lines.forEach(function (h, i) {
        c.appendChild(el("span", { class: "ln", "data-n": String(i + 1), html: h === "" ? "&#8203;" : h }));
      });
      pre.innerHTML = ""; pre.appendChild(c);
      pre.setAttribute("tabindex", "0"); pre.setAttribute("data-lines-count", String(lines.length));
      var wrap = el("div", { class: "codewrap" });
      pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(pre);
      var btn = el("button", { class: "copy-btn", type: "button", text: "Copiar", "aria-label": "Copiar el código" });
      btn.addEventListener("click", function () {
        function ok() { btn.textContent = "¡Copiado!"; setTimeout(function () { btn.textContent = "Copiar"; }, 1500); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(raw).then(ok, function () {});
        else { var ta = el("textarea"); ta.value = raw; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) {} ta.remove(); }
      });
      wrap.appendChild(btn);

      if (!snippet) return;
      var lnEls = $$(".ln", pre);
      var rows = $$("table.lineas tr[data-lines]", snippet);
      function clear() { lnEls.forEach(function (l) { l.classList.remove("hl"); }); rows.forEach(function (r) { r.classList.remove("on"); }); }
      function show(row) {
        clear(); row.classList.add("on");
        parseLines(row.getAttribute("data-lines")).forEach(function (n) { if (lnEls[n - 1]) lnEls[n - 1].classList.add("hl"); });
      }
      rows.forEach(function (row) {
        var ls = parseLines(row.getAttribute("data-lines"));
        if (ls.length) {
          var first = row.cells[0];
          first.insertBefore(el("span", { class: "rng", text: ls.length > 1 ? "líneas " + ls[0] + "–" + ls[ls.length - 1] : "línea " + ls[0] }), first.firstChild);
        }
        row.setAttribute("tabindex", "0");
        row.addEventListener("mouseenter", function () { show(row); });
        row.addEventListener("focus", function () { show(row); });
        row.addEventListener("click", function () { show(row); });
        row.addEventListener("mouseleave", clear);
        row.addEventListener("blur", clear);
      });
      lnEls.forEach(function (l, i) {
        l.addEventListener("mouseenter", function () {
          clear(); l.classList.add("hl");
          rows.forEach(function (r) { if (parseLines(r.getAttribute("data-lines")).indexOf(i + 1) !== -1) r.classList.add("on"); });
        });
        l.addEventListener("mouseleave", clear);
      });
    });
  }

  /* ---------- cuestionarios ---------- */
  function buildQuizzes() {
    $$(".quiz").forEach(function (q) {
      var s = $("script.quiz-data", q); if (!s) return;
      var data; try { data = JSON.parse(s.textContent); } catch (e) { console.error("Quiz JSON inválido", e); return; }
      var qs = Array.isArray(data) ? data : data.preguntas, title = (data.titulo) || "Comprueba lo que has entendido";
      s.remove();
      var score = el("span", { class: "quiz-score", text: "0 / " + qs.length });
      q.appendChild(el("header", {}, el("h3", { text: title }), score));
      var correct = 0, answered = 0;
      qs.forEach(function (item, qi) {
        var box = el("div", { class: "q" });
        box.appendChild(el("p", { class: "q-text", html: (qi + 1) + ". " + item.q }));
        var ul = el("ul", { class: "q-opts" }), btns = [];
        item.opciones.forEach(function (o, oi) {
          var b = el("button", { type: "button", html: '<span class="k">' + String.fromCharCode(65 + oi) + "</span><span>" + o + "</span>" });
          b.addEventListener("click", function () {
            btns.forEach(function (x) { x.disabled = true; });
            answered++;
            if (oi === item.correcta) { b.classList.add("ok"); correct++; } else { b.classList.add("ko"); btns[item.correcta].classList.add("ok"); }
            score.textContent = correct + " / " + qs.length + (answered === qs.length ? " · ¡hecho!" : "");
            var why = el("p", { class: "q-why", html: "<strong>" + (oi === item.correcta ? "Correcto. " : "No exactamente. ") + "</strong>" + item.porque });
            box.appendChild(why);
            if (window.renderMathInElement) window.renderMathInElement(why, { delimiters: [{ left: "\\(", right: "\\)", display: false }, { left: "\\[", right: "\\]", display: true }], throwOnError: false });
          });
          btns.push(b); ul.appendChild(el("li", {}, b));
        });
        box.appendChild(ul); q.appendChild(box);
      });
    });
  }

  /* ---------- fórmulas (KaTeX bajo demanda) ---------- */
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = el("script", { src: src }); s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  function buildMath() {
    var page = $(".page"); if (!page) return;
    var txt = page.textContent;
    if (txt.indexOf("\\(") === -1 && txt.indexOf("\\[") === -1 && txt.indexOf("$$") === -1) return;
    var base = ROOT + "assets/vendor/katex/";
    document.head.appendChild(el("link", { rel: "stylesheet", href: base + "katex.min.css" }));
    loadScript(base + "katex.min.js").then(function () { return loadScript(base + "auto-render.min.js"); }).then(function () {
      window.renderMathInElement(page, {
        delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }],
        throwOnError: false
      });
    }).catch(function (e) { console.error("KaTeX no cargó", e); });
  }

  /* ---------- arranque ---------- */
  function init() {
    buildChrome();
    buildToc();
    buildHero();
    buildPasos();
    buildModuleFooter();
    buildLessonFooter();
    /* Si se llega con un #ancla que está dentro de un bloque plegado (Profundizar, predicción), ábrelo */
    function openForHash() {
      if (!location.hash) return;
      var t; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; }
      if (!t) return;
      var d = t.closest ? t.closest("details") : null, opened = false;
      while (d) { if (!d.open) { d.open = true; opened = true; } d = d.parentElement ? d.parentElement.closest("details") : null; }
      if (opened) setTimeout(function () { t.scrollIntoView(); }, 60);
    }
    openForHash();
    window.addEventListener("hashchange", openForHash);
    renderLists();
    buildCode();
    buildQuizzes();
    $$("abbr.t").forEach(function (a) { a.setAttribute("tabindex", "0"); });
    buildMath();
    renderHoy();
    buildEscenas();
    buildBottomNav();
    if (window.Lab && Lab.init) Lab.init(document);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
