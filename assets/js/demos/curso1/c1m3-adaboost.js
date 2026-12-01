/* Experimento: AdaBoost con stumps. Los puntos mal clasificados ganan peso y el siguiente stump se fija en ellos. */
Lab.register("curso1/c1m3-adaboost", function (root, api) {
  var D = api.d, M = api.math;
  var T = 0, MAXT = 12, pts = [], rounds = [], seed = 3, w0;
  var NAMES = ["acción", "humor"];

  function gen() {
    var r = api.rng(seed), i, n = 34; pts = [];
    for (i = 0; i < n; i++) { var x = r.range(0.5, 9.5), y = r.range(0.5, 9.5); pts.push([x, y, (x + y - 10 + r.normal(0, 1.4)) > 0 ? 1 : -1]); }
    train();
  }
  function hs(st, p) { return p[st.f] <= st.t ? st.s : -st.s; }
  function bestStump(w) {
    var best = null, f, i, s, n = pts.length;
    for (f = 0; f < 2; f++) {
      var vals = pts.map(function (p) { return p[f]; }).sort(function (a, b) { return a - b; });
      for (i = 0; i < n - 1; i++) {
        if (vals[i] === vals[i + 1]) continue;
        var t = (vals[i] + vals[i + 1]) / 2;
        for (s = -1; s <= 1; s += 2) {
          var st = { f: f, t: t, s: s }, e = 0;
          for (var k = 0; k < n; k++) if (hs(st, pts[k]) !== pts[k][2]) e += w[k];
          if (!best || e < best.e - 1e-12) best = { f: f, t: t, s: s, e: e };
        }
      }
    }
    return best;
  }
  function train() {
    var n = pts.length, w = pts.map(function () { return 1 / n; }), t, k;
    w0 = w.slice(); rounds = [];
    for (t = 0; t < MAXT; t++) {
      var st = bestStump(w), e = Math.max(st.e, 1e-10), a = 0.5 * Math.log((1 - e) / e), wn = w.slice(), z = 0;
      for (k = 0; k < n; k++) { wn[k] = w[k] * Math.exp(-a * pts[k][2] * hs(st, pts[k])); z += wn[k]; }
      for (k = 0; k < n; k++) wn[k] /= z;
      var wrongBefore = 0, wrongAfter = 0;
      for (k = 0; k < n; k++) if (hs(st, pts[k]) !== pts[k][2]) wrongAfter += wn[k];
      rounds.push({ st: st, e: st.e, a: a, w: wn, wrongAfter: wrongAfter });
      w = wn;
    }
  }
  function score(p, k) { var s = 0; for (var i = 0; i < k; i++) s += rounds[i].a * hs(rounds[i].st, p); return s; }
  function accEns(k) { var ok = 0; pts.forEach(function (p) { if ((score(p, k) > 0 ? 1 : -1) === p[2]) ok++; }); return ok / pts.length; }

  var ui = api.controls(root), sT;
  ui.button("Siguiente ronda", function () { T = Math.min(MAXT, T + 1); sT.set(T, true); update(); }, "primary");
  sT = ui.slider({ label: "Rondas hechas (stumps entrenados)", min: 0, max: MAXT, step: 1, value: T, onInput: function (v) { T = v; update(); } });
  ui.button("Generar otras películas", function () { seed += 4; gen(); update(); });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.45, minH: 290, label: "Películas según su nivel de acción y de humor: las que le gustan a Ana y las que no; el tamaño del punto es su peso y el fondo es la decisión del conjunto de stumps" });
  var plot = api.plot(view, { xr: [0, 10], yr: [0, 10], xticks: 5, yticks: 5, grid: false, xlabel: "nivel de acción →", ylabel: "nivel de humor →", pad: { l: 26, r: 10, t: 10, b: 36 }, xfmt: function () { return ""; }, yfmt: function () { return ""; } });
  var tb = api.table(root, ["Ronda", "Pregunta del stump", "Error ε", "Voto α"]);

  function draw(ctx, w, h, C) {
    plot.axes(ctx);
    var b = plot.box, cs = 7, nx = Math.ceil(b.w / cs), ny = Math.ceil(b.h / cs), i, j;
    ctx.save(); plot.clip(ctx);
    if (T > 0) for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) {
      var px = b.x + i * cs, py = b.y + j * cs, sc = score([plot.ix(px + cs / 2), plot.iy(py + cs / 2)], T);
      ctx.fillStyle = sc > 0 ? C.terracotaWash : C.cobaltoWash; ctx.fillRect(px, py, cs + 0.6, cs + 0.6);
    }
    var wt = T === 0 ? w0 : rounds[T - 1].w, last = T > 0 ? rounds[T - 1].st : null;
    if (last) { if (last.f === 0) D.line(ctx, plot.x(last.t), b.y, plot.x(last.t), b.y + b.h, C.ink, 2.6, [7, 4]); else D.line(ctx, b.x, plot.y(last.t), b.x + b.w, plot.y(last.t), C.ink, 2.6, [7, 4]); }
    pts.forEach(function (p, k) {
      var r = Math.min(15, 3.5 + 5.5 * Math.sqrt(wt[k] * pts.length));
      D.circle(ctx, plot.x(p[0]), plot.y(p[1]), r, p[2] > 0 ? C.terracota : C.cobalto, C.paper, 1.3);
      if (last && hs(last, p) !== p[2]) D.circle(ctx, plot.x(p[0]), plot.y(p[1]), r + 3, null, C.ink, 1.8);
    });
    ctx.restore();
    D.rect(ctx, b.x, b.y, b.w, b.h, null, C.ink, 1.5);
  }
  function fmt(x) { return x.toFixed(3).replace(".", ","); }
  function update() {
    view.redraw();
    var rows = []; for (var t = 0; t < T; t++) { var r = rounds[t], st = r.st; rows.push([t + 1, "¿" + NAMES[st.f] + " ≤ " + st.t.toFixed(1).replace(".", ",") + "? → sí: " + (st.s > 0 ? "le gusta" : "no le gusta"), fmt(r.e), fmt(r.a)]); }
    tb.set(rows);
    var n = pts.length, txt;
    if (T === 0) txt = "Aún no hay ningún stump. Las " + n + " películas pesan lo mismo (1/" + n + " cada una), por eso todos los puntos son iguales. Pulsa <b>Siguiente ronda</b>.";
    else {
      var r2 = rounds[T - 1], wt = r2.w, mx = Math.max.apply(null, wt), fallos = 0;
      pts.forEach(function (p) { if (hs(r2.st, p) !== p[2]) fallos++; });
      txt = "Ronda <b>" + T + "</b>: el stump pregunta <b>¿" + NAMES[r2.st.f] + " ≤ " + r2.st.t.toFixed(1).replace(".", ",") + "?</b> (la línea discontinua) y falla <b>" + fallos + "</b> películas (las del aro). " +
        "Su error es el peso de esas películas: ε = <b>" + fmt(r2.e) + "</b>, así que su voto vale α = <b>" + fmt(r2.a) + "</b>" + " (cuanto menos falla un stump, más vale su voto)." + "<br>" +
        "Las falladas <b>engordan</b> para la siguiente ronda: la película más difícil ya pesa <b>" + (mx * n).toFixed(1).replace(".", ",") + " veces</b> lo que pesaba al principio.<br>" +
        (T === 1 ? "Con este único stump, el conjunto" : "Sumando los votos de los " + T + " stumps, el conjunto") + " acierta el <b>" + (accEns(T) * 100).toFixed(1).replace(".", ",") + " %</b> de estas películas.";
    }
    out.set(txt);
  }
  gen(); view.draw(draw); update();
});
