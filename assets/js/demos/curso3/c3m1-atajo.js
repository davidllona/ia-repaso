/* Experimento: por qué ayuda un atajo (Add) al gradiente. Cadena de L capas con un solo número por capa:
   sin atajo h' = tanh(w·h) → derivada w·(1−tanh²) en cada capa; con atajo h' = h + tanh(w·h) → 1 + w·(1−tanh²).
   Se calcula de verdad ∂h_L/∂h_i como producto de derivadas locales (regla de la cadena). */
Lab.register("curso3/c3m1-atajo", function (root, api) {
  var D = api.d, M = api.math;
  var S = { L: 20, s: 0.6, h0: 0.8, seed: 3, mode: "both" };
  var W;
  var ui = api.controls(root);
  ui.segmented({ label: "1 · Qué líneas ver", value: "both", options: [["both", "Ambas"], ["plain", "Sin atajo"], ["res", "Con atajo"]], onChange: function (v) { S.mode = v; update(); } });
  ui.slider({ label: "2 · Número de capas", min: 2, max: 40, step: 1, value: S.L, onInput: function (v) { S.L = v; make(); update(); } });
  ui.slider({ label: "3 · Tamaño de los pesos (escala)", min: 0.2, max: 1.5, step: 0.05, value: S.s, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { S.s = v; update(); } });
  ui.button("Otros pesos al azar", function () { S.seed++; make(); update(); }, "primary");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.9, minH: 260, maxH: 360, label: "Tamaño del gradiente en cada capa, con y sin atajo, en escala logarítmica" });
  var plot = api.plot(view, { xr: [0, 20], yr: [-8, 2], xticks: 5, yticks: 5, xlabel: "capa (0 = la primera · a la derecha, la salida)", ylabel: "gradiente que llega", pad: { l: 56, r: 12, t: 12, b: 36 },
    xfmt: function (t) { return Math.round(t); }, yfmt: pot });
  var ui2 = api.controls(root);
  ui2.slider({ label: "Valor de entrada h₀", min: 0.1, max: 2, step: 0.1, value: S.h0, fmt: function (v) { return v.toFixed(1).replace(".", ","); }, onInput: function (v) { S.h0 = v; update(); } });

  /* 10^k escrito con superíndices: 1, 10, 10⁻³… */
  function pot(t) {
    var k = Math.round(t), SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
    if (k === 0) return "1"; if (k === 1) return "10";
    return "10" + String(k).split("").map(function (c) { return SUP[c]; }).join("");
  }
  function make() { var r = api.rng(S.seed); W = []; for (var i = 0; i < 40; i++) W.push((r.next() < 0.5 ? -1 : 1) * r.range(0.5, 1.5)); }
  function run(res) {
    var h = S.h0, loc = [], i, th, w;
    for (i = 0; i < S.L; i++) {
      w = W[i] * S.s; th = Math.tanh(w * h);
      var d = w * (1 - th * th);
      loc.push(res ? 1 + d : d);
      h = res ? h + th : th;
    }
    var g = new Array(S.L + 1); g[S.L] = 1;
    for (i = S.L - 1; i >= 0; i--) g[i] = g[i + 1] * loc[i];
    return g;
  }
  function lg(v) { return Math.log10(Math.max(Math.abs(v), 1e-30)); }
  /* número legible: normal si es razonable, y si no m·10^e con superíndice */
  function sci(v) {
    var a = Math.abs(v); if (a === 0) return "0";
    if (a >= 0.01 && a < 1000) return v.toFixed(a < 1 ? 3 : 2).replace(".", ",").replace("-", "−");
    var e = Math.floor(Math.log10(a)), m = v / Math.pow(10, e);
    return (m.toFixed(1).replace(".", ",") + "·" + pot(e)).replace("-", "−");
  }

  function draw(ctx, w, h, C) {
    var P = run(false), R = run(true), lo = 0, hi = 0, i;
    (S.mode !== "res" ? P : []).concat(S.mode !== "plain" ? R : []).forEach(function (v) { var q = lg(v); lo = Math.min(lo, q); hi = Math.max(hi, q); });
    hi = Math.ceil(hi + 0.3); lo = Math.floor(lo - 0.3); lo = hi - Math.max(5, Math.ceil((hi - lo) / 5) * 5);
    plot.xr = [0, S.L]; plot.yr = [lo, hi];
    plot.axes(ctx);
    var z = plot.y(0); ctx.save(); plot.clip(ctx); D.line(ctx, plot.box.x, z, plot.box.x + plot.box.w, z, C.muted, 1.2, [4, 4]); ctx.restore();
    ctx.save(); plot.clip(ctx);
    function line(g, col) { var pts = g.map(function (v, k) { return [plot.x(k), plot.y(lg(v))]; }); D.path(ctx, pts, col, 2.6); pts.forEach(function (p) { D.circle(ctx, p[0], p[1], S.L > 25 ? 2 : 3.5, col, C.paper, 1); }); }
    if (S.mode !== "res") line(P, C.terracota);
    if (S.mode !== "plain") line(R, C.oliva);
    ctx.restore();
  }
  function update() {
    var P = run(false), R = run(true);
    out.set("Con <b>" + S.L + "</b> capas, el aviso «te has equivocado» sale de la última capa con tamaño 1 y llega a la <b>primera</b> así:<br>" +
      "· sin atajo: <b>" + sci(Math.abs(P[0])) + "</b><br>· con atajo: <b>" + sci(Math.abs(R[0])) + "</b>" +
      (Math.abs(P[0]) < 1e-3 ? "<br><span class='bad'>⚠ Sin atajo casi no llega nada: las primeras capas apenas aprenden (el gradiente se <b>desvanece</b>).</span>" : "") +
      (Math.abs(R[0]) > 1e-2 && Math.abs(R[0]) < 10 ? "<br><span class='good'>✓ Con atajo, cada capa multiplica por 1 + algo pequeño ≈ 1: el gradiente llega vivo.</span>"
        : Math.abs(R[0]) >= 10 ? "<br><span class='bad'>⚠ Con estos pesos, hasta con atajo el gradiente se multiplica por " + sci(Math.abs(R[0])) + ": crece demasiado (<b>explota</b>). El atajo ayuda, pero no es una garantía.</span>"
        : "<br><span class='bad'>⚠ Con estos pesos, hasta con atajo el gradiente se encoge mucho. El atajo ayuda, pero no es una garantía.</span>"));
    view.redraw();
  }
  make(); view.draw(draw); update();
});
