/* Experimento: la entropía cruzada de una muestra es la «sorpresa» −ln p_y; con K clases, adivinar al azar cuesta ln K. */
Lab.register("curso4/c4m5-sorpresa", function (root, api) {
  var D = api.d, M = api.math;
  var S = { p: 0.9, K: 0 };
  var ui = api.controls(root), out = api.readout(root);
  var sp = ui.slider({ label: "Probabilidad que el modelo da al género real", min: 0.01, max: 1, step: 0.01, value: S.p, fmt: function (v) { return Math.round(v * 100) + " %"; }, onInput: function (v) { S.p = v; S.K = 0; update(); } });
  [3, 10].forEach(function (k) {
    ui.button("Adivinar con " + k + " clases", function () { S.K = k; S.p = 1 / k; sp.set(Math.round(S.p * 100) / 100, true); update(); });
  });
  var view = api.view(root, { aspect: 1.6, minH: 220, maxH: 320, label: "Curva de la sorpresa −ln p frente a la probabilidad p dada al género real, con el punto actual" });
  var plot = api.plot(view, { xr: [0, 1], yr: [0, 5], xticks: 4, yticks: 5, xlabel: "probabilidad dada al género real", ylabel: "pérdida", pad: { l: 44, r: 14, t: 14, b: 38 } });
  view.draw(function (ctx, w, h, C) {
    plot.axes(ctx); ctx.save(); plot.clip(ctx);
    var pts = [], i;
    for (i = 0; i <= 200; i++) { var p = 0.006 + (1 - 0.006) * i / 200; pts.push([plot.x(p), plot.y(Math.min(5.2, -Math.log(p)))]); }
    D.path(ctx, pts, C.cobalto, 2.6);
    var L = -Math.log(S.p), px = plot.x(S.p), py = plot.y(Math.min(5, L));
    D.line(ctx, px, plot.y(0), px, py, C.terracota, 1.4, [3, 3]);
    D.line(ctx, plot.x(0), py, px, py, C.terracota, 1.4, [3, 3]);
    D.circle(ctx, px, py, 6.5, C.terracota, C.paper, 2);
    ctx.restore();
    var narrow = w < 360;
    D.text(ctx, narrow ? "sorpresa = −ln p" : "sorpresa (pérdida) = −ln p", plot.box.x + plot.box.w - (narrow ? 112 : 170), plot.box.y + 16, { size: 11, weight: 600, color: C.cobaltoInk });
  });
  function f(v, n) { return v.toFixed(n).replace(".", ","); }
  function update() {
    var L = -Math.log(S.p), pc = Math.round(S.p * 100);
    var txt = "El modelo dio un <b>" + (S.K ? (100 / S.K).toFixed(1).replace(".", ",").replace(",0", "") : pc) + " %</b> al género que era el correcto → pérdida = −ln " + f(S.p, 2) + " = <b>" + f(L, 3) + "</b>.";
    if (S.K) txt += "<br>Es lo que pasa si reparte a partes iguales entre " + S.K + " géneros, sin tener ni idea: la pérdida es ln " + S.K + " = <b>" + f(Math.log(S.K), 3) + "</b>. Un modelo que empieza a entrenar suele estar ahí.";
    else if (S.p >= 0.7) txt += "<br><span class='good'>✓ Estaba bastante seguro del género correcto: castigo pequeño. Por aquí, bajar la probabilidad un poco casi no cambia la pérdida.</span>";
    else if (S.p >= 0.2) txt += "<br>Dudaba: castigo moderado. Ojo, cada vez que divides la probabilidad entre 10, la pérdida sube " + f(Math.log(10), 2) + ".";
    else txt += "<br><span class='bad'>⚠ Casi descartó el género correcto: castigo enorme, y sin límite si la probabilidad se acerca a 0.</span>";
    out.set(txt);
    view.redraw();
  }
  update();
});
