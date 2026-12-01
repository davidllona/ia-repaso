/* Experimento: ¿cuánto se equivoca un lote pequeño al marcar el camino?
   Un catálogo de 240 películas (x = nota de la crítica, y = valoración de los usuarios = 3x + ruido) y un modelo y = w·x.
   Para el valor actual de w se calcula el gradiente de la pérdida con TODOS los datos (la dirección exacta) y con
   400 lotes aleatorios de tamaño B. Se ve cuánto se dispersa el gradiente según B y cuántos pasos por época se dan. */
Lab.register("curso4/c4m2-lotes-gradiente", function (root, api) {
  var D = api.d, M = api.math, N = 240, SIZES = [1, 2, 4, 8, 16, 40, 80, 240];
  var R0 = api.rng(11), xs = [], ys = [], i;
  for (i = 0; i < N; i++) { var x = R0.range(-1, 1); xs.push(x); ys.push(3 * x + R0.normal(0, 0.3)); }
  var S = { bi: 0, w: 0, seed: 1 };
  function f(v, d) { return v.toFixed(d).replace(".", ",").replace("-", "−"); }

  function sampleGrad(w, k) { return 2 * (w * xs[k] - ys[k]) * xs[k]; }
  function fullGrad(w) { var s = 0, k; for (k = 0; k < N; k++) s += sampleGrad(w, k); return s / N; }
  function batchGrads(w, B, count, seed) {
    var R = api.rng(seed * 101 + B), idx = [], out = [], t, k;
    for (k = 0; k < N; k++) idx.push(k);
    for (t = 0; t < count; t++) {
      R.shuffle(idx);
      var s = 0; for (k = 0; k < B; k++) s += sampleGrad(w, idx[k]);
      out.push(s / B);
    }
    return out;
  }

  var ui = api.controls(root);
  ui.slider({ label: "1 · Tamaño del lote (películas por lote, B)", min: 0, max: SIZES.length - 1, step: 1, value: S.bi, fmt: function (v) { return SIZES[v]; }, onInput: function (v) { S.bi = v; update(); } });
  ui.slider({ label: "2 · Peso actual del modelo, w (el bueno es 3)", min: 0, max: 4, step: 0.1, value: S.w, fmt: function (v) { return f(v, 1); }, onInput: function (v) { S.w = v; update(); } });
  ui.button("Sortear otros 400 lotes", function () { S.seed++; update(); }, "primary");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.1, minH: 220, maxH: 300, label: "Histograma de los gradientes calculados con 400 lotes aleatorios y línea del gradiente exacto con todas las películas" });
  var view2 = api.view(root, { aspect: 3.6, minH: 140, maxH: 180, label: "Para cada tamaño de lote: pasos por época y ruido del gradiente" });

  var stats = {};
  function compute() {
    stats = {};
    SIZES.forEach(function (B) {
      var g = batchGrads(S.w, B, 400, S.seed), m = M.mean(g), sd = M.std(g);
      stats[B] = { g: g, mean: m, sd: sd };
    });
  }
  function draw(ctx, w, h, C) {
    var B = SIZES[S.bi], st = stats[B], full = fullGrad(S.w);
    var lo = full - 2.2 * stats[1].sd, hi = full + 2.2 * stats[1].sd, bins = 40, cnt = [], k;
    for (k = 0; k < bins; k++) cnt.push(0);
    st.g.forEach(function (v) { var b = Math.floor((v - lo) / (hi - lo) * bins); cnt[M.clamp(b, 0, bins - 1)]++; });
    var mx = Math.max.apply(null, cnt), pad = { l: 12, r: 12, t: 24, b: 40 }, W = w - pad.l - pad.r, bw = W / bins, ph = h - pad.t - pad.b;
    D.rect(ctx, pad.l, pad.t, W, ph, C.surface, C.line, 1);
    for (k = 0; k < bins; k++) {
      var bh = cnt[k] / mx * (ph - 4);
      D.rect(ctx, pad.l + k * bw + 0.5, pad.t + ph - bh, bw - 1, bh, C.cobaltoWash, C.cobalto, 1);
    }
    /* el 0: a un lado el gradiente dice «sube w», al otro «baja w» */
    if (lo < 0 && hi > 0) {
      var x0 = pad.l + (0 - lo) / (hi - lo) * W;
      D.line(ctx, x0, pad.t, x0, pad.t + ph, C.muted, 1, [3, 3]);
      D.text(ctx, "0", x0 + 4, pad.t + 13, { size: 11, color: C.muted, mono: true });
    }
    var xf = pad.l + (full - lo) / (hi - lo) * W;
    D.line(ctx, xf, pad.t - 4, xf, pad.t + ph, C.terracota, 2.5);
    D.text(ctx, "exacto (240 películas): " + f(full, 2), M.clamp(xf, 100, w - 100), 14, { size: 11, color: C.terracotaInk, align: "center", weight: 600 });
    D.text(ctx, "gradiente que da cada lote de " + B + " →", w / 2, h - 6, { size: 11, color: C.muted, align: "center" });
    D.text(ctx, "barra alta = muchos lotes dieron ese valor", w / 2, h - 21, { size: 11, color: C.muted, align: "center" });
  }
  function draw2(ctx, w, h, C) {
    var n = SIZES.length, gw = (w - 20) / n, maxSd = stats[1].sd, k, base = h - 22, top = 22;
    D.text(ctx, "verde: pasos por época · azul: ruido del lote", w / 2, 12, { size: 11, color: C.ink2, align: "center", weight: 600 });
    for (k = 0; k < n; k++) {
      var B = SIZES[k], steps = Math.ceil(N / B) / N, noise = stats[B].sd / maxSd, x0 = 10 + k * gw, hh = base - top - 4;
      var sel = k === S.bi;
      if (sel) D.rect(ctx, x0 + 1, top - 4, gw - 2, base - top + 22, C.markerWash, null);
      D.rect(ctx, x0 + gw * 0.12, base - steps * hh, gw * 0.32, steps * hh, C.oliva);
      D.rect(ctx, x0 + gw * 0.5, base - Math.max(1, noise * hh), gw * 0.32, Math.max(1, noise * hh), C.cobalto);
      D.text(ctx, String(B), x0 + gw / 2, h - 5, { size: 11, color: sel ? C.ink : C.muted, align: "center", weight: sel ? 700 : 400, mono: true });
    }
    D.line(ctx, 10, base, w - 10, base, C.ink, 1);
  }
  compute();
  view.draw(draw); view2.draw(draw2);

  function update() {
    compute();
    var B = SIZES[S.bi], st = stats[B], full = fullGrad(S.w), steps = Math.ceil(N / B);
    var contra = st.g.filter(function (g) { return g * full < 0; }).length / st.g.length;
    var t = "Con lotes de <b>" + B + "</b> película" + (B > 1 ? "s" : "") + " das <b>" + steps + "</b> paso" + (steps > 1 ? "s" : "") + " por época (240 ÷ " + B + "). " +
      "La dirección exacta, calculada con las 240 películas, es <b>" + f(full, 2) + "</b>. " +
      "Los 400 lotes aciertan de media (<b>" + f(st.mean, 2) + "</b>), pero cada uno se desvía unos <b>±" + f(st.sd, 2) + "</b>" +
      (B > 1 ? " (con lotes de 1 película, ±" + f(stats[1].sd, 2) + ")." : ".");
    if (B === N) t += "<br><span class='good'>✓ Cada lote es el catálogo entero: todos dan la dirección exacta, sin ruido. Pero solo das <b>1 paso</b> por época.</span>";
    else if (contra >= 0.05) t += "<br><span class='bad'>⚠ <b>" + Math.round(contra * 100) + " de cada 100</b> lotes señalan la dirección contraria (caen al otro lado del 0).</span>";
    else t += "<br><span class='good'>✓ Casi ningún lote se equivoca de dirección, y aún das " + steps + " pasos por época.</span>";
    out.set(t);
    view.redraw(); view2.redraw();
  }
  update();
});
