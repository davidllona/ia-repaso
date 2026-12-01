/* Experimento: leer curvas de aprendizaje. Se entrena de verdad (Adam) una red de una capa oculta sobre 25 puntos con ruido
   y se mide cada época la pérdida de train y la de validación (100 puntos). Con EarlyStopping se ve cuándo se pararía y
   qué diagnóstico sale de las curvas: sobreajuste, infraajuste, learning rate demasiado alto o ajuste sano. */
Lab.register("curso3/c3m7-curvas", function (root, api) {
  var D = api.d, M = api.math;
  var NMAX = 400, SIG = 0.3;
  var S = { H: 40, l2: 0, lr: 0.02, pat: 25, seed: 1, es: false };
  var L2V = [0, 0.0001, 0.0003, 0.001, 0.003, 0.01, 0.03];
  var data = null, run = null;
  function f(x) { return Math.sin(3 * x); }

  function makeData() {
    var R = api.rng(S.seed * 97 + 4), tr = [], va = [], i;
    for (i = 0; i < 25; i++) { var x = R.range(-1, 1); tr.push([x, f(x) + R.normal(0, SIG)]); }
    for (i = 0; i < 100; i++) { var z = R.range(-1, 1); va.push([z, f(z) + R.normal(0, SIG)]); }
    data = { tr: tr, va: va };
  }
  function train() {
    var R = api.rng(S.seed * 13 + 1), H = S.H, w1 = [], b1 = [], w2 = [], b2 = 0, j, i, e, p;
    for (j = 0; j < H; j++) { w1.push(R.normal(0, 2)); b1.push(R.range(-1.5, 1.5)); w2.push(R.normal(0, 0.4)); }
    var P = [w1, b1, w2], mo = [], ve = [], mb = 0, vb = 0;
    P.forEach(function () { mo.push(new Array(H).fill(0)); ve.push(new Array(H).fill(0)); });
    var tr = data.tr, va = data.va, n = tr.length, h = new Array(H), g = [new Array(H), new Array(H), new Array(H)], B1 = 0.9, B2 = 0.999;
    var LT = [], LV = [];
    function mse(set) { var s = 0; for (var q = 0; q < set.length; q++) { var yh = b2; for (var k = 0; k < H; k++) yh += w2[k] * Math.tanh(w1[k] * set[q][0] + b1[k]); s += (yh - set[q][1]) * (yh - set[q][1]); } return s / set.length; }
    for (e = 1; e <= NMAX; e++) {
      var gB = 0; for (p = 0; p < 3; p++) g[p].fill(0);
      for (i = 0; i < n; i++) {
        var yh = b2; for (j = 0; j < H; j++) { h[j] = Math.tanh(w1[j] * tr[i][0] + b1[j]); yh += w2[j] * h[j]; }
        var d = 2 * (yh - tr[i][1]) / n; gB += d;
        for (j = 0; j < H; j++) { g[2][j] += d * h[j]; var dh = d * w2[j] * (1 - h[j] * h[j]); g[0][j] += dh * tr[i][0]; g[1][j] += dh; }
      }
      for (j = 0; j < H; j++) { g[0][j] += 2 * S.l2 * w1[j]; g[2][j] += 2 * S.l2 * w2[j]; }
      var c1 = 1 - Math.pow(B1, e), c2 = 1 - Math.pow(B2, e);
      for (p = 0; p < 3; p++) for (j = 0; j < H; j++) {
        mo[p][j] = B1 * mo[p][j] + (1 - B1) * g[p][j]; ve[p][j] = B2 * ve[p][j] + (1 - B2) * g[p][j] * g[p][j];
        P[p][j] -= S.lr * (mo[p][j] / c1) / (Math.sqrt(ve[p][j] / c2) + 1e-8);
      }
      mb = B1 * mb + (1 - B1) * gB; vb = B2 * vb + (1 - B2) * gB * gB; b2 -= S.lr * (mb / c1) / (Math.sqrt(vb / c2) + 1e-8);
      var lt = mse(tr), lv = mse(va);
      if (!isFinite(lt) || lt > 50) lt = 50; if (!isFinite(lv) || lv > 50) lv = 50;
      LT.push(lt); LV.push(lv);
    }
    var best = 0, wait = 0, stop = -1;
    for (e = 0; e < NMAX; e++) {
      if (LV[e] < LV[best] - 1e-6) { best = e; wait = 0; } else wait++;
      if (wait >= S.pat && stop < 0) stop = e;
    }
    var bestAll = 0; for (e = 0; e < NMAX; e++) if (LV[e] < LV[bestAll]) bestAll = e;
    var n2 = S.es && stop >= 0 ? stop + 1 : NMAX;
    var bestS = 0; for (e = 0; e < n2; e++) if (LV[e] < LV[bestS]) bestS = e;
    var jumps = 0; for (e = 10; e < NMAX; e++) if (LT[e] > LT[e - 1] * 1.3) jumps++;
    run = { LT: LT, LV: LV, n: n2, best: bestS, stop: S.es && stop >= 0 ? stop : -1, jumps: jumps };
  }

  var ui = api.controls(root);
  ui.slider({ label: "Regularización L2 (λ): freno a los pesos grandes", min: 0, max: 6, step: 1, value: 0, fmt: function (v) { return L2V[v] === 0 ? "0" : String(L2V[v]).replace(".", ","); }, onInput: function (v) { S.l2 = L2V[v]; update(); } });
  ui.slider({ label: "Learning rate (tamaño de cada paso)", min: 0.002, max: 0.4, step: 0.002, value: S.lr, fmt: function (v) { return v.toFixed(3).replace(".", ","); }, onInput: function (v) { S.lr = v; update(); } });
  ui.slider({ label: "Neuronas ocultas (capacidad de la red)", min: 2, max: 60, step: 1, value: S.H, onInput: function (v) { S.H = v; update(); } });
  ui.slider({ label: "Paciencia de EarlyStopping (épocas sin mejorar)", min: 3, max: 80, step: 1, value: S.pat, onInput: function (v) { S.pat = v; update(); } });
  ui.toggle({ label: "Activar EarlyStopping", value: S.es, onChange: function (v) { S.es = v; update(); } });
  ui.button("Otro ruido (otra semilla)", function () { S.seed = S.seed % 9 + 1; makeData(); update(); });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.9, minH: 260, maxH: 340, label: "Pérdida de entrenamiento (25 películas) y de validación (100 películas) por época, en escala logarítmica" });
  var plot = api.plot(view, { xr: [0, NMAX], yr: [-2, 0], xticks: 4, yticks: 2, grid: true, pad: { l: 54, r: 12, t: 12, b: 36 }, xlabel: "época (vueltas a los datos)", ylabel: "error",
    yfmt: function (v) { return v === -2 ? "0,01" : v === -1 ? "0,1" : "1"; } });

  function lg(v) { return Math.log10(Math.max(v, 1e-3)); }
  view.draw(function (ctx, w, h, C) {
    plot.axes(ctx);
    if (!run) return;
    var b = plot.box, i, pts;
    ctx.save(); plot.clip(ctx);
    D.line(ctx, b.x, plot.y(lg(SIG * SIG)), b.x + b.w, plot.y(lg(SIG * SIG)), C.muted, 1.2, [4, 4]);
    [[run.LT, C.cobalto], [run.LV, C.terracota]].forEach(function (c) {
      pts = []; for (i = 0; i < run.n; i++) pts.push([plot.x(i + 1), plot.y(lg(c[0][i]))]);
      D.path(ctx, pts, c[1], 2.2);
    });
    ctx.restore();
    D.text(ctx, "suelo: ruido de los datos (0,09)", b.x + b.w - 5, plot.y(lg(SIG * SIG)) + 14, { align: "right", size: 11, color: C.muted });
    D.circle(ctx, plot.x(run.best + 1), plot.y(lg(run.LV[run.best])), 5.5, C.oliva, C.ink, 1.5);
    if (run.stop >= 0) {
      D.line(ctx, plot.x(run.stop + 1), b.y, plot.x(run.stop + 1), b.y + b.h, C.ink, 2);
      D.text(ctx, "se para", plot.x(run.stop + 1) + 4, b.y + 12, { size: 11, weight: 700, color: C.ink });
    }
  });

  function f3(v) { return v.toFixed(3).replace(".", ","); }
  function diagnose() {
    var r = run, lastT = r.LT[r.n - 1], lastV = r.LV[r.n - 1], bestV = r.LV[r.best], noise = SIG * SIG;
    if (r.jumps > 8) return "<span class='bad'>⚠ <b>Learning rate demasiado alto</b>: la curva azul sube y baja a saltos (" + r.jumps + " subidas bruscas). Los pasos son tan largos que se pasa de largo.</span>";
    if (lastT > noise && lastV > 1.4 * noise) return "<span class='bad'>⚠ <b>Infraajuste</b>: la curva azul ya no baja de la raya del ruido y la naranja acaba muy por encima. El modelo no llega a captar la forma de los datos (demasiado freno, pocas neuronas o pocas épocas).</span>";
    if (lastV > 1.25 * bestV && lastV > lastT * 1.6) return "<span class='bad'>⚠ <b>Sobreajuste</b>: la curva naranja ha subido un " + Math.round((lastV / bestV - 1) * 100) + " % desde su mínimo y queda muy por encima de la azul. La red se aprende de memoria las 25 películas y falla con las nuevas.</span>";
    return "<span class='good'>✓ <b>Ajuste sano</b>: la curva naranja termina cerca de su mínimo y cerca de la azul.</span>";
  }
  function update() {
    train();
    var r = run;
    out.set((r.stop >= 0 ? "EarlyStopping ha <b>parado en la época " + (r.stop + 1) + "</b>: llevaba " + S.pat + " épocas seguidas sin mejorar la validación, y se queda con los pesos de la mejor."
                          : "Ha entrenado las <b>" + r.n + " épocas</b> enteras" + (S.es ? " (la validación nunca dejó de mejorar " + S.pat + " épocas seguidas)." : ", sin parada automática.")) +
      "<br>La validación tocó su mínimo, <b>" + f3(r.LV[r.best]) + "</b>, en la época <b>" + (r.best + 1) + "</b> (punto verde). En la última época: entrenamiento <b>" + f3(r.LT[r.n - 1]) + "</b>, validación <b>" + f3(r.LV[r.n - 1]) + "</b>." +
      "<br>" + diagnose());
    view.redraw();
  }
  makeData(); update();
});
