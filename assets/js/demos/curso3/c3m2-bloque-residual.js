/* Experimento: por qué los gradientes fluyen con atajos (ResNet). Cadena de L capas con tanh y pesos
   aleatorios con semilla. Red plana: cada capa multiplica el gradiente por f' = w·(1 − a²).
   Red residual: y = x + F(x), cada capa lo multiplica por 1 + f'. Se calcula de verdad (forward + backward). */
Lab.register("curso3/c3m2-bloque-residual", function (root, api) {
  var MAXL = 60, st = { L: 20, sigma: 0.6, seed: 3 };
  var W = [], i;

  function genW() { var r = api.rng(st.seed); W = []; for (i = 0; i < MAXL; i++) W.push(r.normal(0, 1)); }
  genW();

  /* devuelve para cada capa l (1..L) el módulo del gradiente d(salida)/d(entrada de la capa l) */
  function run(residual) {
    var a = [0.5], f = [], l, x = 0.5;
    for (l = 0; l < st.L; l++) {
      var w = W[l] * st.sigma, t = Math.tanh(w * x);
      f.push(w * (1 - t * t));                 /* derivada local de tanh(w·x) respecto a x */
      x = residual ? x + t : t;
      a.push(x);
    }
    var g = new Array(st.L + 1), acc = 1;      /* g[l] = gradiente de la salida respecto a la ENTRADA de la capa l+1 */
    g[st.L] = 1;
    for (l = st.L - 1; l >= 0; l--) { acc *= residual ? (1 + f[l]) : f[l]; g[l] = acc; }
    return { g: g, out: x };
  }

  var ui = api.controls(root);
  ui.slider({ label: "1 · Profundidad (número de capas)", min: 2, max: MAXL, step: 1, value: st.L, onInput: function (v) { st.L = v; update(); } });
  ui.slider({ label: "2 · Tamaño de los pesos (escala σ)", min: 0.2, max: 1.4, step: 0.1, value: st.sigma, fmt: function (v) { return v.toFixed(1).replace(".", ","); }, onInput: function (v) { st.sigma = v; update(); } });
  ui.button("Otros pesos al azar", function () { st.seed += 1; genW(); update(); }, "primary");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.7, minH: 260, maxH: 380, label: "Gradiente (escala logarítmica) que llega a cada capa, red plana frente a red con atajos" });
  /* 10^k con superíndices */
  function pot(t) {
    var k = Math.round(t), SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
    if (k === 0) return "1"; if (k === 1) return "10";
    return "10" + String(k).split("").map(function (c) { return SUP[c]; }).join("");
  }
  var plot = api.plot(view, { xr: [1, 20], yr: [-40, 10], pad: { l: 52, r: 12, t: 22, b: 40 }, xticks: 5, yticks: 5, xlabel: "capa (1 = la primera · a la derecha, la salida)", ylabel: "gradiente que llega", yfmt: pot, xfmt: function (t) { return Math.round(t); } });

  view.draw(function (ctx, w, h, C) {
    var D = api.d, P = run(false), R = run(true), l;
    plot.xr = [1, Math.max(st.L, 2)];
    var mn = -40, mx = 10;
    plot.yr = [mn, mx];
    plot.axes(ctx);
    ctx.save(); plot.clip(ctx);
    D.line(ctx, plot.x(1), plot.y(0), plot.x(Math.max(st.L, 2)), plot.y(0), C.line, 1, [4, 4]);
    function curve(Q, col) {
      var pts = [];
      for (l = 1; l <= st.L; l++) { var v = Math.abs(Q.g[l - 1]); var lg = v > 0 ? Math.log10(v) : mn; pts.push([plot.x(l), plot.y(Math.max(mn, Math.min(mx, lg)))]); }
      D.path(ctx, pts, col, 2.5);
      pts.forEach(function (p) { D.circle(ctx, p[0], p[1], 2.4, col); });
    }
    curve(P, C.terracota); curve(R, C.oliva);
    ctx.restore();
    D.text(ctx, "Red plana", plot.x(1) + 6, plot.y(mn) - 8, { size: Math.max(11, 11), weight: 600, color: C.terracotaInk });
    D.text(ctx, "Red con atajos (ResNet)", plot.x(Math.max(st.L, 2)) - 6, plot.y(mx) + 14, { size: Math.max(11, 11), weight: 600, align: "right", color: C.olivaInk });
  });

  function sci(v) {
    var a = Math.abs(v); if (a === 0) return "0";
    if (a >= 0.01 && a < 1000) return a.toFixed(a < 1 ? 3 : 2).replace(".", ",");
    var e = Math.floor(Math.log10(a)), m = a / Math.pow(10, e);
    return m.toFixed(1).replace(".", ",") + "·" + pot(e);
  }
  function update() {
    view.redraw();
    var P = run(false), R = run(true), p1 = Math.abs(P.g[0]), r1 = Math.abs(R.g[0]);
    var html = "Con <b>" + st.L + "</b> capas, el aviso de error sale de la última con tamaño 1 y llega a la <b>capa 1</b> así:<br>" +
      "· red plana: <b>" + sci(p1) + "</b><br>· red con atajos: <b>" + sci(r1) + "</b><br>";
    if (p1 < 1e-6 && r1 > 1e-3 && r1 < 1e4) html += "<span class='good'>✓ La red plana casi no recibe señal en las primeras capas; con atajos sigue llegando.</span>";
    else if (r1 >= 1e4) html += "<span class='bad'>⚠ Con pesos grandes, hasta con atajos el gradiente crece sin control: por eso las ResNet reales llevan BatchNorm y pesos pequeños.</span>";
    else if (r1 <= 1e-3) html += "<span class='bad'>⚠ Con estos pesos, también con atajos el aviso llega muy débil.</span>";
    else html += "Con tan pocas capas la diferencia aún es pequeña: sube la profundidad.";
    out.set(html);
  }
  update();
});
