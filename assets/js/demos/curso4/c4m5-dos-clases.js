/* Experimento: con K = 2 la softmax es la sigmoide de la diferencia de logits: p1 = σ(z1 − z0). */
Lab.register("curso4/c4m5-dos-clases", function (root, api) {
  var D = api.d, M = api.math;
  var S = { z0: 0.5, z1: 1.5 };
  var ui = api.controls(root), out = api.readout(root);
  var s0 = ui.slider({ label: "Puntuación de acción (z0)", min: -5, max: 5, step: 0.1, value: S.z0, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.z0 = v; update(); } });
  var s1 = ui.slider({ label: "Puntuación de comedia (z1)", min: -5, max: 5, step: 0.1, value: S.z1, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.z1 = v; update(); } });
  var noCabe = false;
  ui.button("Sumar 2 a las dos", function () {
    noCabe = Math.max(S.z0, S.z1) + 2 > 5.0001;
    if (!noCabe) { S.z0 += 2; S.z1 += 2; s0.set(S.z0, true); s1.set(S.z1, true); }
    update(); noCabe = false;
  });
  ui.button("Igualar (z0 = z1)", function () { S.z0 = S.z1; s0.set(S.z0, true); update(); });
  var row = api.el("div", { class: "lab-row" }), colA = api.el("div"), colB = api.el("div");
  row.appendChild(colA); row.appendChild(colB); root.appendChild(row);
  var viewA = api.view(colA, { aspect: 1.5, minH: 200, maxH: 300, label: "Curva sigmoide de la diferencia de logits con el punto actual" });
  var plot = api.plot(viewA, { xr: [-8, 8], yr: [0, 1], xticks: 4, yticks: 4, xlabel: "d = z1 − z0", pad: { l: 40, r: 14, t: 12, b: 36 } });
  var viewB = api.view(colB, { aspect: 1.5, minH: 200, maxH: 300, label: "Probabilidades de acción y comedia por softmax" });
  viewA.draw(function (ctx, w, h, C) {
    plot.axes(ctx); ctx.save(); plot.clip(ctx);
    var pts = [], i; for (i = 0; i <= 160; i++) { var d = -8 + 16 * i / 160; pts.push([plot.x(d), plot.y(M.sigmoid(d))]); }
    D.path(ctx, pts, C.cobalto, 2.6);
    D.line(ctx, plot.x(-8), plot.y(0.5), plot.x(8), plot.y(0.5), C.muted, 1, [4, 3]);
    var d0 = S.z1 - S.z0, dc = M.clamp(d0, -8, 8), px = plot.x(dc), py = plot.y(M.sigmoid(dc));
    D.line(ctx, px, plot.y(0), px, py, C.terracota, 1.4, [3, 3]); D.line(ctx, plot.x(-8), py, px, py, C.terracota, 1.4, [3, 3]);
    D.circle(ctx, px, py, 6.5, C.terracota, C.paper, 2);
    ctx.restore();
    D.text(ctx, "σ(d) = probabilidad de comedia", plot.box.x + 6, plot.box.y + 14, { size: 11, weight: 600, color: C.cobaltoInk });
  });
  viewB.draw(function (ctx, w, h, C) {
    var p = M.softmax([S.z0, S.z1]), cl = [C.cobalto, C.terracota], k, bh = Math.min(30, (h - 80) / 2 - 8), x0 = 10, wmax = w - x0 - 62;
    D.text(ctx, "softmax de las dos puntuaciones", 10, 18, { size: 12, weight: 700, color: C.ink2 });
    for (k = 0; k < 2; k++) {
      var y = 44 + k * (bh + 26);
      D.text(ctx, k ? "comedia" : "acción", 10, y - 4, { size: 12, weight: 700 });
      D.rect(ctx, x0, y, wmax, bh, C.surface, C.line, 1);
      D.rect(ctx, x0, y, Math.max(1, wmax * p[k]), bh, cl[k]);
      D.text(ctx, (p[k] * 100).toFixed(1) + " %", x0 + wmax + 5, y + bh / 2 + 4, { size: 11, mono: true });
    }
    D.text(ctx, "las dos suman " + ((p[0] + p[1]) * 100).toFixed(0) + " %", 10, h - 10, { size: 11, color: C.ink2 });
  });
  function f(v, n) { return v.toFixed(n).replace("-", "−").replace(".", ","); }
  function update() {
    var p = M.softmax([S.z0, S.z1]), d = S.z1 - S.z0, sg = M.sigmoid(d);
    var quien = Math.abs(d) < 0.05 ? "Las dos puntuaciones están empatadas (d = 0)" : (d > 0 ? "Comedia le saca a acción" : "Acción le saca a comedia") + " <b>" + f(Math.abs(d), 1) + "</b> puntos (d = z1 − z0 = " + f(d, 1) + ")";
    var txt = (noCabe ? "<span class='bad'>⚠ No caben: una puntuación ya está cerca del tope (5). Baja las dos un poco y vuelve a pulsar.</span><br>" : "") +
      quien + ".<br>Softmax de las dos → comedia <b>" + f(p[1] * 100, 2) + " %</b>. Sigmoide de la diferencia, σ(" + f(d, 1) + ") → <b>" + f(sg * 100, 2) + " %</b>.<br>" +
      "<span class='good'>✓ Es el mismo número: con dos géneros solo importa la diferencia.</span> Por eso basta una sola salida con sigmoide: con 64 rasgos por tráiler, <b>65</b> parámetros en vez de <b>130</b>.";
    out.set(txt);
    viewA.redraw(); viewB.redraw();
  }
  update();
});
