/* Experimento: el gradiente que viaja hacia atrás en el tiempo se multiplica por un factor en CADA paso.
   Se compara una RNN simple (factor = w·tanh') con la puerta de olvido de una LSTM (factor = f). Escala logarítmica. */
Lab.register("curso2/c2m4-gradiente-tiempo", function (root, api) {
  var D = api.d, C0 = api.colors();
  var S = { fr: 0.9, fl: 0.98, L: 50 };

  function n(v, k) { return v.toFixed(k).replace(".", ",").replace("-", "−"); }
  function sci(v) {
    if (v === 0) return "0";
    var e = v.toExponential(1).split("e"), ex = parseInt(e[1], 10);
    return n(parseFloat(e[0]), 1) + "·10<sup>" + String(ex).replace("-", "−") + "</sup>";
  }
  function sup(e) { var m = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" }; return String(e).split("").map(function (c) { return m[c] || c; }).join(""); }
  function val(v) {
    if (v >= 0.01 && v < 1000) return n(v, v >= 100 ? 0 : v >= 1 ? 2 : v >= 0.1 ? 2 : 3);
    if (v >= 1000 && v < 1e6) return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
    return sci(v);
  }
  function lg(factor, k) { return k * Math.log10(factor); }

  var ui = api.controls(root), out = api.readout(root);
  var view = api.view(root, { aspect: 1.9, minH: 250, maxH: 380, label: "Tamaño del gradiente al retroceder en el tiempo, en escala logarítmica, para una RNN simple y para una LSTM" });
  var po = { xr: [0, S.L], yr: [-12, 4], xticks: 5, yticks: 8, xlabel: "capítulos (pasos) hacia atrás desde el final de la serie", ylabel: "tamaño del gradiente", pad: { l: 54, r: 14, t: 14, b: 40 },
    xfmt: function (v) { return Math.round(v); }, yfmt: function (v) { var e = Math.round(v); return e === 0 ? "1" : e > 0 && e <= 3 ? String(Math.pow(10, e)) : e < 0 && e >= -2 ? "0," + "0".repeat(-e - 1) + "1" : "10" + sup(e); } };
  var plot = api.plot(view, po);
  out.el.style.fontSize = "clamp(.72rem, 2.7vw, .84rem)";
  ui.slider({ label: "Factor por paso de la RNN simple (w · tanh′)", min: 0.3, max: 1.6, step: 0.01, value: S.fr, fmt: function (v) { return n(v, 2); }, onInput: function (v) { S.fr = v; update(); } });
  ui.slider({ label: "Puerta de olvido f de la LSTM", min: 0.5, max: 1, step: 0.005, value: S.fl, fmt: function (v) { return n(v, 3); }, onInput: function (v) { S.fl = v; update(); } });
  ui.slider({ label: "Capítulos de la serie (pasos)", min: 5, max: 100, step: 1, value: S.L, fmt: function (v) { return v; }, onInput: function (v) { S.L = v; update(); } });

  function bounds() {
    var vals = [lg(S.fr, S.L), lg(S.fl, S.L), 0], lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    lo = Math.min(-2, Math.floor(lo) - 1); hi = Math.max(1, Math.ceil(hi) + 1);
    var span = hi - lo, step = span > 24 ? 6 : span > 12 ? 3 : span > 6 ? 2 : 1;
    lo = step * Math.floor(lo / step); hi = step * Math.ceil(hi / step);
    return [lo, hi, step];
  }
  function line(ctx, factor, color, w) {
    var pts = [], k, b = plot.box;
    for (k = 0; k <= S.L; k++) pts.push([plot.x(k), plot.y(lg(factor, k))]);
    ctx.save(); plot.clip(ctx); D.path(ctx, pts, color, w); ctx.restore();
  }
  function draw(ctx, w, h, C) {
    var bd = bounds();
    plot.xr = [0, S.L]; plot.yr = [bd[0], bd[1]]; po.yticks = (bd[1] - bd[0]) / bd[2]; po.xticks = S.L <= 20 ? S.L : 5;
    plot.axes(ctx);
    var b = plot.box;
    D.line(ctx, b.x, plot.y(0), b.x + b.w, plot.y(0), C.muted, 1.5, [5, 4]);
    D.line(ctx, b.x, plot.y(-2), b.x + b.w, plot.y(-2), C.line, 1, [2, 3]);
    D.text(ctx, "1 % (casi olvidado)", b.x + 6, plot.y(-2) - 4, { size: 11, color: C.muted });
    line(ctx, S.fr, C.terracota, 2.6);
    line(ctx, S.fl, C.cobalto, 2.6);
    var yr = plot.y(Math.max(bd[0], Math.min(bd[1], lg(S.fr, S.L)))), yl = plot.y(Math.max(bd[0], Math.min(bd[1], lg(S.fl, S.L))));
    D.circle(ctx, b.x + b.w, yr, 5, C.terracota, C.paper, 1.5);
    D.circle(ctx, b.x + b.w, yl, 5, C.cobalto, C.paper, 1.5);
  }
  function pasos(f) {
    if (f < 0.9995) return "Baja al 1 % en <b>" + Math.ceil(Math.log(0.01) / Math.log(f)) + "</b> pasos.";
    if (f > 1.0005) return "Se multiplica por 100 en <b>" + Math.ceil(Math.log(100) / Math.log(f)) + "</b> pasos.";
    return "Se mantiene igual.";
  }
  function update() {
    view.redraw();
    var gr = Math.pow(S.fr, S.L), gl = Math.pow(S.fl, S.L);
    var msg;
    if (S.fr < 0.9995) msg = gr < 0.01 ? "<span class='bad'>⚠ A la RNN simple casi no le llega nada de los primeros capítulos: no puede aprender de ellos (el gradiente se desvanece).</span>" : "<span class='good'>✓ Con tan pocos pasos, a la RNN simple aún le llega señal.</span>";
    else if (S.fr > 1.0005) msg = "<span class='bad'>⚠ A la RNN simple le llega un gradiente enorme: los pesos darán saltos descontrolados (el gradiente explota).</span>";
    else msg = "<span class='good'>✓ Factor 1 exacto: el gradiente llega intacto (en la práctica es casi imposible mantenerlo).</span>";
    out.set("<b>RNN simple</b>: en cada paso hacia atrás el gradiente se multiplica por " + n(S.fr, 2) + ". Tras " + S.L + " capítulos queda " + n(S.fr, 2) + "<sup>" + S.L + "</sup> = <b>" + val(gr) + "</b>. " + pasos(S.fr) +
      "<br><b>LSTM</b> (puerta de olvido f = " + n(S.fl, 3) + "): " + n(S.fl, 3) + "<sup>" + S.L + "</sup> = <b>" + val(gl) + "</b>. " + pasos(S.fl) +
      "<br>" + msg);
  }
  view.draw(draw); update();
});
