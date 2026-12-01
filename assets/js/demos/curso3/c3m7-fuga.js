/* Experimento: fuga de datos al ELEGIR VARIABLES antes de repartir. Se generan filas (películas) de ruido puro (sin ninguna señal),
   se eligen las k columnas más correlacionadas con la etiqueta y se mide el acierto en un test. Si la elección usa
   también las filas del test (fuga) el acierto sale muy por encima del azar; si usa solo el train, sale el 50 % honesto.
   Todo se calcula de verdad, con 30 repeticiones por configuración. */
Lab.register("curso3/c3m7-fuga", function (root, api) {
  var D = api.d, REP = 30;
  var S = { n: 60, p: 300, k: 10, seed: 1 };
  var res = null;

  function corrAll(X, y, rows) {            // correlación de cada columna con y, usando solo las filas "rows"
    var p = X[0].length, m = rows.length, my = 0, i, j, out = new Array(p);
    for (i = 0; i < m; i++) my += y[rows[i]]; my /= m;
    var sy = 0; for (i = 0; i < m; i++) sy += (y[rows[i]] - my) * (y[rows[i]] - my);
    for (j = 0; j < p; j++) {
      var mx = 0, sxy = 0, sxx = 0;
      for (i = 0; i < m; i++) mx += X[rows[i]][j]; mx /= m;
      for (i = 0; i < m; i++) { var dx = X[rows[i]][j] - mx; sxy += dx * (y[rows[i]] - my); sxx += dx * dx; }
      out[j] = sxx > 0 && sy > 0 ? sxy / Math.sqrt(sxx * sy) : 0;
    }
    return out;
  }
  function topK(c, k) {
    var idx = c.map(function (_, j) { return j; });
    idx.sort(function (a, b) { return Math.abs(c[b]) - Math.abs(c[a]); });
    return idx.slice(0, k);
  }
  function accuracy(X, y, sel, signs, rows) {
    var ok = 0, i, t;
    for (i = 0; i < rows.length; i++) {
      var s = 0; for (t = 0; t < sel.length; t++) s += signs[sel[t]] * X[rows[i]][sel[t]];
      if ((s >= 0 ? 1 : -1) === y[rows[i]]) ok++;
    }
    return ok / rows.length;
  }
  function compute() {
    var R = api.rng(S.seed * 7919 + 11), leak = [], fair = [], rep, i, j;
    for (rep = 0; rep < REP; rep++) {
      var X = [], y = [];
      for (i = 0; i < S.n; i++) { var row = []; for (j = 0; j < S.p; j++) row.push(R.normal(0, 1)); X.push(row); y.push(R.next() < 0.5 ? -1 : 1); }
      var idx = R.shuffle(X.map(function (_, q) { return q; }));
      var ntr = Math.round(S.n * 0.7), tr = idx.slice(0, ntr), te = idx.slice(ntr), all = idx;
      var cTr = corrAll(X, y, tr), cAll = corrAll(X, y, all);
      var signs = cTr.map(function (c) { return c >= 0 ? 1 : -1; });
      leak.push(accuracy(X, y, topK(cAll, S.k), signs, te));
      fair.push(accuracy(X, y, topK(cTr, S.k), signs, te));
    }
    res = { leak: leak, fair: fair, mLeak: api.math.mean(leak), mFair: api.math.mean(fair) };
  }

  var ui = api.controls(root);
  ui.slider({ label: "1 · Columnas de ruido por película", min: 20, max: 500, step: 20, value: S.p, onInput: function (v) { S.p = v; update(); } });
  ui.slider({ label: "2 · Películas en la tabla", min: 30, max: 200, step: 10, value: S.n, onInput: function (v) { S.n = v; update(); } });
  ui.slider({ label: "Columnas que se quedan (las más parecidas a la etiqueta)", min: 1, max: 30, step: 1, value: S.k, onInput: function (v) { S.k = v; update(); } });
  ui.button("Otro sorteo de datos", function () { S.seed = S.seed % 9 + 1; update(); });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.9, minH: 260, maxH: 330, label: "Acierto al predecir si le gusta una película, con la selección de columnas hecha antes o después del reparto, 30 repeticiones" });
  var plot = api.plot(view, { xr: [0, 3], yr: [0.3, 1], xticks: 3, yticks: 7, grid: true, pad: { l: 54, r: 12, t: 12, b: 50 },
    xfmt: function () { return ""; }, yfmt: function (v) { return Math.round(v * 100) + "%"; }, ylabel: "acierto en el test" });

  function draw(ctx, w, h, C) {
    plot.axes(ctx);
    if (!res) return;
    var b = plot.box, cols = [[1, res.leak, res.mLeak, C.terracota, "elige mirando", "TODAS las filas"], [2, res.fair, res.mFair, C.cobalto, "elige mirando", "solo el train"]];
    D.line(ctx, b.x, plot.y(0.5), b.x + b.w, plot.y(0.5), C.muted, 1.5, [5, 4]);
    D.text(ctx, "azar (50 %)", b.x + 4, plot.y(0.5) - 5, { size: 11, color: C.muted });
    cols.forEach(function (c) {
      var cx = plot.x(c[0]), bw = Math.min(70, b.w / 3 * 0.55);
      var y0 = plot.y(0.3), y1 = plot.y(Math.max(0.3, c[2]));
      D.rect(ctx, cx - bw / 2, y1, bw, y0 - y1, c[3] + "55", c[3], 1.5);
      c[1].forEach(function (v, i) {
        var jx = ((i * 0.61803) % 1 - 0.5) * bw * 0.9;
        D.circle(ctx, cx + jx, plot.y(Math.max(0.3, v)), 2.6, c[3], C.paper, 0.8);
      });
      D.line(ctx, cx - bw / 2 - 4, y1, cx + bw / 2 + 4, y1, C.ink, 2.4);
      D.text(ctx, Math.round(c[2] * 100) + " %", cx, y0 - 8, { align: "center", size: 13, weight: 700, color: C.ink });
      D.text(ctx, c[4], cx, b.y + b.h + 16, { align: "center", size: 11, color: C.ink2 });
      D.text(ctx, c[5], cx, b.y + b.h + 31, { align: "center", size: 11.5, weight: 700, color: c[3] });
    });
  }
  view.draw(draw);

  function update() {
    compute();
    var pc = function (v) { return (v * 100).toFixed(1).replace(".", ","); };
    out.set("La tabla tiene <b>" + S.n + " películas</b> y <b>" + S.p + " columnas de números al azar</b>: ninguna dice nada de verdad sobre si gustó. Se quedan las <b>" + S.k + "</b> que más se parecen a la etiqueta y se predice el test (media de " + REP + " sorteos)." +
      "<br>Eligiendo con <b>todas las filas</b> (test incluido): <span class='bad'><b>" + pc(res.mLeak) + " %</b> de acierto</span>." +
      "<br>Eligiendo <b>solo con el train</b>: <span class='good'><b>" + pc(res.mFair) + " %</b>, lo mismo que tirar una moneda</span>." +
      "<br>" + (res.mLeak - res.mFair > 0.05 ? "<span class='bad'>⚠ Son <b>" + pc(res.mLeak - res.mFair) + " puntos</b> de acierto falsos: el selector ya había visto las respuestas del test.</span>"
                                             : "<span class='good'>✓ Aquí la fuga apenas se nota (" + pc(res.mLeak - res.mFair) + " puntos).</span>"));
    view.redraw();
  }
  update();
});
