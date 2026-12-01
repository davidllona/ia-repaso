/* Experimento: el argumento training. Dropout y BatchNormalization se comportan distinto al entrenar y al predecir.
   Dropout: apaga unidades al azar y reescala por 1/(1−p) solo con training=True.
   BatchNorm: con training=True normaliza con la media y varianza del LOTE y actualiza sus medias móviles; con training=False usa las medias móviles. */
Lab.register("curso3/c3m1-training", function (root, api) {
  var D = api.d, M = api.math;
  var S = { layer: "drop", train: true, p: 0.5, seed: 1, mom: 0.9, mm: 0, mv: 1, calls: 0, batch: null, outBN: null };
  var HVAL = [1.2, 0.8, 1.6, 0.5, 1.0, 1.9, 0.7, 1.4, 0.9, 1.1];
  var ui = api.controls(root);
  ui.segmented({ label: "1 · Capa", value: "drop", options: [["drop", "Dropout"], ["bn", "BatchNormalization"]], onChange: function (v) { S.layer = v; if (v === "bn" && !S.batch) newBatch(); update(); } });
  ui.segmented({ label: "2 · training =", value: true, options: [[true, "True (entrenando)"], [false, "False (prediciendo)"]], onChange: function (v) { S.train = v; if (S.layer === "bn") apply(); update(); } });
  function pulsa(seg, k) { ui.el.querySelectorAll(".seg")[seg].querySelectorAll("button").forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === k)); }); }
  ui.button("Dropout: otra máscara", function () { S.layer = "drop"; pulsa(0, 0); S.seed++; update(); }, "primary");
  ui.button("BatchNorm: entrenar con un lote nuevo", function () { S.layer = "bn"; S.train = true; pulsa(0, 1); pulsa(1, 0); newBatch(); apply(); update(); }, "primary");
  ui.button("Reiniciar medias móviles", function () { S.mm = 0; S.mv = 1; S.calls = 0; newBatch(); S.outBN = null; update(); }, "warm");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.2, minH: 240, maxH: 320, label: "Activaciones antes y después de la capa, según el valor de training" });
  var ui2 = api.controls(root);
  ui2.slider({ label: "Dropout: fracción que se apaga (p)", min: 0.1, max: 0.8, step: 0.05, value: S.p, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { S.p = v; update(); } });
  ui2.slider({ label: "BatchNorm: momentum (cuánto pesa lo ya guardado)", min: 0.5, max: 0.99, step: 0.01, value: S.mom, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { S.mom = v; } });

  function mask() { var r = api.rng(S.seed * 101), m = []; for (var i = 0; i < 10; i++) m.push(r.next() >= S.p); return m; }
  function newBatch() { var r = api.rng(900 + S.calls * 13 + S.seed), b = []; for (var i = 0; i < 6; i++) b.push(r.normal(5, 2)); S.batch = b; S.outBN = null; }
  function apply() {
    if (!S.batch) newBatch();
    var b = S.batch, mu = M.mean(b), va = M.std(b) * M.std(b), eps = 1e-3;
    if (S.train) { S.outBN = b.map(function (v) { return (v - mu) / Math.sqrt(va + eps); }); S.mm = S.mom * S.mm + (1 - S.mom) * mu; S.mv = S.mom * S.mv + (1 - S.mom) * va; S.calls++; S.used = "lote"; S.lastMu = mu; S.lastVa = va; }
    else { S.outBN = b.map(function (v) { return (v - S.mm) / Math.sqrt(S.mv + eps); }); S.used = "móviles"; S.lastMu = mu; S.lastVa = va; }
  }
  function f2(v) { return (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace("-", "−").replace(".", ","); }

  function draw(ctx, w, h, C) {
    if (S.layer === "drop") {
      var m = mask(), n = 10, pad = 30, bw = (w - pad - 12) / n, y0 = h - 40, sc = (h - 90) / 2.6, i;
      D.text(ctx, w < 480 ? "gris: entra · color: sale (training=" + (S.train ? "True)" : "False)") : "lo que entra (gris) y lo que sale de Dropout(" + S.p.toFixed(2) + ") con training=" + (S.train ? "True" : "False"), w / 2, 16, { align: "center", size: w < 480 ? 11 : 11.5, weight: 600, color: C.ink2 });
      D.line(ctx, pad, y0, w - 8, y0, C.ink, 1.4);
      for (i = 0; i < n; i++) {
        var x = pad + i * bw, hv = HVAL[i], ov = S.train ? (m[i] ? hv / (1 - S.p) : 0) : hv;
        D.rect(ctx, x + 2, y0 - hv * sc, bw * 0.4 - 1, hv * sc, C.line, C.muted, 1);
        if (ov > 0) D.rect(ctx, x + bw * 0.45, y0 - Math.min(ov, 2.6) * sc, bw * 0.45, Math.min(ov, 2.6) * sc, S.train ? C.terracotaWash : C.olivaWash, S.train ? C.terracota : C.oliva, 1.5);
        else D.text(ctx, "✕", x + bw * 0.67, y0 - 6, { align: "center", size: 13, weight: 700, color: C.terracotaInk });
        D.text(ctx, String(i + 1), x + bw / 2, y0 + 14, { align: "center", size: 11, color: C.muted, mono: true });
        if (ov > 0 && S.train && bw > 24) D.text(ctx, ov.toFixed(1), x + bw * 0.67, y0 - Math.min(ov, 2.6) * sc - 4, { align: "center", size: 11, mono: true, color: C.ink2 });
      }
      D.text(ctx, "unidad (crítico) →", w - 8, y0 + 28, { align: "right", size: 11, color: C.muted });
    } else {
      if (!S.outBN) { apply(); }
      var b = S.batch, o = S.outBN, lo = -3, hi = 10, px = 30, pw = w - px - 14;
      function X(v) { return px + (M.clamp(v, lo, hi) - lo) / (hi - lo) * pw; }
      D.text(ctx, (w < 480 ? "entra (arriba) · sale (abajo) · training=" : "6 usuarios: capítulos vistos (arriba) y salida de BatchNorm (abajo), training=") + (S.train ? "True" : "False"), w / 2, 16, { align: "center", size: w < 480 ? 11 : 11.5, weight: 600, color: C.ink2 });
      var ya = h * 0.36, yb = h * 0.74;
      [[ya, "entrada"], [yb, "salida"]].forEach(function (r) { D.line(ctx, px, r[0], px + pw, r[0], C.ink, 1.2); });
      var k; for (k = lo; k <= hi; k += 1) { var tx = X(k); D.line(ctx, tx, ya - 3, tx, ya + 3, C.muted, 1); D.line(ctx, tx, yb - 3, tx, yb + 3, C.muted, 1); if (k % 2 === 0) { D.text(ctx, String(k), tx, ya + 16, { align: "center", size: 11, color: C.muted, mono: true }); D.text(ctx, String(k), tx, yb + 16, { align: "center", size: 11, color: C.muted, mono: true }); } }
      b.forEach(function (v) { D.circle(ctx, X(v), ya, 5.5, C.cobaltoWash, C.cobalto, 2); });
      o.forEach(function (v) { D.circle(ctx, X(v), yb, 5.5, C.terracotaWash, C.terracota, 2); });
      D.line(ctx, X(M.mean(b)), ya - 12, X(M.mean(b)), ya - 4, C.cobalto, 2.5); D.text(ctx, "media " + f2(M.mean(b)), X(M.mean(b)), ya - 15, { align: "center", size: 11, color: C.cobaltoInk, weight: 600 });
      D.line(ctx, X(M.mean(o)), yb - 12, X(M.mean(o)), yb - 4, C.terracota, 2.5); D.text(ctx, "media " + f2(M.mean(o)), X(M.mean(o)), yb - 15, { align: "center", size: 11, color: C.terracotaInk, weight: 600 });
    }
  }
  function update() {
    var s;
    if (S.layer === "drop") {
      var m = mask(), i, kept = 0, sumIn = 0, sumOut = 0;
      for (i = 0; i < 10; i++) { sumIn += HVAL[i]; if (m[i]) kept++; }
      var avg = 0, N = 2000, r = api.rng(1234);
      for (var q = 0; q < N; q++) { var t = 0; for (i = 0; i < 10; i++) if (r.next() >= S.p) t += HVAL[i] / (1 - S.p); avg += t / N; }
      for (i = 0; i < 10; i++) sumOut += S.train ? (m[i] ? HVAL[i] / (1 - S.p) : 0) : HVAL[i];
      s = S.train ? "<b>Entrenando (training=True):</b> Dropout apaga al azar <b>" + (10 - kept) + " de 10</b> unidades (✕) y multiplica las que quedan por 1 ÷ (1 − " + f2(S.p) + ") = <b>" + f2(1 / (1 - S.p)) + "</b>.<br>" +
          "¿Por qué agrandar? Para que el total no baje: entra " + f2(sumIn) + ", sale " + f2(sumOut) + " con esta máscara, y <b>" + f2(avg) + "</b> de media con 2000 máscaras distintas: lo mismo que entra."
        : "<b>Prediciendo (training=False):</b> Dropout <b>no hace nada</b>: sale exactamente lo que entra (total " + f2(sumIn) + "). <span class='good'>✓ Así la predicción no cambia cada vez que la pides.</span>";
    } else {
      if (!S.outBN) apply();
      var b = S.batch, o = S.outBN, ok = Math.abs(S.mm - 5) < 0.7 && Math.abs(S.mv - 4) < 1.2;
      s = (S.train ? "<b>Entrenando (training=True):</b> BatchNorm centra el lote con <b>su propia</b> media (" + f2(M.mean(b)) + ") y varianza (" + f2(M.std(b) * M.std(b)) + "), así que la salida queda con media <b>" + f2(M.mean(o)) + "</b>. " +
            "De paso actualiza lo que guarda para predecir: nueva = " + f2(S.mom) + " × vieja + " + f2(1 - S.mom) + " × la del lote."
          : "<b>Prediciendo (training=False):</b> BatchNorm <b>no</b> usa el lote: usa lo que tiene guardado (media " + f2(S.mm) + ", varianza " + f2(S.mv) + "). La salida queda con media <b>" + f2(M.mean(o)) + "</b>. " +
            (ok ? "<span class='good'>✓ Lo guardado ya se parece a la realidad (media 5, varianza 4): la salida queda cerca del 0.</span>" : "<span class='bad'>⚠ Lo guardado aún está lejos de la realidad (media 5, varianza 4): la salida sale descentrada.</span>")) +
        "<br>Lotes de entrenamiento vistos: <b>" + S.calls + "</b> · media guardada: <b>" + f2(S.mm) + "</b> · varianza guardada: <b>" + f2(S.mv) + "</b>.";
    }
    out.set(s); view.redraw();
  }
  view.draw(draw); update();
});
