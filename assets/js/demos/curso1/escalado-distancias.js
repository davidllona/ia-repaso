/* Experimento: sin escalar, la variable con números grandes decide TODO en una distancia. */
Lab.register("curso1/escalado-distancias", function (root, api) {
  var M = api.math, r = api.rng(21), people = [], i;
  for (i = 0; i < 46; i++) people.push({ age: Math.round(r.range(18, 70)), sal: Math.round(r.range(16000, 150000) / 1000) * 1000 });
  var q = { age: 30, sal: 60000 }, K = 4, scaled = false;
  var mAge = M.mean(people.map(function (p) { return p.age; })), sAge = M.std(people.map(function (p) { return p.age; }));
  var mSal = M.mean(people.map(function (p) { return p.sal; })), sSal = M.std(people.map(function (p) { return p.sal; }));

  var ui = api.controls(root), out = api.readout(root);
  var view = api.view(root, { aspect: 1.55, drag: true, minH: 300, label: "Usuarios según edad y minutos vistos al año, con los K más parecidos al usuario marcado" });
  var plot = api.plot(view, { xr: [15, 75], yr: [10000, 160000], xlabel: "Edad (años)", ylabel: "Minutos vistos al año", xticks: 6, yticks: 5,
    yfmt: function (v) { return Math.round(v / 1000) + "k"; }, xfmt: function (v) { return Math.round(v); }, pad: { l: 52, r: 14, t: 12, b: 38 } });
  ui.segmented({ label: "1 · ¿Cómo medimos la distancia?", options: [[false, "Sin escalar"], [true, "Con StandardScaler"]], value: false, onChange: function (v) { scaled = v; update(); } });
  ui.slider({ label: "Cuántos vecinos buscamos (K)", min: 1, max: 8, step: 1, value: K, onInput: function (v) { K = v; update(); } });

  function dist(p) {
    var da = p.age - q.age, ds = p.sal - q.sal;
    if (scaled) { da /= sAge; ds /= sSal; }
    return { d: Math.sqrt(da * da + ds * ds), a2: da * da, s2: ds * ds };
  }
  function neigh() {
    return people.map(function (p) { var x = dist(p); return { p: p, d: x.d, a2: x.a2, s2: x.s2 }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, K);
  }
  function draw(ctx, w, h, C) {
    var D = api.d, ns = neigh(), set = {};
    plot.axes(ctx);
    ns.forEach(function (n) { set[people.indexOf(n.p)] = 1; });
    ns.forEach(function (n) { D.line(ctx, plot.x(q.age), plot.y(q.sal), plot.x(n.p.age), plot.y(n.p.sal), C.terracota, 1.5, [4, 3]); });
    people.forEach(function (p, idx) {
      D.circle(ctx, plot.x(p.age), plot.y(p.sal), set[idx] ? 6.5 : 4.5, set[idx] ? C.cobalto : C.muted, C.paper, 1);
    });
    D.circle(ctx, plot.x(q.age), plot.y(q.sal), 9, C.terracota, C.ink, 2.5);
    D.text(ctx, "tú", plot.x(q.age), plot.y(q.sal) - 14, { size: 12, align: "center", weight: 600, color: C.terracotaInk });
  }
  function update() {
    view.redraw();
    var ns = neigh(), a = 0, s = 0;
    ns.forEach(function (n) { a += n.a2; s += n.s2; });
    var pa = 100 * a / (a + s || 1);
    var ages = ns.map(function (n) { return n.p.age; }), minA = Math.min.apply(null, ages), maxA = Math.max.apply(null, ages);
    var f1 = function (v) { return v.toFixed(1).replace(".", ","); };
    out.set("Tú (punto naranja): <b>" + Math.round(q.age) + " años</b> y <b>" + Math.round(q.sal / 1000) + ".000 minutos</b> vistos al año. Tus " + K + " vecinos más parecidos tienen de <b>" + minA + "</b> a <b>" + maxA + " años</b>.<br>" +
      "De la distancia a esos vecinos, la <b>edad</b> aporta el <b>" + f1(pa) + " %</b> y los <b>minutos</b> el <b>" + f1(100 - pa) + " %</b>.<br>" +
      (!scaled && pa < 5 ? "<span class='bad'>⚠ La edad casi no cuenta: 10 años de diferencia pesan menos que 100 minutos. El modelo solo «ve» los minutos.</span>" : scaled ? "<span class='good'>✓ Con las dos columnas en la misma escala, las dos influyen: tus vecinos se parecen a ti en edad y en minutos.</span>" : ""));
  }
  function move(px, py) {
    if (!plot.inside(px, py)) return;
    q.age = M.clamp(plot.ix(px), 15, 75); q.sal = M.clamp(plot.iy(py), 10000, 160000); update();
  }
  view.pointer({ down: move, drag: move });
  view.draw(draw); update();
});
