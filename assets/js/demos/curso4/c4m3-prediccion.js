/* Experimento: la recta ŷ = w·x + b como función de tensores; residuos y MSE de 3 puntos. */
Lab.register("curso4/c4m3-prediccion", function (root, api) {
  var X = [1, 2, 3], Y = [2, 5, 8], w = 2, b = 0.5, xn = 4, NAMES = ["Shrek", "Toy Story", "El Rey León"];
  function f(v, d) { return v.toFixed(d).replace(".", ",").replace("-", "−"); }
  var ui = api.controls(root);
  var sw = ui.slider({ label: "1 · w: horas que añade cada +10 M€ de presupuesto", min: -1, max: 5, step: 0.1, value: w, fmt: function (v) { return f(v, 1); }, onInput: function (v) { w = v; update(); } });
  var sb = ui.slider({ label: "2 · b: punto de partida de la recta (sesgo)", min: -4, max: 4, step: 0.1, value: b, fmt: function (v) { return f(v, 1); }, onInput: function (v) { b = v; update(); } });
  var sx = ui.slider({ label: "3 · Presupuesto de una peli nueva (×10 M€)", min: 0, max: 5, step: 0.1, value: xn, fmt: function (v) { return f(v, 1); }, onInput: function (v) { xn = v; update(); } });
  ui.button("Poner w = 3 y b = −1", function () { w = 3; b = -1; sw.set(3, true); sb.set(-1, true); update(); }, "primary");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.75, minH: 250, label: "Tres películas, Shrek (1,2), Toy Story (2,5) y El Rey León (3,8), con su presupuesto y sus horas vistas, y una recta ŷ = w·x + b con los errores en vertical" });
  var plot = api.plot(view, { xr: [0, 5], yr: [-2, 14], xticks: 5, yticks: 4, xlabel: "presupuesto x (×10 M€)", ylabel: "horas vistas y (×100 mil)", pad: { l: 48, r: 14, t: 14, b: 40 } });
  var tab = api.table(root, ["Película", "Predice ŷ", "Real y", "Error²"]);

  function draw(ctx, W, H, C) {
    var D = api.d, i, pb = plot.box;
    plot.axes(ctx);
    ctx.save(); plot.clip(ctx);
    D.line(ctx, plot.x(0), plot.y(b), plot.x(5), plot.y(w * 5 + b), C.cobalto, 3);
    for (i = 0; i < 3; i++) {
      var yh = w * X[i] + b;
      D.line(ctx, plot.x(X[i]), plot.y(Y[i]), plot.x(X[i]), plot.y(yh), C.terracota, 2.5);
      D.circle(ctx, plot.x(X[i]), plot.y(yh), 4, C.paper, C.cobalto, 2);
    }
    for (i = 0; i < 3; i++) D.circle(ctx, plot.x(X[i]), plot.y(Y[i]), 6, C.terracota, C.paper, 1.5);
    for (i = 0; i < 3; i++) D.text(ctx, NAMES[i], plot.x(X[i]), plot.y(Y[i]) + (w * X[i] + b > Y[i] ? 20 : -11), { size: 11, color: C.ink2, weight: 600, align: "center" });
    var yn = w * xn + b;
    D.line(ctx, plot.x(xn), plot.y(-2), plot.x(xn), plot.y(14), C.oliva, 1.5, [4, 4]);
    D.circle(ctx, plot.x(xn), plot.y(yn), 6, C.oliva, C.paper, 1.5);
    ctx.restore();
    // la etiqueta de la peli nueva va como tercera línea de la leyenda: así no pisa los nombres de las películas
    var lbl = "peli nueva: x = " + f(xn, 1) + " → ŷ = " + f(yn, 2);
    D.text(ctx, lbl, pb.x + 8, pb.y + 46, { size: 11, color: C.olivaInk, weight: 600 });
    D.text(ctx, "horas reales", pb.x + 8, pb.y + 16, { size: 11, color: C.terracotaInk, weight: 600 });
    D.text(ctx, "predicciones ŷ (huecos)", pb.x + 8, pb.y + 31, { size: 11, color: C.cobaltoInk, weight: 600 });
  }
  function M() { return api.math; }
  function update() {
    var rows = [], s = 0, i, es = [];
    for (i = 0; i < 3; i++) {
      var yh = w * X[i] + b, e = yh - Y[i]; s += e * e; es.push(e);
      rows.push([NAMES[i], f(yh, 2), Y[i], f(e * e, 2)]);
    }
    rows.push(["<b>media = MSE</b>", "", "", "<b>" + f(s / 3, 2) + "</b>"]);
    tab.set(rows);
    view.redraw();
    var t = "Tu recta: horas = <b>" + f(w, 1) + "</b> · presupuesto " + (b < 0 ? "− " : "+ ") + "<b>" + f(Math.abs(b), 1) + "</b>. " +
      "Con Shrek, Toy Story y El Rey León se equivoca en <b>" + es.map(function (e) { return (e >= 0 ? "+" : "") + f(e, 1); }).join("</b>, <b>") + "</b> (los segmentos naranjas). " +
      "Elevados al cuadrado y promediados: <b>MSE = " + f(s / 3, 2) + "</b>.";
    t += "<br>" + (s / 3 < 1e-9 ? "<span class='good'>✓ Error cero: es justo la recta que generó los datos.</span>" : "<span class='bad'>⚠ Aún hay error: mueve w y b hasta que los segmentos desaparezcan.</span>");
    t += "<br>Para una película nueva de <b>" + f(xn * 10, 0) + " M€</b> (x = " + f(xn, 1) + "), el modelo predice <b>" + f(w * xn + b, 2) + "</b>, es decir, " + Math.round((w * xn + b) * 100000).toLocaleString("es-ES") + " horas vistas (punto verde).";
    out.set(t);
  }
  view.draw(draw); update();
});
