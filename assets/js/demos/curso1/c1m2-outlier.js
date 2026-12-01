/* Experimento: un outlier arrastra la recta OLS (error al cuadrado) mucho más que la recta MAE (error absoluto). */
Lab.register("curso1/c1m2-outlier", function (root, api) {
  var M = api.math, r = api.rng(12), base = [], i;
  for (i = 0; i < 10; i++) {
    var x = Math.round((1.2 + i * 0.45 + r.range(-0.15, 0.15)) * 10) / 10;
    base.push({ x: x, y: Math.round(115 + 34 * x + r.normal(0, 14)) });
  }
  var out0 = { x: 5.0, y: 285 }, o = { x: out0.x, y: out0.y }, withO = true;

  var ui = api.controls(root), out = api.readout(root);
  var sy = ui.slider({ label: "Horas vistas de la película extra (miles de horas)", min: 0, max: 400, step: 1, value: o.y, fmt: function (v) { return v.toFixed(0); }, onInput: function (v) { o.y = v; update(); } });
  var sx = ui.slider({ label: "Presupuesto de la película extra", min: 0.5, max: 5.8, step: 0.1, value: o.x, fmt: function (v) { return (v * 10).toFixed(0) + " M€"; }, onInput: function (v) { o.x = v; update(); } });
  ui.toggle({ label: "2 · Incluir la película extra", value: true, onChange: function (v) { withO = v; update(); } });
  ui.button("1 · Colocarla como un fracaso de taquilla", function () { o.x = 5.0; o.y = 60; sx.set(5.0, true); sy.set(60, true); update(); }, "warm");
  var view = api.view(root, { aspect: 1.6, minH: 290, drag: true, label: "Diez películas y una película extra que puedes arrastrar; dos rectas: la de mínimos cuadrados y la de error absoluto" });
  var plot = api.plot(view, { xr: [0, 6], yr: [0, 400], xticks: 6, yticks: 8, xlabel: "Presupuesto (decenas de millones de €)", ylabel: "Horas vistas (miles)", pad: { l: 52, r: 14, t: 12, b: 40 } });

  function all() { return withO ? base.concat([o]) : base; }
  function olsFit(P) { return M.linreg(P.map(function (p) { return p.x; }), P.map(function (p) { return p.y; })); }
  // Recta de mínimo error absoluto: el óptimo pasa siempre por dos puntos, así que probamos todas las parejas.
  function ladFit(P) {
    var best = null, a, b;
    for (a = 0; a < P.length; a++) for (b = a + 1; b < P.length; b++) {
      if (Math.abs(P[a].x - P[b].x) < 1e-9) continue;
      var m = (P[b].y - P[a].y) / (P[b].x - P[a].x), c = P[a].y - m * P[a].x, s = 0;
      P.forEach(function (p) { s += Math.abs(p.y - (c + m * p.x)); });
      if (!best || s < best.s) best = { m: m, b: c, s: s };
    }
    return best;
  }
  function draw(ctx, w, h, C) {
    var D = api.d, P = all(), f1 = olsFit(P), f2 = ladFit(P), f0 = olsFit(base);
    plot.axes(ctx); ctx.save(); plot.clip(ctx);
    if (withO) D.line(ctx, plot.x(0), plot.y(f0.b), plot.x(6), plot.y(f0.b + f0.m * 6), C.oliva, 2, [6, 5]);
    D.line(ctx, plot.x(0), plot.y(f2.b), plot.x(6), plot.y(f2.b + f2.m * 6), C.cobalto, 3);
    D.line(ctx, plot.x(0), plot.y(f1.b), plot.x(6), plot.y(f1.b + f1.m * 6), C.terracota, 3);
    base.forEach(function (p) { D.circle(ctx, plot.x(p.x), plot.y(p.y), 5, C.ink, C.paper, 1.5); });
    if (withO) { D.circle(ctx, plot.x(o.x), plot.y(o.y), 9, C.marker, C.ink, 2.5); }
    ctx.restore();
  }
  function update() {
    view.redraw();
    var P = all(), f1 = olsFit(P), f2 = ladFit(P), f0 = olsFit(base), g0 = ladFit(base);
    var c = function (v) { return v.toFixed(1).replace(".", ","); };
    if (!withO) { out.set("Sin la película extra, las dos rectas se parecen: la naranja (OLS) sube <b>" + c(f0.m) + "</b> mil horas por cada 10 M€ y la azul (MAE), <b>" + c(g0.m) + "</b>."); return; }
    var sse = 0, e1 = o.y - (f1.b + f1.m * o.x);
    P.forEach(function (p) { var e = p.y - (f1.b + f1.m * p.x); sse += e * e; });
    var dO = Math.abs(f1.m - f0.m), dM = Math.abs(f2.m - g0.m);
    out.set("Pendiente (miles de horas por cada 10 M€): la recta naranja (OLS) pasa de <b>" + c(f0.m) + "</b> sin la película extra a <b>" + c(f1.m) + "</b> con ella (cambia <b>" + c(dO) + "</b>). " +
      "La azul (MAE) pasa de " + c(g0.m) + " a <b>" + c(f2.m) + "</b> (cambia <b>" + c(dM) + "</b>).<br>" +
      (dO > 3 ? "<span class='bad'>⚠ Esa sola película pone el <b>" + (100 * e1 * e1 / sse).toFixed(0) + " %</b> de todo el error al cuadrado de OLS: por eso la recta naranja se dobla hacia ella.</span>"
              : "<span class='good'>✓ La película extra está cerca de las demás: no arrastra a ninguna recta.</span>"));
  }
  function grab(px, py) {
    if (!withO) return;
    if (!plot.inside(px, py)) return;
    o.x = M.clamp(Math.round(plot.ix(px) * 10) / 10, 0.5, 5.8); o.y = M.clamp(Math.round(plot.iy(py)), 0, 400);
    sx.set(o.x, true); sy.set(o.y, true); update();
  }
  view.pointer({ down: grab, drag: grab });
  view.draw(draw); update();
});
