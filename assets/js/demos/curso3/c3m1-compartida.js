/* Experimento: una capa compartida se usa dos veces y recibe la SUMA de los gradientes de sus dos usos.
   Modelo diminuto: la rama 1 calcula w·x₁ y la rama 2 w·x₂; la pérdida es (w·x₁ − t₁)² + (w·x₂ − t₂)². */
Lab.register("curso3/c3m1-compartida", function (root, api) {
  var D = api.d, M = api.math;
  var S = { x1: 2, t1: 6, x2: 1, t2: 1, lr: 0.05, shared: true, w: 0, w1: 0, w2: 0, steps: 0 };
  var ui = api.controls(root);
  ui.segmented({ label: "1 · Cómo se usa la capa", value: "sh", options: [["sh", "Compartida (1 peso w)"], ["sep", "Separada (2 pesos)"]], onChange: function (v) { S.shared = v === "sh"; update(); } });
  ui.button("Un paso de descenso", function () { step(1); }, "primary");
  ui.button("20 pasos", function () { step(20); });
  ui.button("Reiniciar pesos", function () { S.last = null; S.w = 0; S.w1 = 0; S.w2 = 0; S.steps = 0; update(); }, "warm");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.8, minH: 260, maxH: 360, drag: false, label: "Curvas de pérdida de cada rama y su suma, con el valor actual del peso" });
  var plot = api.plot(view, { xr: [-1, 5], yr: [0, 40], xticks: 6, yticks: 4, xlabel: "valor del peso w (multiplicador)", ylabel: "pérdida (error²)", pad: { l: 46, r: 12, t: 12, b: 36 },
    xfmt: function (v) { return Math.round(v * 10) / 10; }, yfmt: function (v) { return Math.round(v); } });
  var ui2 = api.controls(root);
  function sl(l, k, mn, mx, stp) { return ui2.slider({ label: l, min: mn, max: mx, step: stp, value: S[k], fmt: function (v) { return v.toFixed(1).replace(".", ","); }, onInput: function (v) { S[k] = v; update(); } }); }
  sl("x₁ · Ana: películas la semana pasada", "x1", 0.5, 3, 0.1); sl("t₁ · Ana: películas esta semana", "t1", -2, 8, 0.1);
  sl("x₂ · Luis: películas la semana pasada", "x2", 0.5, 3, 0.1); sl("t₂ · Luis: películas esta semana", "t2", -2, 8, 0.1);
  ui2.slider({ label: "Tamaño del paso (learning rate)", min: 0.01, max: 0.2, step: 0.01, value: S.lr, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { S.lr = v; update(); } });

  function L1(w) { var e = w * S.x1 - S.t1; return e * e; }
  function L2(w) { var e = w * S.x2 - S.t2; return e * e; }
  function g1(w) { return 2 * (w * S.x1 - S.t1) * S.x1; }
  function g2(w) { return 2 * (w * S.x2 - S.t2) * S.x2; }
  function step(n) {
    S.last = S.shared ? { w0: S.w, a: g1(S.w), b: g2(S.w), n: n } : null;
    for (var i = 0; i < n; i++) {
      if (S.shared) S.w -= S.lr * (g1(S.w) + g2(S.w));
      else { S.w1 -= S.lr * g1(S.w1); S.w2 -= S.lr * g2(S.w2); }
      S.steps++;
    }
    update();
  }
  function wstar() { return (S.x1 * S.t1 + S.x2 * S.t2) / (S.x1 * S.x1 + S.x2 * S.x2); }
  function f2(v) { return (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace("-", "−").replace(".", ","); }

  function draw(ctx, w, h, C) {
    var xs = M.linspace(-1, 5, 120), top = 0, i;
    xs.forEach(function (x) { top = Math.max(top, L1(x) + L2(x)); });
    top = Math.max(20, Math.ceil(top / 20) * 20); plot.yr = [0, top];
    plot.axes(ctx); ctx.save(); plot.clip(ctx);
    D.path(ctx, xs.map(function (x) { return [plot.x(x), plot.y(L1(x))]; }), C.cobalto, 2);
    D.path(ctx, xs.map(function (x) { return [plot.x(x), plot.y(L2(x))]; }), C.terracota, 2);
    if (S.shared) D.path(ctx, xs.map(function (x) { return [plot.x(x), plot.y(L1(x) + L2(x))]; }), C.ink, 3);
    ctx.restore();
    function mark(x, y, col, lab) { D.circle(ctx, plot.x(x), plot.y(y), 6.5, col, C.ink, 2); }
    if (S.shared) {
      var wv = M.clamp(S.w, -1, 5), y = L1(wv) + L2(wv), sl = g1(wv) + g2(wv), dx = 0.7;
      ctx.save(); plot.clip(ctx);
      D.line(ctx, plot.x(wv - dx), plot.y(y - sl * dx), plot.x(wv + dx), plot.y(y + sl * dx), C.marker, 2.5, [5, 4]);
      ctx.restore();
      mark(wv, y, C.paper); mark(wv, L1(wv), C.cobaltoWash); mark(wv, L2(wv), C.terracotaWash);
      var ws = wstar(); D.line(ctx, plot.x(ws), plot.box.y, plot.x(ws), plot.box.y + plot.box.h, C.oliva, 1.5, [3, 4]);
      D.text(ctx, " mejor w ", plot.x(ws), plot.box.y + 12, { align: ws > 2 ? "right" : "left", size: 11, color: C.olivaInk, weight: 600 });
    } else { mark(M.clamp(S.w1, -1, 5), L1(M.clamp(S.w1, -1, 5)), C.cobaltoWash); mark(M.clamp(S.w2, -1, 5), L2(M.clamp(S.w2, -1, 5)), C.terracotaWash); }
  }
  function update() {
    var s;
    if (S.shared) {
      var a = g1(S.w), b = g2(S.w), L = L1(S.w) + L2(S.w), ws = wstar(), Lm = L1(ws) + L2(ws);
      s = "<b>Compartida:</b> Ana y Luis usan el <b>mismo</b> peso, w = <b>" + f2(S.w) + "</b>. Pérdida total: " + f2(L1(S.w)) + " (Ana) + " + f2(L2(S.w)) + " (Luis) = <b>" + f2(L) + "</b>.<br>" +
        "Gradiente de w ahora = el de Ana + el de Luis = " + f2(a) + " + " + f2(b) + " = <b>" + f2(a + b) + "</b>. Se suman porque es el mismo peso usado dos veces." +
        (S.last && S.last.n === 1 ? "<br>En el paso que acabas de dar, el gradiente era " + f2(S.last.a) + " + " + f2(S.last.b) + " = <b>" + f2(S.last.a + S.last.b) + "</b>, así que w fue de " + f2(S.last.w0) + " a <b>" + f2(S.w) + "</b> (" + f2(S.last.w0) + " − " + f2(S.lr) + " × " + f2(S.last.a + S.last.b) + ")." : "") +
        "<br>" + (Math.abs(S.w - ws) < 0.01 ? "<span class='good'>✓ Ya está en el mejor w posible, " + f2(ws) + ".</span> " : "El mejor w posible es " + f2(ws) + " (línea verde). ") +
        (Lm > 0.01 ? "<span class='bad'>⚠ Ahí la pérdida es " + f2(Lm) + ", no 0: Ana querría w = " + f2(S.t1 / S.x1) + " y Luis w = " + f2(S.t2 / S.x2) + ", y un solo peso no puede darles a los dos lo suyo.</span>" : "");
    } else {
      var Ls = L1(S.w1) + L2(S.w2);
      s = "<b>Separada:</b> cada uno tiene su peso: w₁ = <b>" + f2(S.w1) + "</b> (Ana) y w₂ = <b>" + f2(S.w2) + "</b> (Luis). Pérdida total: " + f2(L1(S.w1)) + " + " + f2(L2(S.w2)) + " = <b>" + f2(Ls) + "</b>.<br>" +
        "Cada peso recibe solo el gradiente de <em>su</em> rama (" + f2(g1(S.w1)) + " y " + f2(g2(S.w2)) + "), así que cada uno va a su propio óptimo: " + f2(S.t1 / S.x1) + " y " + f2(S.t2 / S.x2) + "." +
        (Ls < 0.05 ? "<br><span class='good'>✓ La pérdida ya es prácticamente 0: cada uno tiene lo suyo. Pero has gastado 2 parámetros en vez de 1.</span>" : "");
    }
    out.set(s + "<br>Pasos dados: " + S.steps); view.redraw();
  }
  view.draw(draw); update();
});
