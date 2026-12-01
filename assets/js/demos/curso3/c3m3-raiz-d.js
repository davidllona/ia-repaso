/* Experimento: por qué se divide entre raiz(d_k). Con q y k de componentes N(0,1), la desviación de q·k es raiz(d_k): sin dividir, el softmax se
   satura (un peso ≈ 1) y su gradiente se anula. Se ven los 8 pesos de una consulta y, para d_k = 2…1024, el peso máximo medio y el gradiente medio. */
Lab.register("curso3/c3m3-raiz-d", function (root, api) {
  var D = api.d, NK = 8, TR = 150;
  var S = { e: 6, scale: false, seed: 11 };
  function n(v, k) { return v.toFixed(k === undefined ? 2 : k).replace(".", ",").replace("-", "−"); }
  function sm(a) { var m = Math.max.apply(null, a), e = a.map(function (v) { return Math.exp(v - m); }), s = 0; e.forEach(function (v) { s += v; }); return e.map(function (v) { return v / s; }); }
  function jac(p) { var s = 0, i, j; for (i = 0; i < p.length; i++) for (j = 0; j < p.length; j++) { var v = i === j ? p[i] * (1 - p[i]) : -p[i] * p[j]; s += v * v; } return Math.sqrt(s); }
  function scores(r, dk) { var out = [], j, k; for (j = 0; j < NK; j++) { var s = 0; for (k = 0; k < dk; k++) s += r.normal(0, 1) * r.normal(0, 1); out.push(s); } return out; }
  var curves = {};
  function stats(e, sc) {
    var key = e + "/" + sc + "/" + S.seed; if (curves[key]) return curves[key];
    var dk = Math.pow(2, e), r = api.rng(S.seed * 100 + e), mx = 0, gr = 0, t;
    for (t = 0; t < TR; t++) { var s = scores(r, dk); if (sc) s = s.map(function (v) { return v / Math.sqrt(dk); }); var p = sm(s); mx += Math.max.apply(null, p); gr += jac(p); }
    return (curves[key] = { mx: mx / TR, gr: gr / TR });
  }
  var sample;
  function newSample() { var dk = Math.pow(2, S.e), r = api.rng(S.seed * 7 + S.e + Math.floor(Math.random() * 1000)); sample = scores(r, dk); }

  var ui = api.controls(root);
  ui.slider({ label: "1 · Tamaño de q y k (d_k)", min: 1, max: 10, step: 1, value: S.e, fmt: function (v) { return "2^" + v + " = " + Math.pow(2, v); }, onInput: function (v) { S.e = v; newSample(); update(); } });
  ui.toggle({ label: "Dividir entre √d_k", value: false, onChange: function (v) { S.scale = v; update(); } });
  ui.button("Otra consulta", function () { newSample(); update(); });
  var view = api.view(root, { aspect: 2.4, minH: 180, maxH: 240, label: "Los 8 pesos de atención de una consulta sobre 8 títulos de un historial, con la dimensión elegida" });
  var out = api.readout(root);
  var view2 = api.view(root, { aspect: 2.4, minH: 200, maxH: 260, label: "Peso máximo medio y gradiente medio según d_k, con y sin dividir entre raíz de d_k" });
  var plot2 = api.plot(view2, { xr: [1, 10], yr: [0, 1], xticks: 9, yticks: 4, xlabel: "tamaño: d_k = 2^x", pad: { l: 36, r: 10, t: 24, b: 36 }, xfmt: function (v) { return Math.round(v); } });

  function weights() { var dk = Math.pow(2, S.e); return sm(sample.map(function (v) { return S.scale ? v / Math.sqrt(dk) : v; })); }
  newSample();
  view.draw(function (ctx, w, h, C) {
    var p = weights(), L = 34, B = 26, T = 26, col = S.scale ? C.cobalto : C.terracota, bw = (w - L - 10) / NK, i, bi = 0;
    for (i = 0; i < NK; i++) if (p[i] > p[bi]) bi = i;
    D.text(ctx, "Pesos de UNA consulta sobre 8 títulos", L, 13, { size: 11, weight: 600, color: C.ink2 });
    D.line(ctx, L, h - B, w - 8, h - B, C.ink, 1.2);
    [0, 0.5, 1].forEach(function (v) { var y = h - B - v * (h - B - T); D.line(ctx, L, y, w - 8, y, C.line, 1); D.text(ctx, n(v, 1), L - 5, y + 4, { size: 11, align: "right", color: C.muted, mono: true }); });
    for (i = 0; i < NK; i++) {
      var hh = p[i] * (h - B - T), x = L + bw * i + bw * 0.15;
      D.rect(ctx, x, h - B - hh, bw * 0.7, hh, col);
      D.text(ctx, n(p[i], 2), x + bw * 0.35, Math.max(T + 8, h - B - hh - 4), { size: 11, align: "center", mono: true, color: C.ink });
      D.text(ctx, "tít. " + (i + 1), x + bw * 0.35, h - B + 14, { size: 11, align: "center", color: C.muted });
    }
  });
  view2.draw(function (ctx, w, h, C) {
    plot2.axes(ctx); var e, pts, k;
    [[false, C.terracota], [true, C.cobalto]].forEach(function (cfg) {
      [0, 1].forEach(function (what) {
        pts = []; for (e = 1; e <= 10; e++) { var s = stats(e, cfg[0]); pts.push([plot2.x(e), plot2.y(what ? Math.min(1, s.gr) : s.mx)]); }
        D.path(ctx, pts, cfg[1], what ? 1.8 : 2.6, what ? [5, 4] : []);
        pts.forEach(function (q, i) { if (i + 1 === S.e) D.circle(ctx, q[0], q[1], 4.5, cfg[1], C.paper, 1.5); });
      });
    });
    D.text(ctx, "Media de " + TR + " consultas", plot2.box.x, 13, { size: 11, weight: 600, color: C.ink2 });
    D.line(ctx, plot2.x(S.e), plot2.box.y, plot2.x(S.e), plot2.box.y + plot2.box.h, C.ink2, 1, [3, 3]);
  });
  function update() {
    view.redraw(); view2.redraw();
    var dk = Math.pow(2, S.e), a = stats(S.e, false), b = stats(S.e, true), p = weights(), mx = Math.max.apply(null, p);
    var sd = n(Math.sqrt(dk), 1);
    out.set("Con d_k = <b>" + dk + "</b>, cada puntuación q·k suma " + dk + " productos, así que se aleja de 0 unos <b>±" + sd + "</b> (√" + dk + ")." +
      (S.scale ? " Al dividir entre √" + dk + " vuelven a rondar <b>±1</b>." : "") +
      " Esta consulta da al título más mirado un peso de <b>" + n(mx, 2) + "</b>.<br>" +
      "En la media de " + TR + " consultas: <b>sin dividir</b>, peso mayor <b>" + n(a.mx, 2) + "</b> y gradiente <b>" + n(a.gr, 3) + "</b>; <b>dividiendo</b>, peso mayor <b>" + n(b.mx, 2) + "</b> y gradiente <b>" + n(b.gr, 3) + "</b>.<br>" +
      (S.scale ? "<span class='good'>✓ Dividiendo, el reparto es parecido con cualquier tamaño y el gradiente (la señal con la que aprende) no se apaga.</span>"
               : (a.mx > 0.85 ? "<span class='bad'>⚠ Sin dividir, casi toda la atención va a <b>un solo título</b> y el gradiente se va apagando (" + n(a.gr, 3) + " frente a " + n(b.gr, 3) + " dividiendo): el modelo cada vez aprende menos a mirar a otro sitio.</span>"
                              : "Sin dividir, con d_k pequeño todavía reparte. Sube el tamaño y mira qué pasa.")));
  }
  newSample(); update();
});
