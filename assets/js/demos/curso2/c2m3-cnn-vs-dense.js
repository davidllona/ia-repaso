/* Experimento: cuántos parámetros necesita una red densa y una CNN según el tamaño de la imagen. */
Lab.register("curso2/c2m3-cnn-vs-dense", function (root, api) {
  var SIZES = [8, 16, 28, 32, 64, 128, 224], si = 2, ch = 1, U = 128;
  function fmtN(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); }
  function counts() {
    var H = SIZES[si], C = ch, q = Math.floor(Math.floor(H / 2) / 2);
    var inputs = H * H * C;
    var convs = (9 * C + 1) * 16 + (9 * 16 + 1) * 32;
    return {
      inputs: inputs,
      denseFirst: inputs * U + U, convFirst: (9 * C + 1) * 16,
      dense: (inputs * U + U) + (U * 10 + 10),
      cnn: convs + (q * q * 32 * 10 + 10), cnnGap: convs + (32 * 10 + 10),
      q: q
    };
  }
  var ui = api.controls(root), out = api.readout(root);
  var view = api.view(root, { aspect: 2.0, minH: 190, maxH: 280, label: "Parámetros de tres modelos en escala logarítmica" });
  ui.slider({ label: "Lado del fotograma (alto = ancho)", min: 0, max: SIZES.length - 1, step: 1, value: si, fmt: function (v) { return SIZES[v] + " × " + SIZES[v]; }, onInput: function (v) { si = v; update(); } });
  ui.segmented({ label: "Canales", options: [[1, "1 (gris)"], [3, "3 (color)"]], value: ch, onChange: function (v) { ch = v; update(); } });
  ui.segmented({ label: "Neuronas de la capa densa", options: [[64, "64"], [128, "128"], [512, "512"]], value: U, onChange: function (v) { U = v; update(); } });

  view.draw(function (ctx, w, h, C) {
    var D = api.d, c = counts(), left = 10, right = 14, axisY = h - 24, plotW = w - left - right;
    var narrow = w < 420;
    var items = [[narrow ? "Red densa" : "Red densa (todos los píxeles → " + U + " neuronas)", c.dense, C.terracota], [narrow ? "CNN con Flatten" : "CNN que aplana los mapas (Flatten)", c.cnn, C.cobalto], [narrow ? "CNN con pooling global" : "CNN que resume cada mapa (pooling global)", c.cnnGap, C.oliva]];
    var lo = 3, hi = 9;
    function X(v) { return left + (Math.log10(v) - lo) / (hi - lo) * plotW; }
    var rowH = (axisY - 6) / 3, i, t;
    for (t = lo; t <= hi; t++) {
      D.line(ctx, X(Math.pow(10, t)), 4, X(Math.pow(10, t)), axisY, C.line, 1);
      if (narrow && (t - lo) % 2) continue;
      var lab = t === 3 ? "mil" : t === 4 ? "10 mil" : t === 5 ? "100 mil" : t === 6 ? "1 millón" : t === 7 ? "10 M" : t === 8 ? "100 M" : "1000 M";
      D.text(ctx, lab, X(Math.pow(10, t)), axisY + 14, { size: 11, align: t === hi ? "right" : t === lo ? "left" : "center", mono: true, color: C.muted });
    }
    for (i = 0; i < 3; i++) {
      var y = 4 + i * rowH, bx = X(items[i][1]);
      D.text(ctx, items[i][0] + " · " + fmtN(items[i][1]), left + 2, y + 13, { size: Math.min(12, Math.max(11, w / 34)), weight: 600, color: C.ink });
      D.rect(ctx, left, y + 20, Math.max(2, bx - left), rowH - 30, items[i][2]);
    }
    D.line(ctx, left, axisY, w - right, axisY, C.ink, 1.2);
  });
  function update() {
    view.redraw();
    var c = counts(), H = SIZES[si];
    var mb = c.dense * 4 / 1048576;
    out.set("Un fotograma de " + H + " × " + H + (ch === 3 ? " en color" : " en gris") + " son <b>" + fmtN(c.inputs) + "</b> números de entrada." +
      "<br>Solo la primera capa: la red densa necesita <b>" + fmtN(c.denseFirst) + "</b> pesos (cada número de entrada unido a cada una de sus " + U + " neuronas); " +
      "la convolución de 16 filtros de 3×3, solo <b>" + fmtN(c.convFirst) + "</b>. <span class='good'>✓ " + fmtN(Math.round(c.denseFirst / c.convFirst)) + " veces menos.</span>" +
      "<br>Modelos enteros: red densa <b>" + fmtN(c.dense) + "</b> · CNN con Flatten <b>" + fmtN(c.cnn) + "</b> · CNN con pooling global <b>" + fmtN(c.cnnGap) + "</b>." +
      "<br>" + (mb >= 20 ? "<span class='bad'>⚠ Solo guardar los pesos de la red densa ocupa <b>" + mb.toFixed(0) + " MB</b>.</span>" : "Guardar los pesos de la red densa ocupa <b>" + (mb >= 1 ? mb.toFixed(1).replace(".", ",") + " MB" : (c.dense * 4 / 1024).toFixed(0) + " KB") + "</b>."));
  }
  update();
});
