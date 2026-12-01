/* Experimento: learning-rate schedules de Keras (ExponentialDecay, PiecewiseConstantDecay, CosineDecay con y sin warmup,
   PolynomialDecay) y su efecto en el entrenamiento. Arriba, lr(paso) con las fórmulas de Keras. Abajo, la pérdida ESPERADA de una
   parábola f(w)=½·w² entrenada con SGD y gradiente ruidoso (como un mini-batch): E[w²] se actualiza con la fórmula exacta
   s ← (1−η)²·s + η²·σ²  (sin azar), así que la curva es determinista. Se compara con el mismo η0 constante. */
Lab.register("curso3/c3m5-schedules", function (root, api) {
  var D = api.d, N = 1000;
  var KINDS = [["const", "Ninguno: learning rate constante"], ["exp", "ExponentialDecay: baja un % fijo"], ["step", "PiecewiseConstantDecay: escalones"], ["cos", "CosineDecay: curva suave"], ["warm", "CosineDecay con warmup: sube y luego baja"], ["poly", "PolynomialDecay: baja hasta 0"]];
  var S = { kind: "exp", lr0: 0.6, rate: 0.1, stair: false, alpha: 0.0, warm: 100, power: 1, sigma: 1.0 };

  function lrAt(kind, t) {
    var L0 = S.lr0, W, u;
    if (kind === "const") return L0;
    if (kind === "exp") { u = t / (N / 2); if (S.stair) u = Math.floor(u); return L0 * Math.pow(S.rate, u); }            // decay_steps = N/2
    if (kind === "step") return t <= 500 ? L0 : (t <= 750 ? L0 * 0.1 : L0 * 0.01);                                      // boundaries=[500, 750], values=[η0, η0/10, η0/100]
    if (kind === "cos") return L0 * ((1 - S.alpha) * 0.5 * (1 + Math.cos(Math.PI * Math.min(t, N) / N)) + S.alpha);
    if (kind === "warm") {
      W = S.warm;
      if (t < W) return L0 * t / Math.max(1, W);
      var ds = Math.max(1, N - W); return L0 * ((1 - S.alpha) * 0.5 * (1 + Math.cos(Math.PI * Math.min(t - W, ds) / ds)) + S.alpha);
    }
    u = Math.min(t, N) / N; return (L0 - 0.0) * Math.pow(1 - u, S.power);                                                  // end_learning_rate = 0
  }
  function loss(kind) {
    var s = 9, out = [], t, lr;                                                                                          // w0 = 3 → E[w²] = 9
    for (t = 0; t < N; t++) { lr = lrAt(kind, t); out.push(0.5 * s); s = (1 - lr) * (1 - lr) * s + lr * lr * S.sigma * S.sigma; }
    out.push(0.5 * s); return out;
  }
  function stable(kind) { for (var t = 0; t < N; t += 20) if (lrAt(kind, t) >= 2) return false; return true; }

  var ui = api.controls(root);
  ui.select({ label: "1 · Planificador del learning rate", options: KINDS, value: S.kind, onChange: function (v) { S.kind = v; update(); } });
  ui.slider({ label: "Learning rate inicial (initial_learning_rate)", min: 0.1, max: 1.5, step: 0.05, value: S.lr0, fmt: function (v) { return fc(v, 2); }, onInput: function (v) { S.lr0 = v; update(); } });
  var sRate = ui.slider({ label: "Cuánto queda cada 500 pasos (decay_rate)", min: 0.05, max: 0.9, step: 0.05, value: S.rate, fmt: function (v) { return fc(v, 2); }, onInput: function (v) { S.rate = v; update(); } });
  var sAlpha = ui.slider({ label: "Suelo del learning rate, en fracción (alpha)", min: 0, max: 0.3, step: 0.05, value: S.alpha, fmt: function (v) { return fc(v, 2); }, onInput: function (v) { S.alpha = v; update(); } });
  var sWarm = ui.slider({ label: "Pasos de calentamiento (warmup_steps)", min: 0, max: 400, step: 20, value: S.warm, onInput: function (v) { S.warm = v; update(); } });
  var sPow = ui.slider({ label: "Forma de la bajada (power: 1 = recta)", min: 0.5, max: 3, step: 0.5, value: S.power, fmt: function (v) { return fc(v, 1); }, onInput: function (v) { S.power = v; update(); } });
  ui.slider({ label: "Ruido de cada lote σ (lotes pequeños = más ruido)", min: 0.2, max: 2, step: 0.1, value: S.sigma, fmt: function (v) { return fc(v, 1); }, onInput: function (v) { S.sigma = v; update(); } });
  ui.toggle({ label: "Bajar a saltos (staircase=True)", value: S.stair, onChange: function (v) { S.stair = v; update(); } });
  var btnStair = ui.el.querySelector(".lab-btns");
  var out = api.readout(root);
  var vA = api.view(root, { aspect: 3.2, minH: 150, maxH: 200, label: "Learning rate en función del paso de entrenamiento" });
  var pA = api.plot(vA, { xr: [0, N], yr: [0, 1.5], xticks: 5, yticks: 3, pad: { l: 48, r: 12, t: 22, b: 24 }, yfmt: function (v) { return fc(v, 1); }, xfmt: function (v) { return Math.round(v); } });
  var vB = api.view(root, { aspect: 2.6, minH: 180, maxH: 260, label: "Pérdida esperada en escala logarítmica con el planificador y con learning rate constante" });
  var pB = api.plot(vB, { xr: [0, N], yr: [-4, 1], xticks: 5, yticks: 5, xlabel: "paso de entrenamiento (lote)", pad: { l: 48, r: 12, t: 22, b: 34 }, yfmt: function (v) { return String(Math.pow(10, Math.round(v))).replace(".", ","); } });
  function fc(v, k) { return v.toFixed(k).replace(".", ","); }
  function fn(v) { return v >= 0.01 ? fc(v, 3) : String(+v.toPrecision(2)).replace(".", ","); }
  function showCtl(sl, on) { sl.input.parentNode.style.display = on ? "" : "none"; }
  function syncCtls() {
    showCtl(sRate, S.kind === "exp"); btnStair.style.display = S.kind === "exp" ? "" : "none";
    showCtl(sAlpha, S.kind === "cos" || S.kind === "warm"); showCtl(sWarm, S.kind === "warm"); showCtl(sPow, S.kind === "poly");
  }

  function drawA(ctx, w, h, C) {
    pA.axes(ctx);
    var pts = [], t, step = 4;
    ctx.save(); pA.clip(ctx);
    for (t = 0; t <= N; t += step) pts.push([pA.x(t), pA.y(lrAt(S.kind, t))]);
    D.path(ctx, [[pA.x(0), pA.y(S.lr0)], [pA.x(N), pA.y(S.lr0)]], C.terracota, 1.8, [5, 4]);
    D.path(ctx, pts, C.cobalto, 2.6);
    ctx.restore();
    D.text(ctx, "LEARNING RATE en cada paso", pA.box.x, 13, { size: 11, weight: 700, color: C.ink2 });
  }
  function drawB(ctx, w, h, C) {
    pB.axes(ctx);
    var a = loss(S.kind), b = loss("const"), pa = [], pb = [], t;
    function ly(v) { return pB.y(Math.max(-4, Math.min(1, Math.log10(Math.max(v, 1e-12))))); }
    ctx.save(); pB.clip(ctx);
    for (t = 0; t <= N; t += 4) { pa.push([pB.x(t), ly(a[t])]); pb.push([pB.x(t), ly(b[t])]); }
    D.path(ctx, pb, C.terracota, 2, [5, 4]); D.path(ctx, pa, C.cobalto, 2.6);
    ctx.restore();
    D.text(ctx, "PÉRDIDA (escala log: cada raya, 10 veces menos)", pB.box.x, 13, { size: 11, weight: 700, color: C.ink2 });
  }
  vA.draw(drawA); vB.draw(drawB);

  function update() {
    syncCtls();
    var a = loss(S.kind), b = loss("const");
    var name = KINDS.filter(function (k) { return k[0] === S.kind; })[0][1].split(":")[0];
    var ratio = b[N] / a[N], txt;
    if (S.kind === "const") txt = "Sin planificador, las dos curvas son la misma: el learning rate se queda en <b>" + fc(S.lr0, 2) + "</b> y la pérdida baja deprisa pero se <b>atasca en " + fn(b[N]) + "</b>. Ese suelo lo pone el ruido de los lotes: con pasos grandes, cada lote empuja los pesos de un lado a otro.";
    else txt = "Con <b>" + name + "</b> el learning rate empieza en <b>" + fn(lrAt(S.kind, 0)) + "</b>" + (S.kind === "warm" && S.warm > 0 ? " (sube hasta " + fc(S.lr0, 2) + " en " + S.warm + " pasos)" : "") + " y termina en <b>" + fn(lrAt(S.kind, N)) + "</b>." +
      "<br>Pérdida al final: <b>" + fn(a[N]) + "</b> con el planificador frente a <b>" + fn(b[N]) + "</b> con el learning rate fijo. " +
      (ratio > 1.05 ? "<span class='good'>✓ Unas <b>" + (ratio >= 10 ? Math.round(ratio) : fc(ratio, 1)) + " veces más baja</b>: los pasos finos del final dejan afinar.</span>"
                    : "<span class='bad'>⚠ No mejora: el learning rate final sigue siendo grande y el ruido no deja bajar.</span>");
    out.set(txt);
    vA.redraw(); vB.redraw();
  }
  update();
});
