/* Experimento: modelo con dos salidas (clasificación + regresión). La pérdida total que minimiza fit() es la suma
   ponderada  loss = w_clase·CE + w_valor·MSE.  Si una pérdida es de otra magnitud, domina el entrenamiento. */
Lab.register("curso3/c3m1-multi-perdida", function (root, api) {
  var D = api.d, M = api.math;
  var P = [0.80, 0.55, 0.70, 0.35], R = [0.10, -0.15, 0.08, -0.12];
  var S = { e: 1, wc: 1, ev: 0 };
  var ce = P.reduce(function (a, p) { return a - Math.log(p); }, 0) / P.length, r2 = R.reduce(function (a, r) { return a + r * r; }, 0) / R.length;
  function num(v) { /* número corto con coma decimal */
    var t = v >= 100 ? String(Math.round(v)) : v >= 1 ? v.toFixed(2) : v >= 0.01 ? v.toFixed(3) : v.toPrecision(2);
    return t.replace(".", ",");
  }
  var ui = api.controls(root);
  ui.slider({ label: "1 · Tamaño típico del objetivo «valor» (10 = horas; 100 o más = minutos)", min: 0, max: 3, step: 0.1, value: S.e, fmt: function (v) { return String(Math.round(Math.pow(10, v))); }, onInput: function (v) { S.e = v; update(); } });
  ui.button("Equilibrar las dos aportaciones", function () {
    var mse = r2 * Math.pow(Math.pow(10, S.e), 2);
    S.ev = M.clamp(Math.round(Math.log10(S.wc * ce / mse) * 10) / 10, -4, 1); sv.set(S.ev, true); update();
  }, "primary");
  ui.button("Pesos 1 y 1 (los de por defecto)", function () { S.wc = 1; S.ev = 0; swc.set(1, true); sv.set(0, true); update(); }, null);
  var out = api.readout(root);
  var view = api.view(root, { aspect: 6, minH: 104, maxH: 112, label: "Barra con la parte de la pérdida total que aporta cada salida" });
  var ui2 = api.controls(root);
  var swc = ui2.slider({ label: "Peso de la pérdida de «clase» (loss_weights)", min: 0, max: 2, step: 0.05, value: S.wc, fmt: function (v) { return num(v); }, onInput: function (v) { S.wc = v; update(); } });
  var sv = ui2.slider({ label: "Peso de la pérdida de «valor» (loss_weights)", min: -4, max: 1, step: 0.1, value: S.ev, fmt: function (v) { return num(Math.pow(10, v)); }, onInput: function (v) { S.ev = v; update(); } });

  function calc() {
    var sc = Math.pow(10, S.e), mse = r2 * sc * sc, wv = Math.pow(10, S.ev), a = S.wc * ce, b = wv * mse;
    return { mse: mse, wv: wv, a: a, b: b, tot: a + b };
  }
  function draw(ctx, w, h, C) {
    var c = calc(), x0 = 12, bw = w - 24, y = 34, bh = 38, fa = c.tot > 0 ? c.a / c.tot : 0;
    D.text(ctx, "de qué está hecha la pérdida total que se minimiza", x0, 18, { size: 12, weight: 600, color: C.ink2 });
    D.rect(ctx, x0, y, bw, bh, C.surface, C.ink, 1.6);
    D.rect(ctx, x0, y, bw * fa, bh, C.cobaltoWash, null); D.rect(ctx, x0 + bw * fa, y, bw * (1 - fa), bh, C.terracotaWash, null);
    D.rect(ctx, x0, y, bw, bh, null, C.ink, 1.6);
    if (fa > 0.12) D.text(ctx, "clase " + Math.round(fa * 100) + " %", x0 + bw * fa / 2, y + bh / 2 + 4, { align: "center", size: 12, weight: 700, color: C.cobaltoInk });
    if (fa < 0.88) D.text(ctx, "valor " + Math.round((1 - fa) * 100) + " %", x0 + bw * fa + bw * (1 - fa) / 2, y + bh / 2 + 4, { align: "center", size: 12, weight: 700, color: C.terracotaInk });
    D.text(ctx, "50 %", x0 + bw / 2, y + bh + 14, { align: "center", size: 11, color: C.muted });
    D.line(ctx, x0 + bw / 2, y - 3, x0 + bw / 2, y + bh + 3, C.muted, 1, [3, 3]);
  }
  function update() {
    var c = calc(), pa = Math.round(c.a / c.tot * 100);
    out.set("Pérdida de <b>clase</b> (¿le gustará?, entropía cruzada): <b>" + num(ce) + "</b>. Pérdida de <b>valor</b> (cuántas horas verá, error al cuadrado): <b>" + num(c.mse) + "</b>.<br>" +
      "Total = " + num(S.wc) + " × " + num(ce) + " + " + num(c.wv) + " × " + num(c.mse) + " = " + num(c.a) + " + " + num(c.b) + " = <b>" + num(c.tot) + "</b>: la clase aporta el <b>" + pa + " %</b> y el valor el <b>" + (100 - pa) + " %</b>." +
      (c.b > 9 * c.a ? "<br><span class='bad'>⚠ El valor se lleva más del 90 %: al entrenar, el modelo casi ignorará la clasificación.</span>" : c.a > 9 * c.b ? "<br><span class='bad'>⚠ La clase se lleva más del 90 %: el modelo casi ignorará el valor.</span>" : "<br><span class='good'>✓ Aportaciones comparables: las dos tareas empujan los pesos compartidos.</span>"));
    view.redraw();
  }
  view.draw(draw); update();
});
