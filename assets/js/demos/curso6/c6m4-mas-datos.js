/* Experimento: «con más datos iría mejor», ¿cuánto mejor? Curva de aprendizaje REAL del fragmento de la lección
   (regresión logística sobre pósters sintéticos de 16×16, test fijo de 2.000): accuracy de entrenamiento y de test
   para 25 … 1.600 pósters. Eliges un tamaño y ves cuánto se gana al duplicarlo y cuánto queda de brecha. */
Lab.register("curso6/c6m4-mas-datos", function (root, api) {
  var D = api.d;
  var N = [25, 50, 100, 200, 400, 800, 1600];
  var TR = [1.000, 1.000, 1.000, 1.000, 1.000, 1.000, 0.978];
  var TE = [0.659, 0.742, 0.804, 0.839, 0.848, 0.862, 0.862];
  var S = { i: 2 };

  var ui = api.controls(root);
  ui.slider({ label: "Pósters de entrenamiento", min: 0, max: 6, step: 1, value: S.i, fmt: function (v) { return N[v].toLocaleString("es-ES"); }, onInput: function (v) { S.i = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.8, minH: 240, maxH: 330, label: "Curva de aprendizaje: accuracy de entrenamiento y de test frente al número de pósters, en escala logarítmica" });
  var p = api.plot(view, { xr: [0, 6], yr: [0.6, 1.0], xticks: 6, yticks: 4, xlabel: "pósters de entrenamiento (cada paso, el doble)", ylabel: "acierto",
    pad: { l: 50, r: 16, t: 20, b: 42 }, xfmt: function (v) { var n = N[Math.round(v)]; return n ? n.toLocaleString("es-ES") : ""; }, yfmt: function (v) { return v.toFixed(1).replace(".", ","); } });

  function draw(ctx, w, h, C) {
    p.axes(ctx);
    var k;
    D.path(ctx, TR.map(function (v, j) { return [p.x(j), p.y(v)]; }), C.cobalto, 2.5);
    D.path(ctx, TE.map(function (v, j) { return [p.x(j), p.y(v)]; }), C.terracota, 2.5);
    for (k = 0; k < N.length; k++) {
      D.circle(ctx, p.x(k), p.y(TR[k]), k === S.i ? 6 : 3.5, C.cobalto);
      D.circle(ctx, p.x(k), p.y(TE[k]), k === S.i ? 6 : 3.5, C.terracota);
    }
    var x = p.x(S.i);
    D.line(ctx, x, p.y(TE[S.i]), x, p.y(TR[S.i]), C.ink2, 1.5, [4, 3]);
    var gap = TR[S.i] - TE[S.i];
    D.text(ctx, "brecha " + gap.toFixed(3).replace(".", ","), S.i > 3 ? x - 8 : x + 8, (p.y(TE[S.i]) + p.y(TR[S.i])) / 2 + 4,
      { align: S.i > 3 ? "right" : "left", size: 11, mono: true, color: C.ink2 });
  }

  function update() {
    view.redraw();
    var i = S.i, f = function (v) { return v.toFixed(3).replace(".", ","); }, n = function (k) { return N[k].toLocaleString("es-ES"); };
    var msg = "Con <b>" + n(i) + "</b> pósters, el modelo acierta <b>" + f(TE[i]) + "</b> en test (pósters nuevos) y " + f(TR[i]) + " en los que ha estudiado. " +
      "La diferencia (brecha) es <b>" + f(TR[i] - TE[i]) + "</b>: cuanto mayor, más memoriza en vez de aprender.<br>";
    if (i < N.length - 1) {
      var gan = (TE[i + 1] - TE[i]) * 100;
      msg += "Duplicar a " + n(i + 1) + " pósters sube el test <b>" + gan.toFixed(1).replace(".", ",") + " puntos</b>. " +
        (gan >= 3 ? "<span class='good'>✓ Aquí conseguir más datos sí es un buen próximo paso.</span>" : "<span class='bad'>⚠ Casi nada: más pósters del mismo tipo ya no son la palanca. Prueba otro modelo, mejores etiquetas o datos distintos.</span>");
    } else {
      msg += "<span class='bad'>⚠ De 800 a 1.600 la ganancia fue <b>0,0 puntos</b>: este modelo ha tocado techo.</span>";
    }
    out.set(msg);
  }
  view.draw(draw); update();
});
