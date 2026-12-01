/* Experimento: sesgo y varianza medidos de verdad. Se entrena el mismo modelo con 30 conjuntos de datos distintos. */
Lab.register("curso1/c1m3-sesgo-varianza", function (root, api) {
  var D = api.d, M = api.math;
  var N = 25, noise = 0.25, deg = 3, R = 30, MAXD = 10, G = 81, grid = [], preds, stats;
  function f(x) { return 0.8 * Math.sin(2.4 * x) + 0.25 * x; }
  var i;
  for (i = 0; i < G; i++) grid.push(-1 + 2 * i / (G - 1));

  function compute() {
    var d, r, g, xs, ys, c, k;
    preds = []; stats = [];
    for (d = 1; d <= MAXD; d++) preds.push([]);
    for (r = 0; r < R; r++) {
      var rg = api.rng(1000 + r * 17);
      xs = []; ys = [];
      for (k = 0; k < N; k++) { var x = rg.range(-1, 1); xs.push(x); ys.push(f(x) + rg.normal(0, noise)); }
      for (d = 1; d <= MAXD; d++) { c = M.polyfit(xs, ys, d, 1e-7); preds[d - 1].push(grid.map(function (x) { return M.polyval(c, x); })); }
    }
    for (d = 1; d <= MAXD; d++) {
      var mean = [], b2 = 0, va = 0;
      for (g = 0; g < G; g++) {
        var vals = preds[d - 1].map(function (p) { return p[g]; }), m = M.mean(vals);
        var vu = M.std(vals) * M.std(vals) * R / (R - 1);          /* varianza muestral (R-1) */
        mean.push(m); b2 += (m - f(grid[g])) * (m - f(grid[g])) - vu / R; va += vu;   /* se resta vu/R: la media de R ajustes también tiene su ruido */
      }
      stats.push({ d: d, mean: mean, b2: Math.max(0, b2 / G), va: va / G });
    }
  }

  var ui = api.controls(root);
  ui.slider({ label: "1 · Complejidad (grado del polinomio)", min: 1, max: MAXD, step: 1, value: deg, onInput: function (v) { deg = v; update(); } });
  ui.slider({ label: "2 · Datos con los que aprende cada recomendador", min: 8, max: 60, step: 1, value: N, onInput: function (v) { N = v; compute(); update(); } });
  ui.slider({ label: "Ruido de los datos (σ)", min: 0.1, max: 0.5, step: 0.05, value: noise, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { noise = v; compute(); update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.7, minH: 250, label: "Treinta predicciones del número de usuarios conectados a cada hora de la noche, hechas con treinta conjuntos de datos distintos, su media y la curva real" });
  var plot = api.plot(view, { xr: [-1, 1], yr: [-1.8, 1.8], xticks: 4, yticks: 4, xlabel: "hora de la noche →", ylabel: "usuarios conectados →", pad: { l: 26, r: 20, t: 10, b: 36 }, xfmt: function (v) { return (22 + 2 * v) + " h"; }, yfmt: function () { return ""; } });
  var view2 = api.view(root, { aspect: 3.1, minH: 150, maxH: 210, label: "Sesgo al cuadrado, varianza y su suma según la complejidad del recomendador" });
  var plot2 = api.plot(view2, { xr: [1, MAXD], yr: [0, 0.3], xticks: 9, yticks: 3, xlabel: "complejidad (grado del polinomio) →", pad: { l: 42, r: 10, t: 22, b: 34 }, yfmt: function (v) { return v.toFixed(2).replace(".", ","); } });

  function draw(ctx, w, h, C) {
    plot.axes(ctx); ctx.save(); plot.clip(ctx);
    var s = stats[deg - 1], r, truth = [], mean = [], g;
    ctx.globalAlpha = 0.2;
    for (r = 0; r < R; r++) { var pts = []; for (g = 0; g < G; g++) pts.push([plot.x(grid[g]), plot.y(preds[deg - 1][r][g])]); D.path(ctx, pts, C.terracota, 1.6); }
    ctx.globalAlpha = 1;
    for (g = 0; g < G; g++) { truth.push([plot.x(grid[g]), plot.y(f(grid[g]))]); mean.push([plot.x(grid[g]), plot.y(s.mean[g])]); }
    D.path(ctx, truth, C.muted, 2, [6, 4]);
    D.path(ctx, mean, C.cobalto, 3);
    ctx.restore();
  }
  function draw2(ctx, w, h, C) {
    var best = Math.min.apply(null, stats.map(function (s) { return s.b2 + s.va; }));
    plot2.yr = [0, Math.max(0.1, Math.ceil(best * 4 * 20) / 20)]; plot2.axes(ctx);
    ctx.save(); plot2.clip(ctx);
    D.path(ctx, stats.map(function (s) { return [plot2.x(s.d), plot2.y(s.b2)]; }), C.cobalto, 2.5);
    D.path(ctx, stats.map(function (s) { return [plot2.x(s.d), plot2.y(s.va)]; }), C.terracota, 2.5);
    D.path(ctx, stats.map(function (s) { return [plot2.x(s.d), plot2.y(s.b2 + s.va)]; }), C.oliva, 3.5);
    ctx.restore();
    var bx = plot2.box;
    D.text(ctx, "— sesgo²", bx.x, 14, { size: 11, weight: 700, color: C.cobaltoInk });
    D.text(ctx, "— varianza", bx.x + bx.w / 2, 14, { size: 11, weight: 700, color: C.terracotaInk, align: "center" });
    D.text(ctx, "— suma", bx.x + bx.w, 14, { size: 11, weight: 700, color: C.olivaInk, align: "right" });
    D.line(ctx, plot2.x(deg), plot2.box.y, plot2.x(deg), plot2.box.y + plot2.box.h, C.ink, 1.3, [4, 3]);
    var t = stats[deg - 1].b2 + stats[deg - 1].va;
    if (t < plot2.yr[1]) D.circle(ctx, plot2.x(deg), plot2.y(t), 5.5, C.oliva, C.paper, 2);
  }
  function n3(v) { return v > 10 ? "más de 10 (enorme)" : v.toFixed(3).replace(".", ","); }
  function update() {
    view.redraw(); view2.redraw();
    var s = stats[deg - 1], tot = s.b2 + s.va, s2 = noise * noise, v, cls = "good", bestD = 1;
    stats.forEach(function (q) { if (q.b2 + q.va < stats[bestD - 1].b2 + stats[bestD - 1].va) bestD = q.d; });
    if (s.b2 > Math.max(0.02, 0.4 * s2) && s.b2 > s.va) { v = "⚠ Manda el sesgo: la media azul se aparta de la curva gris. El modelo es demasiado simple para esa forma (infraajuste), y entrenarlo con más datos no lo arregla."; cls = "bad"; }
    else if (s.va > Math.max(0.05, s2) && s.va > s.b2) { v = "⚠ Manda la varianza: cada recomendador dibuja una curva muy distinta según los datos que le tocaron (sobreajuste). Lo arreglan más datos o un modelo más simple."; cls = "bad"; }
    else v = "✓ Equilibrio: ni el sesgo ni la varianza dominan.";
    out.set("Con grado <b>" + deg + "</b> y <b>" + N + "</b> datos por recomendador: sesgo² = <b>" + n3(s.b2) + "</b> y varianza = <b>" + n3(s.va) + "</b>. " +
      "Su suma es el error que puedes controlar: <b>" + n3(tot) + "</b>. El más bajo con estos datos sale con grado <b>" + bestD + "</b>.<br>" +
      "<small>Al error en datos nuevos aún hay que sumarle el ruido propio de los datos (σ² = " + s2.toFixed(3).replace(".", ",") + "), que ningún modelo puede quitar.</small><br><span class='" + cls + "'>" + v + "</span>");
  }
  compute(); view.draw(draw); view2.draw(draw2); update();
});
