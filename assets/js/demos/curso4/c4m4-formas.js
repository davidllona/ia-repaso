/* Experimento: ¿qué entrada acepta nn.Linear? Formas (N, n) y tipo float32.
   Los mensajes de error son los REALES de PyTorch (torch.manual_seed(0); nn.Linear(n, 1));
   las probabilidades de los casos válidos también salen de ahí. */
Lab.register("curso4/c4m4-formas", function (root, api) {
  var D = api.d;
  var X = {
    fila: { n: "[2., 4., 6.]  · forma (3,)", rows: 1, cols: 3, vals: [[2, 4, 6]], dt: "float32", shape: "(3,)", dec: true },
    col: { n: "[[2.], [4.], [6.]]  · forma (3, 1)", rows: 3, cols: 1, vals: [[2], [4], [6]], dt: "float32", shape: "(3, 1)", dec: true },
    colint: { n: "[[2], [4], [6]]  · sin puntos", rows: 3, cols: 1, vals: [[2], [4], [6]], dt: "int64", shape: "(3, 1)", dec: false },
    dos: { n: "días y series  · forma (3, 2)", rows: 3, cols: 2, vals: [[2, 1], [4, 3], [6, 0]], dt: "float32", shape: "(3, 2)", dec: true }
  };
  var RES = {
    "1|fila": ["err", "mat1 and mat2 shapes cannot be multiplied (1x3 and 1x1)"],
    "1|col": ["ok", [0.6275, 0.6240, 0.6205]],
    "1|colint": ["err", "mat1 and mat2 must have the same dtype, but got Long and Float"],
    "1|dos": ["err", "mat1 and mat2 shapes cannot be multiplied (3x2 and 1x1)"],
    "2|fila": ["err", "mat1 and mat2 shapes cannot be multiplied (1x3 and 2x1)"],
    "2|col": ["err", "mat1 and mat2 shapes cannot be multiplied (3x1 and 2x1)"],
    "2|colint": ["err", "mat1 and mat2 must have the same dtype, but got Long and Float"],
    "2|dos": ["ok", [0.4469, 0.6306, 0.3512]]
  };
  var FIX = {
    fila: "Lo lee como <b>1 usuario con 3 variables</b>. Ponlo en columna con <code>x.reshape(-1, 1)</code>.",
    colint: "Sin punto decimal el tensor es <b>int64</b> (enteros) y los pesos son <b>float32</b>. Escribe <code>2.</code> o usa <code>x.float()</code>.",
    cols: "El número de columnas de x tiene que ser el primer número de <code>nn.Linear</code>."
  };
  var S = { m: "1", x: "fila" };
  var view = api.view(root, { aspect: 2.1, minH: 220, maxH: 270, label: "La entrada x como una tabla de filas y columnas, la capa lineal y lo que sale" });
  var ui = api.controls(root), out = api.readout(root);
  out.el.style.fontSize = "clamp(.7rem, 2.6vw, .82rem)";
  ui.segmented({ label: "capa", value: "1", options: [["1", "nn.Linear(1, 1)"], ["2", "nn.Linear(2, 1)"]], onChange: function (v) { S.m = v; update(); } });
  ui.select({ label: "entrada x", value: "fila", options: Object.keys(X).map(function (k) { return [k, X[k].n]; }), onChange: function (v) { S.x = v; update(); } });
  function res() { return RES[S.m + "|" + S.x]; }
  view.draw(function (ctx, w, h, C) {
    var x = X[S.x], r = res(), good = r[0] === "ok";
    var cs = Math.max(26, Math.min(40, Math.floor((w - 60) / 9))), x0 = 14, y0 = 46, i, j;
    D.text(ctx, "x " + x.shape, x0, 20, { size: 12, weight: 700, color: C.ink2 });
    D.text(ctx, x.dt, x0, 36, { size: 11, mono: true, color: x.dt === "float32" ? C.muted : C.terracotaInk });
    for (i = 0; i < x.rows; i++) for (j = 0; j < x.cols; j++) {
      D.rect(ctx, x0 + j * cs, y0 + i * cs, cs, cs, C.surface, C.line, 1);
      D.text(ctx, x.vals[i][j] + (x.dec ? "." : ""), x0 + j * cs + cs / 2, y0 + i * cs + cs / 2 + 4, { size: 12, mono: true, align: "center" });
    }
    D.rect(ctx, x0 - 1.5, y0 - 1.5, x.cols * cs + 3, x.rows * cs + 3, null, good ? C.cobalto : C.terracota, 2);
    var filas = x.rows === 1 ? "1 fila = 1 usuario" : x.rows + " filas = " + x.rows + " usuarios";
    D.text(ctx, filas, x0, y0 + x.rows * cs + 18, { size: 11, color: C.muted });
    // flecha y capa
    var ax = x0 + Math.max(2, x.cols) * cs + 18, ay = y0 + cs;
    D.arrow(ctx, ax, ay, ax + 26, ay, C.ink2, 1.6);
    var bw = Math.min(110, w * 0.26), bx = ax + 32;
    D.rect(ctx, bx, ay - 24, bw, 48, C.cobaltoWash, C.cobalto, 1.6);
    D.text(ctx, "Linear(" + S.m + ", 1)", bx + bw / 2, ay - 3, { size: 12, mono: true, align: "center", weight: 700 });
    D.text(ctx, "espera " + S.m + " col.", bx + bw / 2, ay + 14, { size: 11, align: "center", color: C.ink2 });
    var ox = bx + bw + 8;
    D.arrow(ctx, ox, ay, ox + 22, ay, C.ink2, 1.6);
    var tx = ox + 28;
    if (good) {
      for (i = 0; i < 3; i++) {
        D.rect(ctx, tx, y0 - 8 + i * 30, Math.min(72, w - tx - 8), 26, C.olivaWash, C.oliva, 1);
        D.text(ctx, r[1][i].toFixed(4), tx + Math.min(72, w - tx - 8) / 2, y0 + 10 + i * 30, { size: 12, mono: true, align: "center" });
      }
    } else {
      D.text(ctx, "✗", tx + 10, ay + 8, { size: 26, weight: 700, color: C.terracotaInk, align: "center" });
    }
    D.text(ctx, good ? "✓ funciona" : "✗ error", w - 10, h - 10, { size: 13, weight: 700, color: good ? C.oliva : C.terracotaInk, align: "right" });
  });
  function update() {
    var r = res(), good = r[0] === "ok", x = X[S.x], fix;
    if (good) fix = "Las " + x.rows + " filas son " + x.rows + " usuarios y la capa recibe " + S.m + " columna" + (S.m === "1" ? "" : "s") + ". Tras la sigmoide salen 3 probabilidades, forma <code>(3, 1)</code>. Aún no ha aprendido nada: los pesos son al azar.";
    else if (S.x === "fila" || S.x === "colint") fix = FIX[S.x];
    else fix = FIX.cols;
    out.set((good ? "<span class='good'>OK</span>" : "<span class='bad'>RuntimeError: " + r[1] + "</span>") + "<br><span style='font-family:var(--font-sans)'>" + fix + "</span>");
    view.redraw();
  }
  update();
});
