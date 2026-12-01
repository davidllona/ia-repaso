/* Experimento: un bucle de entrenamiento personalizado, paso a paso.
   Neurona nota = w·x + b sobre 8 películas. Por cada lote, las cinco piezas de la lección:
   (1) encender la cinta (se coge el lote), (2) predecir y medir el fallo (MSE), (3) rebobinar: tape.gradient,
   (4) corregir: optimizer.apply_gradients, (5) apuntar: metrics.Mean.update_state. Al acabar la época: result() y reset_state(). */
Lab.register("curso3/c3m5-bucle-paso", function (root, api) {
  var D = api.d;
  var R0 = api.rng(5), X = [], Y = [], i;
  for (i = 0; i < 8; i++) { var x = -1.75 + i * 0.5; X.push(x); Y.push(2 * x + 1 + R0.normal(0, 0.25)); }
  X = X.map(function (v) { return Math.round(v * 100) / 100; }); Y = Y.map(function (v) { return Math.round(v * 100) / 100; });
  var S = { lr: 0.1, bs: 4, w: 0, b: 0, epoch: 1, batch: 0, ph: -1, tot: 0, cnt: 0, hist: [], cur: null };
  var PH = ["grabar", "fallo", "gradiente", "corregir", "apuntar"];

  function nb() { return X.length / S.bs; }
  function batchIdx() { var r = [], k; for (k = 0; k < S.bs; k++) r.push(S.batch * S.bs + k); return r; }
  function compute() {
    var idx = batchIdx(), pred = [], l = 0, gw = 0, gb = 0;
    idx.forEach(function (k) { var p = S.w * X[k] + S.b; pred.push(p); l += (p - Y[k]) * (p - Y[k]); gw += 2 * (p - Y[k]) * X[k]; gb += 2 * (p - Y[k]); });
    return { idx: idx, pred: pred, loss: l / idx.length, gw: gw / idx.length, gb: gb / idx.length };
  }
  function reset(full) {
    S.w = 0; S.b = 0; S.epoch = 1; S.batch = 0; S.ph = -1; S.tot = 0; S.cnt = 0; S.hist = []; S.cur = null;
    if (full) update();
  }
  function advance() {
    if (S.epoch > 12) return;
    if (S.ph === -1 || S.ph === 4) {                       // empieza un lote nuevo
      if (S.ph === 4) {
        S.batch++;
        if (S.batch >= nb()) {                              // fin de época: result() y reset_state()
          S.hist.push(S.tot / S.cnt); S.epoch++; S.batch = 0; S.tot = 0; S.cnt = 0; S.ph = -1; S.cur = null; return;
        }
      }
      S.ph = 0; S.cur = compute(); return;
    }
    S.ph++;
    var c = S.cur;
    if (S.ph === 3) { S.w -= S.lr * c.gw; S.b -= S.lr * c.gb; }          // apply_gradients
    if (S.ph === 4) { S.tot += c.loss; S.cnt++; }                         // Mean.update_state(loss)
  }

  var ui = api.controls(root);
  ui.slider({ label: "Tamaño del paso (learning rate)", min: 0.02, max: 0.4, step: 0.02, value: S.lr, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { S.lr = v; update(); } });
  ui.segmented({ label: "Películas por lote (batch_size)", value: 4, options: [[2, "2"], [4, "4"], [8, "8"]], onChange: function (v) { S.bs = v; reset(true); } });
  ui.button("Paso ▶", function () { advance(); update(); }, "primary");
  ui.button("Lote entero", function () {
    var e = S.epoch; if (S.ph === 4 || S.ph === -1) advance(); while (S.ph !== 4 && S.epoch === e) advance(); update();
  });
  ui.button("Época entera", function () { var e = S.epoch; while (S.epoch === e && S.epoch <= 12) advance(); update(); }, "warm");
  ui.button("Empezar de cero", function () { reset(true); });
  var out = api.readout(root);
  var vA = api.view(root, { aspect: 1.75, minH: 250, maxH: 340, label: "Arriba, las cinco piezas del bucle; debajo, las películas (puntos), la recta del modelo y el lote en curso" });
  var pA = api.plot(vA, { xr: [-2, 2], yr: [-3, 6], xticks: 4, yticks: 3, xlabel: "duración de la película (centrada)", ylabel: "nota", pad: { l: 34, r: 12, t: 46, b: 32 }, xfmt: function (v) { return +v.toFixed(0); }, yfmt: function (v) { return Math.round(v); } });
  var vB = api.view(root, { aspect: 4.2, minH: 110, maxH: 150, label: "Pérdida media de cada época (lo que apunta la libreta Mean)" });
  var pB = api.plot(vB, { xr: [0, 12], yr: [0, 1], xticks: 6, yticks: 2, xlabel: "época", pad: { l: 40, r: 12, t: 20, b: 32 } });

  function f2(v) { return (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace("-", "−").replace(".", ","); }
  function drawA(ctx, w, h, C) {
    pA.axes(ctx);
    var bx = pA.box, k, cur = S.cur, inB = {};
    if (cur && S.ph >= 0) cur.idx.forEach(function (q) { inB[q] = true; });
    ctx.save(); pA.clip(ctx);
    if (cur && S.ph >= 1 && S.ph <= 2) cur.idx.forEach(function (q) { var p = cur.pred[cur.idx.indexOf(q)]; D.line(ctx, pA.x(X[q]), pA.y(Y[q]), pA.x(X[q]), pA.y(p), C.terracota, 2); });
    D.line(ctx, pA.x(-2), pA.y(-3), pA.x(2), pA.y(5), C.muted, 1, [4, 4]);
    D.line(ctx, pA.x(-2), pA.y(S.w * -2 + S.b), pA.x(2), pA.y(S.w * 2 + S.b), C.cobalto, 2.5);
    ctx.restore();
    for (k = 0; k < X.length; k++) {
      if (inB[k]) D.circle(ctx, pA.x(X[k]), pA.y(Y[k]), 6, C.terracota, C.ink, 1.5);
      else D.circle(ctx, pA.x(X[k]), pA.y(Y[k]), 5, C.paper, C.muted, 1.8);
    }
    // las cinco piezas, a todo lo ancho: número arriba, nombre debajo
    var x0 = 4, cw = (w - 8) / PH.length, j;
    for (j = 0; j < PH.length; j++) {
      var on = S.ph === j, done = S.ph > j;
      D.rect(ctx, x0 + j * cw + 2, 4, cw - 4, 32, on ? C.terracota : (done ? C.olivaWash : C.surface), on ? C.ink : (done ? C.oliva : C.line), on ? 2 : 1);
      D.text(ctx, String(j + 1), x0 + j * cw + cw / 2, 16, { align: "center", size: 11, weight: 700, color: on ? C.paper : C.ink2 });
      D.text(ctx, PH[j], x0 + j * cw + cw / 2, 30, { align: "center", size: 11, weight: on ? 700 : 500, color: on ? C.paper : C.ink2 });
    }
    D.text(ctx, "gris discontinua: la nota «de verdad»", bx.x + 6, bx.y + 14, { size: 11, color: C.muted });
    D.text(ctx, "modelo: nota = " + f2(S.w) + "·x + " + f2(S.b), bx.x + bx.w - 6, bx.y + bx.h - 8, { align: "right", size: 12, color: C.cobaltoInk, weight: 600 });
  }
  function drawB(ctx, w, h, C) {
    pB.yr = [0, Math.max(1, S.hist.length ? S.hist[0] * 1.1 : 1)];
    pB.axes(ctx);
    var pts = S.hist.map(function (v, k) { return [pB.x(k + 1), pB.y(v)]; });
    D.path(ctx, pts, C.cobalto, 2.4);
    S.hist.forEach(function (v, k) { D.circle(ctx, pB.x(k + 1), pB.y(v), 3.5, C.cobalto); });
    D.text(ctx, "fallo medio de cada época (lo que apunta Mean)", pB.box.x + pB.box.w - 4, 12, { align: "right", size: 11, color: C.muted });
  }
  vA.draw(drawA); vB.draw(drawB);

  function update() {
    var c = S.cur, ph = S.ph, s = "";
    var pasos = (S.epoch - 1) * nb() + S.batch + (ph >= 3 ? 1 : 0);
    var head = "Época <b>" + Math.min(S.epoch, 12) + " de 12</b> · lote <b>" + (S.batch + 1) + " de " + nb() + "</b> · el optimizador ha corregido la recta <b>" + pasos + "</b> " + (pasos === 1 ? "vez" : "veces") + ".<br>";
    if (S.epoch > 12) s = "<span class='good'>✓ <b>12 épocas completadas.</b></span> Pulsa «Empezar de cero» para repetir.";
    else if (ph === -1) s = "Todo listo. La libreta <b>Mean</b> está a cero. Pulsa <b>Paso ▶</b> para empezar el lote " + (S.batch + 1) + ".";
    else {
      if (ph === 0) s = "<b>Pieza 1 · Grabar.</b> Se enciende la cinta (<code>GradientTape</code>) y se coge el lote: las <b>" + S.bs + " películas naranjas</b>. Desde ahora, todas las cuentas quedan grabadas.";
      if (ph === 1) s = "<b>Pieza 2 · Predecir y medir el fallo.</b> La recta azul predice una nota para cada película naranja; las rayitas naranjas son lo que falla. La media de esos fallos al cuadrado es la pérdida: <b>" + f2(c.loss) + "</b>.";
      if (ph === 2) s = "<b>Pieza 3 · Rebobinar.</b> <code>tape.gradient</code> recorre la grabación hacia atrás y dice hacia dónde sube el fallo: gradiente de w = <b>" + f2(c.gw) + "</b>, de b = <b>" + f2(c.gb) + "</b>. La recta <b>todavía no se ha movido</b>.";
      if (ph === 3) s = "<b>Pieza 4 · Corregir.</b> <code>apply_gradients</code> da el paso: peso nuevo = peso − " + f2(S.lr) + " × gradiente. <span class='good'>✓ La recta azul se mueve: ahora w = <b>" + f2(S.w) + "</b>, b = <b>" + f2(S.b) + "</b>.</span>";
      if (ph === 4) s = "<b>Pieza 5 · Apuntar.</b> La libreta <b>Mean</b> suma la pérdida de este lote (" + f2(c.loss) + ") y lleva una media de <b>" + f2(S.tot / S.cnt) + "</b>. La recta no cambia: apuntar no toca el modelo. " + (S.batch + 1 >= nb() ? "Era el último lote: el siguiente paso <b>cierra la época</b> y pone un punto en la gráfica de abajo." : "El siguiente paso empieza el lote " + (S.batch + 2) + ".");
    }
    var last = S.hist.length ? "<br>Fallo medio de la última época: <b>" + f2(S.hist[S.hist.length - 1]) + "</b>." : "";
    out.set(head + s + last);
    vA.redraw(); vB.redraw();
  }
  update();
});
