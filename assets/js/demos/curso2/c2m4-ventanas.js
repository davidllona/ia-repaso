/* Experimento: convertir una serie (horas que ve Ana cada semana) en ejemplos «entrada → respuesta»
   con una ventana deslizante. Se elige el tamaño de la ventana y qué ejemplo mirar; se ve cuántos
   ejemplos salen (n − k) y la forma del tensor que espera Keras: (ejemplos, pasos, variables). */
Lab.register("curso2/c2m4-ventanas", function (root, api) {
  var serie = [10, 12, 14, 13, 15, 17, 16];
  var S = { k: 3, i: 0 };

  var ui = api.controls(root), out = api.readout(root);
  var view = api.view(root, { aspect: 1.9, minH: 220, maxH: 340, label: "Barras con las horas que ve Ana cada semana; una ventana resalta las semanas de entrada y la semana que hay que adivinar" });
  var plot = api.plot(view, { xr: [0, serie.length + 1], yr: [0, 20], xticks: serie.length + 1, yticks: 4,
    xlabel: "semana", ylabel: "horas vistas", pad: { l: 46, r: 12, t: 26, b: 40 },
    xfmt: function (v) { var r = Math.round(v); return r < 1 || r > serie.length ? "" : r; }, yfmt: function (v) { return Math.round(v); } });
  var nEj = function () { return serie.length - S.k; };

  var sk = ui.slider({ label: "Tamaño de la ventana k (semanas de entrada)", min: 1, max: 6, step: 1, value: S.k,
    fmt: function (v) { return v; }, onInput: function (v) { S.k = v; S.i = Math.min(S.i, nEj() - 1); si.input.max = nEj(); si.set(S.i + 1, true); update(); } });
  var si = ui.slider({ label: "Ejemplo que miras", min: 1, max: nEj(), step: 1, value: 1,
    fmt: function (v) { return v; }, onInput: function (v) { S.i = v - 1; update(); } });
  ui.button("Siguiente ejemplo →", function () { S.i = (S.i + 1) % nEj(); si.set(S.i + 1, true); update(); }, "primary");
  var tabla = api.table(root, ["Ejemplo", "Entrada (lo que ve)", "Respuesta (lo que adivina)"]);

  function draw(ctx, w, h, C) {
    plot.axes(ctx);
    var bw = Math.max(10, (plot.x(2) - plot.x(1)) * 0.62), t;
    for (t = 0; t < serie.length; t++) {
      var enVentana = t >= S.i && t < S.i + S.k, esResp = t === S.i + S.k;
      var col = enVentana ? C.cobalto : esResp ? C.terracota : C.line;
      var x = plot.x(t + 1) - bw / 2, y = plot.y(serie[t]);
      api.d.rect(ctx, x, y, bw, plot.y(0) - y, col);
      api.d.text(ctx, String(serie[t]), plot.x(t + 1), y - 5, { align: "center", size: 12, weight: 600, color: enVentana || esResp ? C.ink : C.muted });
    }
    var x0 = plot.x(S.i + 1) - bw / 2 - 4, x1 = plot.x(S.i + S.k) + bw / 2 + 4;
    api.d.rect(ctx, x0, plot.box.y - 18, x1 - x0, plot.y(0) - plot.box.y + 18, null, C.cobalto, 1.5);
    api.d.text(ctx, "ventana", (x0 + x1) / 2, plot.box.y - 6, { align: "center", size: 11, color: C.cobaltoInk, weight: 600 });
  }

  function update() {
    view.redraw();
    var ent = serie.slice(S.i, S.i + S.k), resp = serie[S.i + S.k], filas = [], j;
    for (j = 0; j < nEj(); j++) filas.push([String(j + 1) + (j === S.i ? " ◀" : ""), serie.slice(j, j + S.k).join(", "), String(serie[j + S.k])]);
    tabla.set(filas);
    var desde = S.i + 1, hasta = S.i + S.k;
    out.set("Ejemplo <b>" + (S.i + 1) + "</b> de " + nEj() + ": la red ve " + (S.k === 1 ? "la semana " + desde : "las semanas " + desde + " a " + hasta) +
      " (<b>" + ent.join(", ") + "</b> horas) y tiene que adivinar la semana " + (hasta + 1) + ": <b>" + resp + "</b> horas." +
      "<br>Con " + serie.length + " semanas y una ventana de " + S.k + ", la ventana cabe en " + serie.length + " − " + S.k + " = <b>" + nEj() + "</b> sitios: " + nEj() + " ejemplo" + (nEj() > 1 ? "s" : "") + " para entrenar." +
      "<br>Keras los recibe en una caja de forma <b>(" + nEj() + ", " + S.k + ", 1)</b>: " + nEj() + " ejemplo" + (nEj() > 1 ? "s" : "") + ", de " + S.k + " semana" + (S.k > 1 ? "s" : "") + " cada uno, con 1 dato por semana." +
      (S.k >= 5 ? "<br><span class='bad'>⚠ Ventana muy larga: con solo " + serie.length + " semanas apenas quedan ejemplos para aprender.</span>" :
       S.k === 1 ? "<br><span class='bad'>⚠ Ventana de 1: muchos ejemplos, pero cada uno solo ve una semana; no puede ver si las horas suben o bajan.</span>" : ""));
  }
  view.draw(draw); update();
});
