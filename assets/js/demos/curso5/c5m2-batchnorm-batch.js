/* Experimento: BatchNorm1d con DOS características, como nn.BatchNorm1d(2). En entrenamiento normaliza con la media y la varianza (sesgada, ÷N)
   del lote y actualiza running_mean y running_var (momentum 0,1; varianza sin sesgo ÷(N−1)). En evaluación usa los valores acumulados. */
Lab.register("curso5/c5m2-batchnorm-batch", function (root, api) {
  var D = api.d, C0 = api.colors(), EPS = 1e-5;
  var S = { n: 16, mu1: 4, sd1: 3, gamma: 1, beta: 0, batches: 0, rm: [0, 0], rv: [1, 1], batch: null, seed: 3 };
  var R = api.rng(S.seed);
  var MU2 = -2, SD2 = 0.7;

  function newBatch() {
    var xs = [], i;
    for (i = 0; i < S.n; i++) { var a = R.normal(0, 1), b = R.normal(0, 1); xs.push([S.mu1 + S.sd1 * a, MU2 + SD2 * (0.6 * a + 0.8 * b)]); }
    var m = [0, 0], v = [0, 0], j;
    for (j = 0; j < 2; j++) { for (i = 0; i < S.n; i++) m[j] += xs[i][j]; m[j] /= S.n; for (i = 0; i < S.n; i++) v[j] += (xs[i][j] - m[j]) * (xs[i][j] - m[j]); v[j] /= S.n; }
    for (j = 0; j < 2; j++) { S.rm[j] = 0.9 * S.rm[j] + 0.1 * m[j]; S.rv[j] = 0.9 * S.rv[j] + 0.1 * v[j] * S.n / Math.max(1, S.n - 1); }
    S.batches++; S.batch = { xs: xs, m: m, v: v };
  }
  function reset() { R = api.rng(S.seed); S.batches = 0; S.rm = [0, 0]; S.rv = [1, 1]; newBatch(); }
  function trainOut(x) { var b = S.batch; return [0, 1].map(function (j) { return S.gamma * (x[j] - b.m[j]) / Math.sqrt(b.v[j] + EPS) + S.beta; }); }
  function evalOut(x) { return [0, 1].map(function (j) { return S.gamma * (x[j] - S.rm[j]) / Math.sqrt(S.rv[j] + EPS) + S.beta; }); }

  var ui = api.controls(root), out = api.readout(root);
  ui.slider({ label: "Tamaño del lote (películas)", min: 2, max: 64, step: 1, value: S.n, onInput: function (v) { S.n = v; reset(); update(); } });
  ui.slider({ label: "Nota media del crítico 1", min: -4, max: 10, step: 0.5, value: S.mu1, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.mu1 = v; reset(); update(); } });
  ui.slider({ label: "Dispersión de las notas del crítico 1", min: 0.5, max: 5, step: 0.5, value: S.sd1, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.sd1 = v; reset(); update(); } });
  ui.slider({ label: "γ: dispersión de la salida", min: 0.2, max: 3, step: 0.1, value: S.gamma, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.gamma = v; update(); } });
  ui.slider({ label: "β: centro de la salida", min: -2, max: 2, step: 0.1, value: S.beta, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.beta = v; update(); } });
  ui.button("Procesar un lote nuevo", function () { newBatch(); update(); }, "primary");
  ui.button("Procesar 20 lotes", function () { for (var i = 0; i < 20; i++) newBatch(); update(); });
  ui.button("Reiniciar la capa", function () { S.seed++; reset(); update(); });
  var row = api.el("div", { class: "lab-row" }), colA = api.el("div"), colB = api.el("div");
  row.appendChild(colA); row.appendChild(colB); root.appendChild(row);
  var vA = api.view(colA, { aspect: 1.15, minH: 230, maxH: 340, label: "Las notas de dos críticos a las películas del lote antes de BatchNorm" });
  var pA = api.plot(vA, { xr: [-8, 16], yr: [-6, 3], xticks: 4, yticks: 3, pad: { l: 30, r: 8, t: 20, b: 24 }, xfmt: function (v) { return Math.round(v); }, yfmt: function (v) { return Math.round(v); } });
  var vB = api.view(colB, { aspect: 1.15, minH: 230, maxH: 340, label: "El mismo lote después de BatchNorm en modo entrenamiento y en modo evaluación" });
  var pB = api.plot(vB, { xr: [-4, 4], yr: [-4, 4], xticks: 4, yticks: 4, pad: { l: 30, r: 8, t: 20, b: 24 }, xfmt: function (v) { return Math.round(v); }, yfmt: function (v) { return Math.round(v); } });

  function drawA(ctx, w, h, C) {
    pA.axes(ctx); ctx.save(); pA.clip(ctx);
    S.batch.xs.forEach(function (x) { D.circle(ctx, pA.x(x[0]), pA.y(x[1]), 3.8, C.cobalto, C.paper, 1); });
    var b = S.batch; D.line(ctx, pA.x(b.m[0]), pA.box.y, pA.x(b.m[0]), pA.box.y + pA.box.h, C.cobaltoInk, 1.2, [4, 3]); D.line(ctx, pA.box.x, pA.y(b.m[1]), pA.box.x + pA.box.w, pA.y(b.m[1]), C.cobaltoInk, 1.2, [4, 3]);
    ctx.restore(); D.text(ctx, "antes: crítico 1 (→) y crítico 2 (↑)", pA.box.x + 2, 13, { size: 11, color: C.ink2, weight: 600 });
  }
  function drawB(ctx, w, h, C) {
    pB.axes(ctx); ctx.save(); pB.clip(ctx);
    S.batch.xs.forEach(function (x) { var e = evalOut(x); D.circle(ctx, pB.x(e[0]), pB.y(e[1]), 4, null, C.terracota, 1.6); });
    S.batch.xs.forEach(function (x) { var t = trainOut(x); D.circle(ctx, pB.x(t[0]), pB.y(t[1]), 3.4, C.cobalto, C.paper, 1); });
    ctx.restore(); D.text(ctx, "después: ● entrenar · ○ evaluar", pB.box.x + 2, 13, { size: 11, color: C.ink2, weight: 600 });
  }
  reset();
  vA.draw(drawA); vB.draw(drawB);
  function f2(v) { return (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace("-", "−"); }
  function update() {
    var b = S.batch, t = b.xs.map(trainOut), m = [0, 0], sd = [0, 0], j, i;
    for (j = 0; j < 2; j++) { t.forEach(function (o) { m[j] += o[j]; }); m[j] /= t.length; t.forEach(function (o) { sd[j] += (o[j] - m[j]) * (o[j] - m[j]); }); sd[j] = Math.sqrt(sd[j] / t.length); }
    var x0 = b.xs[0], to = trainOut(x0), eo = evalOut(x0);
    function par(a) { return "(" + f2(a[0]).replace(".", ",") + "; " + f2(a[1]).replace(".", ",") + ")"; }
    var txt = "Lotes procesados: <b>" + S.batches + "</b>, de " + S.n + " películas cada uno." +
      "<br><b>Entrenando</b> (puntos azules): BatchNorm usa la media y la dispersión de <b>este lote</b>. La salida queda centrada en <b>" + par(m) + "</b> = β y con dispersión <b>" + par(sd) + "</b> ≈ γ, sean cuales sean las notas de entrada." +
      "<br><b>Evaluando</b> (aros naranjas): no hay lote fiable, así que usa la media que ha ido acumulando (running_mean). Va por <b>" + par(S.rm) + "</b>; la media real de los críticos es (" + S.mu1.toFixed(1).replace(".", ",").replace("-", "−") + "; " + MU2.toFixed(1).replace(".", ",").replace("-", "−") + ").";
    if (S.batches < 30) txt += "<br><span class='bad'>⚠ Esa media acumulada arranca en 0 y aprende despacio (un 10 % por lote): los aros aún salen desplazados. Pulsa <b>Procesar 20 lotes</b>.</span>";
    else txt += "<br><span class='good'>✓ Tras " + S.batches + " lotes la media acumulada ya se parece a la real: los aros caen junto a los puntos azules.</span>";
    if (S.n < 8) txt += "<br><span class='bad'>⚠ Con lotes de " + S.n + " películas, la media de cada lote es muy ruidosa: cada lote se normaliza distinto.</span>";
    out.set(txt);
    vA.redraw(); vB.redraw();
  }
  reset(); update();
});
