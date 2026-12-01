/* Experimento: ¿qué hace buffer_size en dataset.shuffle(buffer_size)?
   Algoritmo real de tf.data: se llena un buffer con los primeros buffer_size elementos; cada vez que hace falta uno, se elige una
   posición al azar DENTRO del buffer, se emite ese elemento y su hueco se rellena con el siguiente del dataset.
   El dataset llega ORDENADO (60 elementos: 30 de la clase A y luego 30 de la clase B). */
Lab.register("curso3/c3m5-shuffle", function (root, api) {
  var D = api.d, M = api.math, N = 60, BS = 6;
  var S = { buf: 10, seed: 1, out: [] };
  function run() {
    var R = api.rng(S.seed * 17 + 3), buffer = [], next = 0, out = [], i;
    var size = Math.min(S.buf, N);
    while (buffer.length < size && next < N) buffer.push(next++);
    while (buffer.length) {
      var j = Math.floor(R.next() * buffer.length); out.push(buffer[j]);
      if (next < N) buffer[j] = next++; else buffer.splice(j, 1);
    }
    S.out = out;
  }
  var ui = api.controls(root);
  ui.slider({ label: "Tamaño del cubo (buffer_size)", min: 1, max: 60, step: 1, value: S.buf, onInput: function (v) { S.buf = v; update(); } });
  ui.button("Otro sorteo (otra semilla)", function () { S.seed = S.seed % 9 + 1; update(); });
  var out = api.readout(root);
  var vB = api.view(root, { aspect: 5, minH: 84, maxH: 110, label: "Comedias en cada lote de 6 de la salida" });
  var view = api.view(root, { aspect: 2.1, minH: 240, maxH: 340, label: "Posición de cada película a la salida del shuffle según su posición original" });
  var pl = api.plot(view, { xr: [0, N], yr: [0, N], xticks: 6, yticks: 6, xlabel: "puesto en la lista original (ordenada por género)", ylabel: "puesto a la salida", pad: { l: 42, r: 12, t: 12, b: 36 }, xfmt: function (v) { return Math.round(v); }, yfmt: function (v) { return Math.round(v); } });

  function draw(ctx, w, h, C) {
    pl.axes(ctx);
    D.line(ctx, pl.x(0), pl.y(0), pl.x(N), pl.y(N), C.line, 1.5, [4, 4]);
    S.out.forEach(function (orig, pos) { D.circle(ctx, pl.x(orig), pl.y(pos), 3.4, orig < 30 ? C.cobalto : C.terracota, C.paper, 0.8); });
    D.text(ctx, "diagonal = nadie ha cambiado de puesto", pl.box.x + 8, pl.box.y + pl.box.h - 8, { size: 11, color: C.muted });
  }
  view.draw(draw);
  function drawB(ctx, w, h, C) {
    var nb = N / BS, bw = (w - 20) / nb, i, j;
    D.text(ctx, (w < 520 ? "LOTES de 6, en orden de salida · naranja = comedias" : "LOTES de 6, en el orden en que salen · la parte naranja son las comedias de cada lote"), 10, 12, { size: 11, color: C.muted });
    for (i = 0; i < nb; i++) {
      var cnt = 0; for (j = 0; j < BS; j++) if (S.out[i * BS + j] >= 30) cnt++;
      var x = 10 + i * bw, hh = h - 30;
      D.rect(ctx, x + 2, 20, bw - 4, hh, C.cobaltoWash, C.line, 1);
      D.rect(ctx, x + 2, 20 + hh * (1 - cnt / BS), bw - 4, hh * cnt / BS, C.terracota);
    }
  }
  vB.draw(drawB);

  function update() {
    run();
    var firstB = 0, j, disp = 0, mitad = 0;
    for (j = 0; j < BS; j++) if (S.out[j] >= 30) firstB++;
    for (j = 0; j < N / 2; j++) if (S.out[j] >= 30) mitad++;
    S.out.forEach(function (o, p) { disp += Math.abs(o - p); });
    var txt = "Con un cubo de <b>" + S.buf + "</b>, shuffle saca cada película al azar de entre " + (S.buf === 1 ? "<b>una sola</b> (o sea, no baraja nada)" : "las <b>" + S.buf + "</b> que tiene en el cubo") + ".<br>" +
      "El primer lote trae <b>" + firstB + " comedias</b> de 6 (barajando bien, unas 3) y en la primera mitad de la época salen <b>" + mitad + "</b> de las 30 comedias (barajando bien, unas 15). " +
      "De media, cada película se mueve <b>" + (disp / N).toFixed(1).replace(".", ",") + "</b> puestos (barajando bien, unos 20).";
    if (S.buf >= N) txt += "<br><span class='good'>✓ El cubo cabe entero: cualquier película puede salir en cualquier puesto.</span>";
    else if (mitad < 8) txt += "<br><span class='bad'>⚠ El modelo vería casi solo terror media época y luego solo comedia: aprendería sesgado.</span>";
    out.set(txt);
    view.redraw(); vB.redraw();
  }
  update();
});
