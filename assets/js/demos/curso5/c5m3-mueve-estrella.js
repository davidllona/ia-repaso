/* Experimento: una estrella (un 9) en un fotograma nocturno de 6x6. Al moverla, el mapa de la convolución
   (aquí, la propia imagen tras una lupa identidad) se mueve con ella: equivariancia. La salida de MaxPool2d(2)
   (3x3) solo se queda igual mientras la estrella no cambia de ventana: invariancia parcial. */
(function () {
  var N = 6, START = [2, 2];
  function pool(r, c) { /* salida 3x3 de MaxPool2d(2) con la estrella en (r, c) */
    var out = [], a, b;
    for (a = 0; a < 3; a++) { out.push([]); for (b = 0; b < 3; b++) out[a].push(Math.floor(r / 2) === a && Math.floor(c / 2) === b ? 9 : 0); }
    return out;
  }
  function same(p, q) { var a, b; for (a = 0; a < 3; a++) for (b = 0; b < 3; b++) if (p[a][b] !== q[a][b]) return false; return true; }
  var core = { pool: pool, same: same };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  if (typeof Lab === "undefined") return;

  Lab.register("curso5/c5m3-mueve-estrella", function (root, api) {
    var D = api.d, S = { r: START[0], c: START[1] };
    var ui = api.controls(root), out = api.readout(root);
    function mover(dr, dc) { S.r = Math.max(0, Math.min(N - 1, S.r + dr)); S.c = Math.max(0, Math.min(N - 1, S.c + dc)); update(); }
    ui.button("← izquierda", function () { mover(0, -1); });
    ui.button("→ derecha", function () { mover(0, 1); });
    ui.button("↑ arriba", function () { mover(-1, 0); });
    ui.button("↓ abajo", function () { mover(1, 0); });
    ui.button("Volver a (2, 2)", function () { S.r = START[0]; S.c = START[1]; update(); }, "primary");
    var view = api.view(root, { aspect: 1.75, minH: 200, maxH: 300, label: "Fotograma 6×6 con una estrella, las ventanas 2×2 del pooling y la salida 3×3" });

    function grid(ctx, x0, y0, cs, n, val, hi, C, ventanas) {
      var i, j;
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        var v = val(i, j), x = x0 + j * cs, y = y0 + i * cs;
        D.rect(ctx, x, y, cs, cs, v ? C.terracotaWash : C.surface, C.line, 1);
        if (v) D.text(ctx, String(v), x + cs / 2, y + cs / 2, { size: Math.max(11, Math.min(18, cs * 0.5)), align: "center", baseline: "middle", weight: 700, color: C.terracotaInk, mono: true });
      }
      if (ventanas) for (i = 0; i <= n; i += 2) {
        D.line(ctx, x0 + i * cs, y0, x0 + i * cs, y0 + n * cs, C.cobalto, 2);
        D.line(ctx, x0, y0 + i * cs, x0 + n * cs, y0 + i * cs, C.cobalto, 2);
      }
      if (hi) D.rect(ctx, x0 + hi[1] * cs, y0 + hi[0] * cs, hi[2] * cs, hi[2] * cs, null, C.marker || C.ink, 3);
    }
    function draw(ctx, w, h, C) {
      var gap = Math.max(16, w * 0.06), top = 22, avail = h - top - 8;
      var cs = Math.min(avail / N, (w - gap - 8) / (N + 3 + 0.5));
      var x0 = (w - (N + 3) * cs - gap) / 2, x1 = x0 + N * cs + gap, base = pool(START[0], START[1]), now = pool(S.r, S.c);
      var lab = w < 420 ? ["mapa 6×6", "pool 3×3"] : ["mapa tras la lupa (6×6)", "MaxPool2d(2) → 3×3"];
      D.text(ctx, lab[0], x0 + N * cs / 2, 15, { size: 12, align: "center", color: C.muted });
      D.text(ctx, lab[1], x1 + 1.5 * cs, 15, { size: 12, align: "center", color: C.muted });
      grid(ctx, x0, top, cs, N, function (i, j) { return i === S.r && j === S.c ? 9 : 0; }, [Math.floor(S.r / 2) * 2, Math.floor(S.c / 2) * 2, 2], C, true);
      var y1 = top + (N * cs - 3 * cs) / 2;
      grid(ctx, x1, y1, cs, 3, function (i, j) { return now[i][j]; }, [Math.floor(S.r / 2), Math.floor(S.c / 2), 1], C, false);
      D.text(ctx, same(now, base) ? "= igual que al principio" : "≠ distinta", x1 + 1.5 * cs, y1 + 3 * cs + 16, { size: 12, align: "center", weight: 700, color: same(now, base) ? C.olivaInk : C.terracotaInk });
    }
    view.draw(draw);
    function update() {
      var igual = same(pool(S.r, S.c), pool(START[0], START[1]));
      var r0 = Math.floor(S.r / 2) * 2, c0 = Math.floor(S.c / 2) * 2;
      out.set("La estrella está en la fila " + S.r + ", columna " + S.c + ". En el mapa de la lupa, el 9 está justo donde la estrella: si la mueves, <b>siempre</b> se mueve con ella." +
        "<br>Cae en la ventana del pooling de filas " + r0 + "–" + (r0 + 1) + " y columnas " + c0 + "–" + (c0 + 1) + " (marco amarillo)." +
        "<br>" + (igual ? "<span class='good'>✓ La salida del pooling es <b>igual</b> que con la estrella en (2, 2): sigue en la misma ventana.</span>" : "<span class='bad'>⚠ La salida del pooling es <b>distinta</b>: la estrella ha cambiado de ventana.</span>"));
      view.redraw();
    }
    update();
  });
})();
