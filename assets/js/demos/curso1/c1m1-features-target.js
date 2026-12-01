/* Experimento: ¿qué es pista y qué es respuesta? Eliges qué columna quieres predecir
   y ves cómo las demás pasan a ser las pistas (X) y esa columna la respuesta (y). */
Lab.register("curso1/c1m1-features-target", function (root, api) {
  var cols = ["Edad", "Plan", "HorasMes", "Canceló"];
  var nombre = { Edad: "la edad", Plan: "el plan", HorasMes: "las horas al mes", "Canceló": "si canceló" };
  var rows = [[23, "Básico", 5, "Sí"], [41, "Premium", 37, "No"], [32, "Estándar", 22, "No"], [58, "Básico", 2, "Sí"]];
  var esNumero = { Edad: true, Plan: false, HorasMes: true, "Canceló": false };
  var tipoCorto = { Edad: "un número", Plan: "una opción", HorasMes: "un número", "Canceló": "sí o no" };
  var target = 3, fuga = false;

  var ui = api.controls(root);
  ui.segmented({ label: "1 · ¿Qué quieres predecir?", value: 3,
    options: cols.map(function (c, i) { return [i, c]; }),
    onChange: function (v) { target = +v; update(); } });
  ui.toggle({ label: "2 · Meter la «fecha de baja» entre las pistas", value: false, onChange: function (v) { fuga = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2, minH: 260, maxH: 310, label: "Columnas de la tabla repartidas entre las pistas (X), el modelo y la respuesta (y)" });
  var tbl = api.table(root, ["Cliente", "Pistas (X): lo que el modelo ve", "Respuesta (y)"]);

  function box(ctx, D, C, x, y, bw, bh, titulo, sub, fill, stroke, subColor) {
    D.rect(ctx, x, y, bw, bh, fill, stroke, 1.5);
    D.text(ctx, titulo, x + bw / 2, y + bh / 2 - 3, { size: 12, align: "center", weight: 600, color: C.ink });
    D.text(ctx, sub, x + bw / 2, y + bh / 2 + 12, { size: 11, align: "center", color: subColor });
  }
  function draw(ctx, w, h, C) {
    var D = api.d, cx = w / 2;
    var xs = cols.map(function (c, i) { return i; }).filter(function (i) { return i !== target; });
    if (fuga) xs.push(-1);
    var n = xs.length, gap = 8, bw = Math.min(118, (w - 24 - gap * (n - 1)) / n), bh = 40;
    var x0 = cx - (n * bw + (n - 1) * gap) / 2, y1 = 24;
    D.text(ctx, "PISTAS (X) · lo que el modelo ve", cx, 15, { size: 12, align: "center", weight: 700, color: C.cobaltoInk });
    xs.forEach(function (ci, k) {
      var bad = ci === -1;
      box(ctx, D, C, x0 + k * (bw + gap), y1, bw, bh, bad ? "Fecha baja" : cols[ci], bad ? "¡trampa!" : tipoCorto[cols[ci]],
        bad ? C.terracotaWash : C.cobaltoWash, bad ? "#E5484D" : C.cobalto, bad ? "#E5484D" : C.muted);
    });
    var y2 = y1 + bh + 28;
    D.arrow(ctx, cx, y1 + bh + 3, cx, y2 - 3, C.ink, 1.5);
    box(ctx, D, C, cx - 80, y2, 160, 42, "MODELO", "aprende reglas", C.surface, C.ink, C.muted);
    var y3 = y2 + 42 + 28;
    D.arrow(ctx, cx, y2 + 45, cx, y3 - 3, C.ink, 1.5);
    box(ctx, D, C, cx - 70, y3, 140, bh, cols[target], tipoCorto[cols[target]], C.terracotaWash, C.terracota, C.terracotaInk);
    D.text(ctx, "RESPUESTA (y) · lo que tiene que adivinar", cx, y3 + bh + 16, { size: 12, align: "center", weight: 700, color: C.terracotaInk });
    D.text(ctx, esNumero[cols[target]] ? "Tipo de problema: REGRESIÓN (adivinar un número)" : "Tipo de problema: CLASIFICACIÓN (elegir una opción)",
      cx, h - 8, { size: 12, align: "center", weight: 600, color: C.ink });
  }
  function update() {
    view.redraw();
    tbl.set(rows.map(function (r, i) {
      var xs = r.filter(function (_, k) { return k !== target; }).map(String);
      if (fuga) xs.push("<span class='bad'>" + (r[3] === "Sí" ? "baja el 12/03" : "—") + "</span>");
      return [i + 1, xs.join(" · "), "<b>" + r[target] + "</b>"];
    }));
    var t = cols[target];
    var pistas = cols.filter(function (_, k) { return k !== target; });
    var txt = "Quieres predecir <b>" + nombre[t] + "</b>. Esa columna es la <b>respuesta (y)</b>, y las otras tres (" +
      pistas.join(", ") + ") son las <b>pistas (X)</b>. " +
      (esNumero[t] ? "La respuesta es <b>un número</b>, así que el problema es de <b>regresión</b>."
                   : "La respuesta es <b>una opción de una lista</b>, así que el problema es de <b>clasificación</b>.");
    if (fuga) txt += "<br><span class='bad'><b>⚠ Trampa:</b> la fecha de baja solo existe cuando el cliente <b>ya se ha ido</b>. Es la respuesta disfrazada de pista: el modelo «acertaría» siempre con estos datos y fallaría con clientes nuevos, que aún no tienen fecha de baja. Esto se llama <b>fuga de datos</b>.</span>";
    else txt += "<br><span class='good'>✓ Todas las pistas se conocen <b>antes</b> de saber la respuesta: así debe ser.</span>";
    out.set(txt);
  }
  view.draw(draw); update();
});
