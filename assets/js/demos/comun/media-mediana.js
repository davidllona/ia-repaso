/* Experimento: un valor extremo arrastra la media, pero casi no mueve la mediana. */
Lab.register("comun/media-mediana", function (root, api) {
  var M = api.math, base = [20, 22, 23, 25, 21, 24], extra = 26;
  var ui = api.controls(root), out = api.readout(root);
  var view = api.view(root, { aspect: 3.0, minH: 210, label: "Recta numérica con las recaudaciones y las posiciones de la media y la mediana" });
  ui.slider({ label: "1 · Recaudación de la película naranja (miles de €)", min: 20, max: 900, step: 1, value: extra,
    fmt: function (v) { return v + " mil €"; }, onInput: function (v) { extra = v; update(); } });
  ui.button("2 · Volver a un valor normal (26)", function () { s.set(26); });
  var s = { set: function (v) { extra = v; ui.el.querySelector("input").value = v; ui.el.querySelector("input").dispatchEvent(new Event("input")); } };

  function data() { return base.concat([extra]); }
  function draw(ctx, w, h, C) {
    var D = api.d, L = 24, R = 24, y0 = h - 74, vals = data(), mean = M.mean(vals), med = M.median(vals);
    function X(v) { return L + v / 950 * (w - L - R); }
    D.line(ctx, L, y0, w - R, y0, C.ink, 2);
    for (var t = 0; t <= 900; t += 100) {
      D.line(ctx, X(t), y0 - 5, X(t), y0 + 5, C.ink, 1.5);
      D.text(ctx, String(t), X(t), y0 + 21, { size: 11, align: "center", color: C.muted, mono: true });
    }
    D.text(ctx, "miles de €", w - R, y0 + 38, { size: 11, align: "right", color: C.ink2 });
    // Los puntos se apilan; el paso se adapta a la altura disponible (la parte superior se reserva para la etiqueta de la mediana)
    var step = M.clamp((y0 - 46) / 7, 9, 14), rad = step < 12 ? 4.5 : 6, stack = {};
    vals.forEach(function (v, i) {
      var key = Math.round(X(v) / 9), k = stack[key] = (stack[key] || 0) + 1;
      D.circle(ctx, X(v), y0 - 10 - (k - 1) * step, rad, i === vals.length - 1 ? C.terracota : C.cobalto, C.paper, 1.5);
    });
    // Mediana: línea continua cobalto que sube hasta arriba, con su etiqueta encima de todos los puntos
    D.line(ctx, X(med), 26, X(med), y0 + 8, C.cobalto, 3);
    D.text(ctx, "mediana " + f1(med), X(med), 16, { size: 12, align: X(med) > w - 70 ? "right" : (X(med) < 70 ? "left" : "center"), color: C.cobaltoInk, weight: 600 });
    // Media: línea de puntos terracota que baja por debajo del eje, con su etiqueta abajo
    D.line(ctx, X(mean), y0 - 6, X(mean), y0 + 46, C.terracota, 3, [6, 3]);
    D.text(ctx, "media " + f1(mean), X(mean), y0 + 62, { size: 12, align: X(mean) > w - 70 ? "right" : (X(mean) < 70 ? "left" : "center"), color: C.terracotaInk, weight: 600 });
  }
  function f1(v) { return v.toFixed(1).replace(".", ","); }
  function update() {
    var vals = data(), mean = M.mean(vals), med = M.median(vals), dif = mean - med;
    view.redraw();
    var orden = vals.slice().sort(function (a, b) { return a - b; });
    out.set("Recaudaciones de las 7 películas (miles de €), de menor a mayor: " + orden.join(", ") + ".<br>" +
      "<b>Media</b> (sumar y dividir entre 7): <b>" + f1(mean) + "</b> · <b>Mediana</b> (el dato del medio, el 4.º): <b>" + f1(med) + "</b>.<br>" +
      (dif < 2 ? "<span class='good'>✓ Con datos parecidos, media y mediana casi coinciden: las dos describen bien una película típica.</span>"
        : "<span class='bad'>⚠ La media se ha ido a " + f1(mean) + ", " + (mean > Math.max.apply(null, base) ? "más que cualquiera de las otras 6 películas" : "por encima de la mayoría") + ": la arrastra un solo dato extremo. La mediana sigue en " + f1(med) + ".</span>"));
  }
  view.draw(draw); update();
});
