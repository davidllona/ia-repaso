/* Experimento: ¿qué devuelve ds[i]? Un Dataset de CSV con las 8 películas del fragmento del módulo.
   El lector pide la ficha i, con o sin transform (estandarizar las entradas), y ve el error al salirse del rango. */
Lab.register("curso4/c4m2-getitem", function (root, api) {
  var D = api.d, M = api.math;
  var T = [[108, 1, 25, 208.5], [91, 4, 22, 209], [81, 3, 22, 179], [61, 4, 38, 125], [64, 3, 11, 161.5], [43, 3, 33, 86.5], [46, 4, 27, 111.5], [41, 3, 0, 132]];
  var N = T.length, names = ["minutos", "actores", "años", "vistas"], mean = [], sd = [], c;
  for (c = 0; c < 3; c++) {
    var col = T.map(function (r) { return r[c]; }), m = M.mean(col), s = 0;
    col.forEach(function (v) { s += (v - m) * (v - m); });
    mean.push(m); sd.push(Math.sqrt(s / (N - 1)));
  }
  var S = { i: 0, tr: false };
  var ui = api.controls(root);
  ui.slider({ label: "1 · Ficha que pides: i en ds[i]", min: 0, max: N + 1, step: 1, value: 0, onInput: function (v) { S.i = v; update(); } });
  ui.toggle({ label: "2 · Aplicar la transform (estandarizar las entradas)", value: false, onChange: function (v) { S.tr = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.0, minH: 290, maxH: 320, label: "Catálogo de 8 películas con la ficha pedida resaltada" });

  function f(v, d) { return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace(".", ",").replace("-", "−"); }
  function draw(ctx, w, h, C) {
    var padL = 8, colW = (w - 16 - 30) / 4, rowH = Math.min(26, (h - 74) / (N + 1)), y0 = 50, r, k;
    D.text(ctx, "peliculas.csv → Dataset con len(ds) = " + N, 10, 15, { size: 12, color: C.ink2, weight: 600 });
    /* rótulos de grupo: entradas (X) y etiqueta (y) */
    D.text(ctx, "ENTRADAS (X)", padL + 30 + colW * 1.5, y0 - 12, { size: 11, color: C.cobaltoInk, align: "center", weight: 700 });
    D.text(ctx, "ETIQUETA (y)", padL + 30 + colW * 3.5, y0 - 12, { size: 11, color: C.terracotaInk, align: "center", weight: 700 });
    D.rect(ctx, padL, y0 - 4, w - 16, rowH, C.paper, C.line, 1);
    D.text(ctx, "i", padL + 8, y0 + rowH - 10, { size: 11, color: C.muted, mono: true });
    for (k = 0; k < 4; k++) D.text(ctx, names[k], padL + 30 + k * colW + colW / 2, y0 + rowH - 10, { size: 11, color: k === 3 ? C.terracotaInk : C.cobaltoInk, align: "center", weight: 600 });
    for (r = 0; r < N; r++) {
      var y = y0 - 4 + (r + 1) * rowH, sel = r === S.i;
      D.rect(ctx, padL, y, w - 16, rowH, sel ? C.markerWash : (r % 2 ? C.paper : C.surface), sel ? C.marker : C.line, sel ? 2 : 1);
      D.text(ctx, String(r), padL + 8, y + rowH - 9, { size: 11, color: sel ? C.ink : C.muted, mono: true, weight: sel ? 700 : 400 });
      for (k = 0; k < 4; k++) D.text(ctx, k === 3 ? f(T[r][k], 1) : String(T[r][k]), padL + 30 + k * colW + colW / 2, y + rowH - 9, { size: 11.5, color: C.ink, align: "center", mono: true, weight: sel ? 700 : 400 });
    }
    if (S.i >= N) D.text(ctx, "No hay ficha " + S.i + ": van de la 0 a la " + (N - 1), w / 2, y0 - 4 + (N + 1) * rowH + 18, { size: 12, color: "#E5484D", align: "center", weight: 700 });
  }
  view.draw(draw);

  function update() {
    var i = S.i, t;
    if (i >= N) {
      t = "Pides <code>ds[" + i + "]</code>, pero <code>len(ds)</code> = <b>" + N + "</b>: las fichas van de la 0 a la " + (N - 1) + ".<br>" +
        "<span class='bad'>⚠ <b>IndexError</b>: index " + i + " is out of bounds for dimension 0 with size " + N + "</span><br>" +
        "Ese error no es un fallo: es la señal con la que Python (y el <code>DataLoader</code>, que usa <code>len(ds)</code>) sabe que se acabaron las fichas.";
    } else {
      var x = T[i].slice(0, 3), y = T[i][3];
      var xs = S.tr ? x.map(function (v, k) { return (v - mean[k]) / sd[k]; }) : x;
      var dd = S.tr ? 2 : 0;
      t = "Pides <code>ds[" + i + "]</code> → te da <b>solo la ficha " + i + "</b>, partida en dos: entradas <b>[" + xs.map(function (v) { return f(v, dd); }).join(" · ") + "]</b> y etiqueta <b>" + f(y, 1) + "</b>.<br>";
      if (S.tr) t += "La transform estandariza cada entrada: (valor − media) ÷ desviación. Por ejemplo, minutos: (" + x[0] + " − " + f(mean[0], 1) + ") ÷ " + f(sd[0], 1) + " = <b>" + f(xs[0], 4) + "</b>.<br>" +
        "<span class='good'>✓ La etiqueta (" + f(y, 1) + ") no se toca, y la tabla guardada tampoco: la cuenta se hace en el momento de pedir la ficha.</span>";
      else t += "Sin transform, los números salen tal cual están en el CSV. <code>len(ds)</code> = <b>" + N + "</b> fichas.";
    }
    view.redraw(); out.set(t);
  }
  update();
});
