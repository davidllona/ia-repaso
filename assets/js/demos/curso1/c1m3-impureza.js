/* Experimento: ¿cuándo está «revuelto» un grupo? Impureza de un nodo (Gini y entropía) según la mezcla de clases. */
Lab.register("curso1/c1m3-impureza", function (root, api) {
  var N = 20, k = 8, D = api.d;

  function gini(p) { return 1 - p * p - (1 - p) * (1 - p); }
  function ent(p) { return (p <= 0 || p >= 1) ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p); }
  function c(v, d) { return (Math.abs(v) < 5e-4 ? 0 : v).toFixed(d).replace(".", ","); }

  var ui = api.controls(root);
  var sK = ui.slider({ label: "1 · Clientes que cancelan", min: 0, max: N, step: 1, value: k, onInput: function (v) { k = v; update(); } });
  ui.slider({ label: "2 · Clientes en el grupo", min: 4, max: 40, step: 2, value: N, onInput: function (v) {
    N = v; k = Math.min(k, N); sK.input.max = N; sK.set(k, true); update(); } });
  var out = api.readout(root);
  var vDots = api.view(root, { aspect: 5.5, minH: 64, maxH: 120, label: "Clientes del grupo: los que cancelan en naranja y los que se quedan en azul" });
  var vCurve = api.view(root, { aspect: 1.9, minH: 230, label: "Curvas de Gini y de entropía según el porcentaje de clientes que cancelan" });
  var plot = api.plot(vCurve, { xr: [0, 1], yr: [0, 1], xticks: 4, yticks: 4, xlabel: "% del grupo que cancela →",
    ylabel: "impureza (desorden)", pad: { l: 46, r: 14, t: 16, b: 38 }, xfmt: function (v) { return Math.round(v * 100) + "%"; }, yfmt: function (v) { return c(v, 2); } });

  vDots.draw(function (ctx, w, h, C) {
    var perRow = Math.min(N, 20), rows = Math.ceil(N / perRow);
    var r = Math.max(4, Math.min(11, (w - 24) / (perRow * 2.5), (h - 10) / (rows * 2.5)));
    var gap = r * 2.5, x0 = w / 2 - (perRow - 1) * gap / 2, y0 = h / 2 - (rows - 1) * gap / 2;
    for (var i = 0; i < N; i++) {
      var cx = x0 + (i % perRow) * gap, cy = y0 + Math.floor(i / perRow) * gap;
      D.circle(ctx, cx, cy, r, i < k ? C.terracota : C.cobalto, C.paper, 1.5);
    }
  });

  vCurve.draw(function (ctx, w, h, C) {
    plot.axes(ctx);
    var i, g = [], e = [], p = k / N, b = plot.box;
    for (i = 0; i <= 100; i++) { var q = i / 100; g.push([plot.x(q), plot.y(gini(q))]); e.push([plot.x(q), plot.y(ent(q))]); }
    D.path(ctx, e, C.muted, 2, [6, 4]);
    D.path(ctx, g, C.oliva, 3);
    D.line(ctx, plot.x(p), b.y, plot.x(p), b.y + b.h, C.ink, 1.2, [4, 3]);
    D.circle(ctx, plot.x(p), plot.y(ent(p)), 6, C.muted, C.paper, 2);
    D.circle(ctx, plot.x(p), plot.y(gini(p)), 6, C.oliva, C.paper, 2);
    D.text(ctx, "entropía", plot.x(0.5), plot.y(1) + 14, { size: 11, align: "center", color: C.muted, weight: 600 });
    D.text(ctx, "Gini", plot.x(0.5), plot.y(0.5) - 8, { size: 11, align: "center", color: C.olivaInk, weight: 700 });
    D.text(ctx, "tú estás aquí", plot.x(p) + (p > 0.75 ? -6 : 6), b.y + b.h - 8, { size: 11, align: p > 0.75 ? "right" : "left", color: C.ink });
  });

  function update() {
    var p = k / N, q = 1 - p;
    vDots.redraw(); vCurve.redraw();
    var pure = (k === 0 || k === N), half = Math.abs(p - 0.5) < 1e-9;
    var txt = "El grupo tiene <b>" + N + "</b> clientes: <b>" + k + "</b> cancelan y <b>" + (N - k) + "</b> se quedan, o sea, cancela un <b>" + Math.round(p * 100) + " %</b>.<br>" +
      "Gini = 1 − " + c(p, 2) + "² − " + c(q, 2) + "² = <b>" + c(gini(p), 3) + "</b> (su máximo es 0,5) · entropía = <b>" + c(ent(p), 3) + "</b> (su máximo es 1).<br>";
    if (pure) txt += "<span class='good'>✓ Grupo puro: todos hacen lo mismo, así que el desorden es 0. Aquí el árbol ya no necesita preguntar nada más.</span>";
    else if (half) txt += "<span class='bad'>⚠ Mitad y mitad: es el grupo más revuelto posible (Gini 0,5 y entropía 1). Si tuvieras que adivinar, acertarías como tirando una moneda.</span>";
    else txt += "Cuanto más cerca del 0 % o del 100 %, más puro el grupo; cuanto más cerca del 50 %, más revuelto.";
    out.set(txt);
  }
  update();
});
