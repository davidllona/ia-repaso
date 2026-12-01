/* Experimento: por qué normalizar las entradas. Descenso de gradiente real sobre una regresión de 2 pesos. */
Lab.register("curso2/c2m2-normalizar", function (root, api) {
  var M = api.math, st = { s: 10, lri: 2, steps: 60, norm: false };
  var LRS = [0.0005, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 0.6];
  var data, mom, WR = [-1, 5];

  var view = api.view(root, { aspect: 1.55, minH: 260, maxH: 400, drag: false, label: "Paisaje de la pérdida en el plano de los dos pesos, con el camino del descenso de gradiente" });
  var plot = api.plot(view, { xr: WR, yr: WR, xticks: 6, yticks: 6, grid: false, xlabel: "peso w₁ (presupuesto)", ylabel: "peso w₂ (días desde estreno)", pad: { l: 44, r: 10, t: 10, b: 36 } });
  var ui = api.controls(root), out = api.readout(root);
  ui.slider({ label: "Cuánto varían los días desde el estreno (el presupuesto varía 1)", min: 1, max: 30, step: 1, value: st.s, onInput: function (v) { st.s = v; moments(); update(); } });
  ui.slider({ label: "learning_rate · tamaño del paso", min: 0, max: LRS.length - 1, step: 1, value: st.lri, fmt: function (v) { return LRS[v]; }, onInput: function (v) { st.lri = v; update(); } });
  ui.slider({ label: "Pasos dibujados", min: 0, max: 150, step: 1, value: st.steps, onInput: function (v) { st.steps = v; update(); } });
  ui.toggle({ label: "Normalizar las entradas (media 0, desviación 1)", value: st.norm, onChange: function (v) { st.norm = v; moments(); update(); } });

  /* Datos: x1 ~ N(0,1), x2 ~ N(0, s). y = 2·x1 + 3·(x2/s) + ruido. */
  function moments() {
    var r = api.rng(8), n = 200, x1 = [], x2 = [], y = [], i, s = st.s;
    for (i = 0; i < n; i++) { var a = r.normal(0, 1), b = r.normal(0, s); x1.push(a); x2.push(b); y.push(2 * a + 3 * b / s + r.normal(0, 0.3)); }
    if (st.norm) {
      var m1 = M.mean(x1), s1 = M.std(x1), m2 = M.mean(x2), s2 = M.std(x2);
      x1 = x1.map(function (v) { return (v - m1) / s1; }); x2 = x2.map(function (v) { return (v - m2) / s2; });
    }
    var A = 0, B = 0, Cc = 0, D = 0, E = 0, F = 0;
    for (i = 0; i < n; i++) { A += x1[i] * x1[i]; B += x1[i] * x2[i]; Cc += x2[i] * x2[i]; D += x1[i] * y[i]; E += x2[i] * y[i]; F += y[i] * y[i]; }
    mom = { A: A / n, B: B / n, C: Cc / n, D: D / n, E: E / n, F: F / n };
    var det = mom.A * mom.C - mom.B * mom.B;
    mom.wopt = [(mom.D * mom.C - mom.E * mom.B) / det, (mom.A * mom.E - mom.B * mom.D) / det];
    mom.lmin = loss(mom.wopt[0], mom.wopt[1]);
  }
  function loss(w1, w2) { return mom.A * w1 * w1 + 2 * mom.B * w1 * w2 + mom.C * w2 * w2 - 2 * mom.D * w1 - 2 * mom.E * w2 + mom.F; }
  function path(n, lr) {
    var w = [0, 0], pts = [[0, 0]], i;
    for (i = 0; i < n; i++) {
      var g1 = 2 * (mom.A * w[0] + mom.B * w[1] - mom.D), g2 = 2 * (mom.B * w[0] + mom.C * w[1] - mom.E);
      w = [w[0] - lr * g1, w[1] - lr * g2]; pts.push(w.slice());
      if (!isFinite(w[0]) || Math.abs(w[0]) > 1e8 || Math.abs(w[1]) > 1e8) break;
    }
    return pts;
  }
  function stepsToGoal(lr) {
    var w = [0, 0], i;
    for (i = 0; i < 4000; i++) {
      if (loss(w[0], w[1]) <= mom.lmin * 1.05 + 0.005) return i;
      var g1 = 2 * (mom.A * w[0] + mom.B * w[1] - mom.D), g2 = 2 * (mom.B * w[0] + mom.C * w[1] - mom.E);
      w = [w[0] - lr * g1, w[1] - lr * g2];
      if (!isFinite(w[0]) || Math.abs(w[0]) > 1e8) return -1;
    }
    return -2;
  }
  function draw(ctx, w, h, C) {
    var D = api.d, b = plot.box, n = 38, cw = b.w / n, ch = b.h / n, i, j, lo = Math.log10(mom.lmin + 1e-3), hi = lo + 3.2;
    plot.axes(ctx);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var wx = plot.ix(b.x + (i + 0.5) * cw), wy = plot.iy(b.y + (j + 0.5) * ch), L = loss(wx, wy);
      var t = Math.max(0, Math.min(1, (Math.log10(Math.max(L, 1e-9)) - lo) / (hi - lo)));
      t = Math.floor(t * 8) / 8;                      // bandas: cada franja es un nivel de pérdida
      ctx.fillStyle = window.C2M2.mix(C.cobaltoWash, C.terracota, t * 0.55); ctx.fillRect(b.x + i * cw - 0.3, b.y + j * ch - 0.3, cw + 0.6, ch + 0.6);
    }
    ctx.save(); plot.clip(ctx);
    var pts = path(st.steps, LRS[st.lri]), px = [], out = false;
    for (i = 0; i < pts.length; i++) {
      if (Math.abs(pts[i][0]) > 40 || Math.abs(pts[i][1]) > 40) { out = true; break; }
      px.push([plot.x(pts[i][0]), plot.y(pts[i][1])]);
    }
    D.path(ctx, px, C.ink, 1.8);
    for (i = 0; i < px.length; i++) if (i % Math.max(1, Math.ceil(px.length / 40)) === 0) D.circle(ctx, px[i][0], px[i][1], 2.6, C.ink, null);
    D.circle(ctx, plot.x(0), plot.y(0), 5.5, C.cobalto, C.paper, 2);
    var last = px[px.length - 1]; D.circle(ctx, last[0], last[1], 5.5, C.terracota, C.paper, 2);
    if (out) D.text(ctx, "¡se sale del gráfico: diverge!", b.x + b.w / 2, b.y + b.h - 10, { align: "center", size: 11.5, weight: 700, color: C.terracotaInk });
    D.text(ctx, "★", plot.x(mom.wopt[0]), plot.y(mom.wopt[1]) + 5, { align: "center", size: 18, color: C.olivaInk, weight: 700 });
    ctx.restore();
    window.C2M2.halo(ctx, "inicio", plot.x(0) - 8, plot.y(0) + 20, { align: "right", size: 11, weight: 600, bg: C.surface });
    D.text(ctx, "inicio", plot.x(0) - 8, plot.y(0) + 20, { align: "right", size: 11, weight: 600, color: C.cobaltoInk });
    D.text(ctx, "★ mínimo", b.x + b.w - 6, b.y + 15, { align: "right", size: 11, weight: 600, color: C.olivaInk });
    D.text(ctx, "más naranja = pérdida alta", b.x + b.w - 6, b.y + 29, { align: "right", size: 11, color: C.ink2 });
  }
  function update() {
    view.redraw();
    var lr = LRS[st.lri], pts = path(st.steps, lr), last = pts[pts.length - 1], L = loss(last[0], last[1]), div = !isFinite(L) || Math.abs(last[0]) > 1e6 || L > 1e6;
    var need = stepsToGoal(lr), needTxt = need === -1 ? "<b>infinitos</b> (nunca llega)" : need === -2 ? "<b>más de 4 000</b>" : "<b>" + need + "</b>";
    var s1 = st.norm ? 1 : 1, s2 = st.norm ? 1 : st.s, cond = Math.pow(s2 / s1, 2);
    out.set((st.norm ? "Entradas <b>normalizadas</b>: las dos varían lo mismo, así que el valle es <b>redondo</b>."
                     : "Entradas <b>sin normalizar</b>: el presupuesto varía 1 y los días " + st.s + ", así que el valle es unas <b>" + cond.toFixed(0) + " veces</b> más largo que ancho.") +
      "<br>Con learning_rate <b>" + lr + "</b>, tras " + (pts.length - 1) + " pasos la pérdida es <b>" + (div ? "infinita (explota)" : L.toFixed(3)) + "</b> (lo mínimo posible es " + mom.lmin.toFixed(3) + "). " +
      "Para llegar casi al mínimo harían falta " + needTxt + " pasos." +
      (div ? "<br><span class='bad'>⚠ El paso es demasiado grande para el peso de los días (la dirección empinada): cada paso se pasa de largo y la pérdida crece.</span>"
           : need >= 0 && need < 40 ? "<br><span class='good'>✓ El valle es casi redondo: un mismo tamaño de paso sirve para los dos pesos y llega enseguida.</span>"
           : "<br><span class='bad'>⚠ Valle muy alargado: con un paso pequeño avanza muy despacio por la dirección larga; con uno grande explota por la empinada. Ningún valor sirve para los dos pesos a la vez.</span>"));
  }
  moments(); view.draw(draw); update();
});
