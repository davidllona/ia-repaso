/* Experimento: qué columnas existen «el día de predecir». Línea de tiempo de dos días y una feature extra que puede ser una fuga.
   Las exactitudes salen de la ejecución real del módulo (fragmento «La fuga, demostrada»). */
Lab.register("curso1/c1m6-fuga-temporal", function (root, api) {
  var M = api.math;
  var FG = {"honesto":[0.82,0.5],"h9":[0.817,0.509],"p9":[0.84,0.553],"h3":[0.838,0.534],"rf":[1.0,1.0]}, HONESTO = FG.honesto;
  var FEATS = [
    { id: "ninguna", name: "Ninguna (solo datos de hoy, día D)", t: null, acc: HONESTO[0], rec: HONESTO[1], what: "" },
    { id: "h9", name: "Humidity9am de mañana (D+1)", t: 9, acc: FG.h9[0], rec: FG.h9[1], what: "se mide a las 9:00 de mañana" },
    { id: "p9", name: "Pressure9am de mañana (D+1)", t: 9, acc: FG.p9[0], rec: FG.p9[1], what: "se mide a las 9:00 de mañana" },
    { id: "h3", name: "Humidity3pm de mañana (D+1)", t: 15, acc: FG.h3[0], rec: FG.h3[1], what: "se mide a las 15:00 de mañana" },
    { id: "rf", name: "Rainfall de mañana (D+1)", t: 24, acc: FG.rf[0], rec: FG.rf[1], what: "es la lluvia total de mañana: se conoce cuando el día ya ha terminado, es decir, es la respuesta (el final de la serie)" }
  ];
  var NOW = [[7, "07:00 de mañana (antes de nada)"], [12, "12:00 de mañana"], [17, "17:00 de mañana"]];
  var cur = 0, now = 7;

  var ui = api.controls(root);
  ui.select({ label: "1 · Columna extra que añades a las pistas", options: FEATS.map(function (f, i) { return [i, f.name]; }), value: 0, onChange: function (v) { cur = +v; update(); } });
  ui.select({ label: "2 · Hora a la que necesitas la predicción", options: NOW.map(function (n) { return [n[0], n[1]]; }), value: 7, onChange: function (v) { now = +v; update(); } });

  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.4, minH: 215, maxH: 300, label: "Línea de tiempo de dos días: hoy (día D) y mañana (día D+1). Se marca el momento de decidir y cuándo se conoce cada columna." });
  function tx(plot, hours) { return plot.x(hours); }
  var plot = api.plot(view, { xr: [0, 48], yr: [0, 1], xticks: 8, yticks: 1, grid: false, pad: { l: 24, r: 24, t: 12, b: 28 },
    yfmt: function () { return ""; }, xfmt: function (v) { return ("0" + (v % 24)).slice(-2) + "h"; } });

  function draw(ctx, w, h, C) {
    var D = api.d, narrow = w < 480, b = plot.box, f = FEATS[cur], disp = f.t !== null && f.t <= now + 0.001, leak = f.t !== null && !disp;
    plot.axes(ctx);
    // bandas de los dos días
    ctx.save(); ctx.globalAlpha = 0.10; D.rect(ctx, plot.x(0), b.y, plot.x(24) - plot.x(0), b.h, C.cobalto); D.rect(ctx, plot.x(24), b.y, plot.x(48) - plot.x(24), b.h, C.terracota); ctx.restore();
    D.text(ctx, narrow ? "Hoy (D)" : "Hoy (día D): ya ha pasado", plot.x(12), b.y + 15, { size: 11.5, weight: 600, align: "center", color: C.cobaltoInk });
    D.text(ctx, narrow ? "Mañana (D+1)" : "Mañana (D+1): el que predices", plot.x(36), b.y + 15, { size: 11.5, weight: 600, align: "center", color: C.terracotaInk });
    D.line(ctx, plot.x(24), b.y, plot.x(24), b.y + b.h, C.ink, 1.5);
    // todo lo medido el día D
    var yD = b.y + b.h * 0.42;
    D.rect(ctx, plot.x(0.5), yD - 11, plot.x(24) - plot.x(0.5) - 6, 22, C.cobalto);
    D.text(ctx, narrow ? "datos de hoy" : "datos de hoy: todos conocidos", plot.x(12.2), yD + 4, { size: 11, weight: 600, align: "center", color: C.paper });
    // la feature extra
    var yE = b.y + b.h * 0.70;
    if (f.t !== null) {
      var col = disp ? C.oliva : C.terracota, xs = plot.x(f.t);
      D.line(ctx, xs, yE - 14, xs, b.y + b.h, col, 2, [4, 3]);
      D.circle(ctx, xs, yE, 9, col, C.paper, 2);
      var label = f.name.replace(" de mañana (D+1)", "(D+1)");
      var lx = Math.min(Math.max(xs, b.x + 70), b.x + b.w - 70);
      D.text(ctx, label, lx, yE + 25, { size: 11, weight: 600, align: "center", color: disp ? C.olivaInk : C.terracotaInk });
    }
    // el objetivo
    D.rect(ctx, plot.x(24.4), yD - 11, plot.x(47.6) - plot.x(24.4), 22, C.paper, C.terracota, 2);
    D.text(ctx, narrow ? "¿llueve?" : "¿llueve? (¿paraguas?)", plot.x(36), yD + 4, { size: 11, weight: 600, align: "center", color: C.terracotaInk });
    // ahora
    var xn = plot.x(24 + now);
    D.line(ctx, xn, b.y + 22, xn, b.y + b.h, C.ink, 2.4);
    D.text(ctx, "← ahora", xn + 5, b.y + 33, { size: 11, weight: 700, align: "left", color: C.ink });
    ctx.save(); ctx.globalAlpha = 0.16; D.rect(ctx, xn, b.y + 22, plot.x(48) - xn, b.h - 22, C.ink); ctx.restore();
    D.text(ctx, "futuro: no existe todavía", Math.min((xn + plot.x(48)) / 2, b.x + b.w - 70), b.y + b.h - 10, { size: 11, align: "center", color: C.ink2 });
  }
  function c3(v) { return v.toFixed(3).replace(".", ","); }
  function update() {
    view.redraw();
    var f = FEATS[cur], disp = f.t !== null && f.t <= now + 0.001, base = HONESTO, hora = ("0" + now).slice(-2) + ":00";
    var msg;
    if (f.t === null) {
      msg = "Solo usas lo medido <b>hoy</b> (día D). El modelo acierta <b>" + c3(base[0]) + "</b> de los días (accuracy) y detecta <b>" + c3(base[1]) + "</b> de los días de lluvia (recall).<br><span class='good'>✓ Todo existe cuando decides: esa es la nota que tendrás de verdad.</span>";
    } else if (disp) {
      msg = "<b>" + f.name + "</b> " + f.what + ". Si decides a las <b>" + hora + "</b> de mañana, <span class='good'>✓ ese dato ya existe: es legítimo</span>. Accuracy <b>" + c3(f.acc) + "</b> (sin él, " + c3(base[0]) + ").<br>Ojo: ya no es el mismo problema. Ahora predices a media mañana con lo ya medido, y es con esa situación con la que hay que comparar.";
    } else {
      msg = "<b>" + f.name + "</b> " + f.what + ". Si decides a las <b>" + hora + "</b> de mañana, <span class='bad'>⚠ ese dato todavía no existe: es una fuga</span>.<br>En el laboratorio el modelo saca accuracy <b>" + c3(f.acc) + "</b> y recall <b>" + c3(f.rec) + "</b> (el honesto: " + c3(base[0]) + " y " + c3(base[1]) + "). " +
        (f.acc > 0.99 ? "<span class='bad'>Un 100 % es casi siempre una fuga: esta columna es la propia respuesta disfrazada.</span>" : (f.acc > base[0] + 0.005 ? "Es una mejora que desaparecerá en producción, porque a esa hora el dato no estará." : "Aquí la nota apenas cambia, pero sigue siendo trampa: el modelo cuenta con un dato que a esa hora no tendrá."));
    }
    out.set(msg);
  }
  view.draw(draw); update();
});
