/* Experimento: KNN. Frontera de decisión según K y según si escalamos o no las variables. */
Lab.register("curso1/c1m3-knn", function (root, api) {
  var D = api.d, M = api.math;
  var K = 5, scaled = false, seed = 8, train, test, q = { a: 55, s: 70000 };
  var AR = [18, 70], SR = [10000, 150000], mA, sA, mS, sS;

  function gen() {
    var r = api.rng(seed), t = api.rng(900 + seed), i;
    function one(rr) {
      var age = Math.round(rr.range(18, 70)), sal = Math.round(rr.range(18000, 142000) / 1000) * 1000;
      var cls = age > 43 ? 1 : 0; if (rr.next() < 0.08) cls = 1 - cls;
      return { a: age, s: sal, c: cls };
    }
    train = []; test = [];
    for (i = 0; i < 60; i++) train.push(one(r));
    for (i = 0; i < 300; i++) test.push(one(t));
    mA = M.mean(train.map(function (p) { return p.a; })); sA = M.std(train.map(function (p) { return p.a; }));
    mS = M.mean(train.map(function (p) { return p.s; })); sS = M.std(train.map(function (p) { return p.s; }));
  }
  function dist(a, s, p) {
    var da = a - p.a, ds = s - p.s;
    if (scaled) { da /= sA; ds /= sS; }
    return Math.sqrt(da * da + ds * ds);
  }
  function neighbors(a, s) {
    return train.map(function (p) { return { p: p, d: dist(a, s, p) }; }).sort(function (x, y) { return x.d - y.d; }).slice(0, K);
  }
  function vote(ns) { var c1 = 0; ns.forEach(function (n) { c1 += n.p.c; }); return { c1: c1, c0: ns.length - c1, pred: c1 * 2 > ns.length ? 1 : (c1 * 2 < ns.length ? 0 : (ns[0].p.c)) }; }
  function predict(a, s) { return vote(neighbors(a, s)).pred; }
  function acc(set) { var ok = 0; set.forEach(function (p) { if (predict(p.a, p.s) === p.c) ok++; }); return ok / set.length; }

  var ui = api.controls(root);
  ui.segmented({ label: "1 · ¿Cómo se mide la distancia?", options: [[false, "Sin escalar"], [true, "Escalado"]], value: scaled, onChange: function (v) { scaled = v; update(); } });
  ui.slider({ label: "2 · K: cuántas series vecinas votan", min: 1, max: 31, step: 1, value: K, onInput: function (v) { K = v; update(); } });
  ui.button("Generar otras series", function () { seed += 3; gen(); update(); });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.5, minH: 280, drag: true, label: "Series según la duración de sus capítulos y su número de reseñas; el color del fondo es la predicción de KNN y puedes arrastrar la serie nueva" });
  var plot = api.plot(view, { xr: AR, yr: SR, xticks: 4, yticks: 5, xlabel: "duración de los capítulos (minutos) →", ylabel: "reseñas (en miles) →", pad: { l: 46, r: 12, t: 10, b: 38 },
    xfmt: function (v) { return Math.round(v); }, yfmt: function (v) { return Math.round(v / 1000); } });

  function draw(ctx, w, h, C) {
    plot.axes(ctx);
    var b = plot.box, cs = 8, nx = Math.ceil(b.w / cs), ny = Math.ceil(b.h / cs), i, j;
    ctx.save(); plot.clip(ctx);
    for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) {
      var px = b.x + i * cs, py = b.y + j * cs;
      ctx.fillStyle = predict(plot.ix(px + cs / 2), plot.iy(py + cs / 2)) ? C.terracotaWash : C.cobaltoWash;
      ctx.fillRect(px, py, cs + 0.6, cs + 0.6);
    }
    var ns = neighbors(q.a, q.s), set = {};
    ns.forEach(function (n) { set[train.indexOf(n.p)] = 1; D.line(ctx, plot.x(q.a), plot.y(q.s), plot.x(n.p.a), plot.y(n.p.s), C.ink, 1.2, [3, 3]); });
    train.forEach(function (p, idx) { D.circle(ctx, plot.x(p.a), plot.y(p.s), set[idx] ? 6.5 : 4.5, p.c ? C.terracota : C.cobalto, set[idx] ? C.ink : C.paper, set[idx] ? 2 : 1.2); });
    var v = vote(ns);
    D.circle(ctx, plot.x(q.a), plot.y(q.s), 9, v.pred ? C.terracota : C.cobalto, C.ink, 3);
    ctx.restore();
    D.rect(ctx, b.x, b.y, b.w, b.h, null, C.ink, 1.5);
  }
  function update() {
    view.redraw();
    var pc = function (x) { return (x * 100).toFixed(1).replace(".", ",") + " %"; };
    var ns = neighbors(q.a, q.s), v = vote(ns), tr = acc(train), te = acc(test), ages = ns.map(function (n) { return n.p.a; });
    var txt = "Serie nueva: capítulos de <b>" + Math.round(q.a) + " min</b> y <b>" + Math.round(q.s / 1000) + " mil</b> reseñas. " +
      (K === 1 ? "Vota <b>la serie más parecida</b> (capítulos de " + ages[0] + " min): " : "Votan las <b>" + K + " series más parecidas</b> (capítulos de " + Math.min.apply(null, ages) + " a " + Math.max.apply(null, ages) + " min): ") +
      "<b>" + v.c0 + "</b> la terminan y <b>" + v.c1 + "</b> la abandonan → predicción: <b>" + (v.pred ? "la abandonará" : "la terminará") + "</b>.<br>" +
      "Acierta el <b>" + pc(te) + "</b> de 300 series nuevas (y el " + pc(tr) + " de las 60 que ya conoce" + (K === 1 ? ": con K = 1 siempre es 100 %, porque cada serie es su propia vecina" : "") + ").";
    if (!scaled) txt += "<br><span class='bad'>⚠ Sin escalar, las reseñas (decenas de miles) deciden casi toda la distancia: los «vecinos» son series con reseñas parecidas aunque duren muy distinto. Por eso el fondo sale en franjas horizontales.</span>";
    else if (K <= 2) txt += "<br><span class='bad'>⚠ Con tan pocos vecinos, cada serie rara crea su propia isla de color: el modelo copia casos sueltos.</span>";
    else txt += "<br><span class='good'>✓ Escalado, minutos y reseñas pesan lo mismo y KNN encuentra la frontera real: las series de más de unos 43 min se abandonan.</span>";
    out.set(txt);
  }
  function move(px, py) {
    if (!plot.inside(px, py)) return;
    q.a = M.clamp(plot.ix(px), AR[0], AR[1]); q.s = M.clamp(plot.iy(py), SR[0], SR[1]); update();
  }
  view.pointer({ down: move, drag: move });
  gen(); view.draw(draw); update();
});
