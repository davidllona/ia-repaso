/* Experimento: collate_fn. El DataLoader recibe una lista de muestras y debe convertirla en un lote.
   (a) muestras del mismo tamaño → torch.stack añade una dimensión delante; (b) longitudes distintas → error, o relleno (padding) con collate_fn propia. */
Lab.register("curso4/c4m2-collate", function (root, api) {
  var D = api.d, M = api.math;
  var FR = [[5, 2, 9], [7, 1], [3, 8, 4, 6], [2], [4, 4, 1, 5, 3], [6, 9]];
  var S = { mode: "pad", B: 3, same: false, C: 1, Hh: 8, W: 8 };
  var ui = api.controls(root);
  ui.segmented({ label: "1 · Tipo de muestra", options: [["seq", "frases (longitud variable)"], ["img", "pósters (tamaño fijo)"]], value: "seq", onChange: function (v) { S.type = v; update(); } });
  ui.segmented({ label: "2 · collate_fn (cómo se juntan)", options: [["def", "por defecto (apilar)"], ["pad", "con relleno (padding)"]], value: "pad", onChange: function (v) { S.mode = v; update(); } });
  ui.slider({ label: "3 · Muestras por lote (batch_size)", min: 1, max: 6, step: 1, value: S.B, onInput: function (v) { S.B = v; update(); } });
  ui.slider({ label: "Pósters: canales de color (C)", min: 1, max: 3, step: 1, value: 1, onInput: function (v) { S.C = v; update(); } });
  ui.slider({ label: "Pósters: alto = ancho (píxeles)", min: 4, max: 32, step: 4, value: 8, onInput: function (v) { S.Hh = v; S.W = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.2, minH: 250, maxH: 330, label: "Muestras (frases o pósters) y el lote que sale al juntarlas" });
  S.type = "seq";

  function drawSeq(ctx, w, h, C) {
    var B = S.B, maxL = 0, j, items = FR.slice(0, B), RED = "#E5484D";
    items.forEach(function (f) { maxL = Math.max(maxL, f.length); });
    var padW = 8, lab = 74, cs = Math.max(18, Math.min(34, (w - padW * 2 - lab) / Math.max(maxL, 5))), rowH = Math.min(cs + 6, (h - 80) / (2 * B));
    D.text(ctx, "MUESTRAS (una frase cada una)", padW, 14, { size: 11, color: C.ink2, weight: 700 });
    var lens = items.map(function (f) { return f.length; }), allSame = lens.every(function (l) { return l === lens[0]; });
    items.forEach(function (f, i) {
      var y = 22 + i * rowH;
      D.text(ctx, "frase " + i + " (" + f.length + ")", padW, y + rowH / 2 + 2, { size: 11, color: C.ink2, mono: true });
      f.forEach(function (v, j2) { var x = padW + lab + j2 * cs; D.rect(ctx, x, y, cs - 2, rowH - 3, C.cobaltoWash, C.cobalto, 1); D.text(ctx, String(v), x + cs / 2 - 1, y + rowH / 2 + 3, { size: 11, color: C.ink, align: "center", mono: true }); });
    });
    var yb = 22 + B * rowH + 14;
    if (S.mode === "def" && !allSame) {
      var bad = 1; while (lens[bad] === lens[0]) bad++;
      D.text(ctx, "✗ ERROR: no se pueden apilar", padW, yb + 10, { size: 12, color: RED, weight: 700 });
      D.text(ctx, "la frase 0 mide " + lens[0] + " y la frase " + bad + " mide " + lens[bad], padW, yb + 28, { size: 11, color: RED });
    } else if (S.mode === "def") {
      D.text(ctx, "✓ todas miden " + lens[0] + ": lote de forma (" + B + ", " + lens[0] + ")", padW, yb + 10, { size: 11, color: C.olivaInk, weight: 600 });
    } else {
      D.text(ctx, "LOTE: forma (" + B + ", " + maxL + ")", padW, yb + 4, { size: 11, color: C.ink2, weight: 700 });
      items.forEach(function (f, i) {
        var hh = Math.min(rowH, 24) - 3, y = yb + 12 + i * (hh + 3);
        for (j = 0; j < maxL; j++) {
          var x = padW + lab + j * cs, real = j < f.length;
          D.rect(ctx, x, y, cs - 2, hh, real ? C.cobaltoWash : C.terracotaWash, real ? C.cobalto : C.terracota, 1);
          D.text(ctx, real ? String(f[j]) : "0", x + cs / 2 - 1, y + hh / 2 + 4, { size: 11, color: real ? C.ink : C.terracotaInk, align: "center", mono: true, weight: real ? 400 : 700 });
        }
      });
    }
  }
  function drawImg(ctx, w, h, C) {
    var B = S.B, pad = 10, sz = Math.min(70, (w - pad * 2) / (B + 1.4)), k;
    D.text(ctx, B + " pósters, cada uno de forma (" + S.C + ", " + S.Hh + ", " + S.W + ")", pad, 14, { size: 11, color: C.ink2, weight: 700 });
    for (k = 0; k < B; k++) {
      var x = pad + k * (sz * 0.55 + 4), y = 28 + k * 3;
      for (var c = 0; c < S.C; c++) D.rect(ctx, x + c * 4, y - c * 4 + 8, sz * 0.8, sz * 0.8, C.cobaltoWash, C.cobalto, 1);
    }
    var yb = 28 + sz + 34;
    D.text(ctx, "Se apilan (torch.stack) y sale una medida nueva delante:", pad, yb, { size: 11, color: C.ink2 });
    D.text(ctx, "(B, C, H, W) = (" + B + ", " + S.C + ", " + S.Hh + ", " + S.W + ")", pad, yb + 22, { size: 15, color: C.cobaltoInk, weight: 700, mono: true });
    D.text(ctx, "el lote ocupa " + (B * S.C * S.Hh * S.W * 4).toLocaleString("es-ES") + " bytes (float32)", pad, yb + 42, { size: 11, color: C.muted });
  }
  view.draw(function (ctx, w, h, C) { if (S.type === "img") drawImg(ctx, w, h, C); else drawSeq(ctx, w, h, C); });

  function update() {
    var t;
    if (S.type === "img") {
      t = "Los " + S.B + " pósters miden exactamente lo mismo, (" + S.C + ", " + S.Hh + ", " + S.W + "), así que la <code>collate_fn</code> por defecto los <b>apila</b> sin problema: el lote es <b>(" + S.B + ", " + S.C + ", " + S.Hh + ", " + S.W + ")</b>, una medida más que cada póster, delante (B = cuántos hay). Las etiquetas se juntan en un tensor de forma <b>(" + S.B + ",)</b>." +
        "<br><span class='good'>✓ Con muestras del mismo tamaño no hace falta ninguna collate_fn propia.</span>";
    } else {
      var items = FR.slice(0, S.B), lens = items.map(function (f) { return f.length; }), maxL = Math.max.apply(null, lens), real = lens.reduce(function (a, b) { return a + b; }, 0), total = S.B * maxL;
      var same = lens.every(function (l) { return l === lens[0]; });
      if (S.mode === "def") t = same ? "Con " + S.B + " frase" + (S.B > 1 ? "s" : "") + " de " + lens[0] + " palabras, apilar funciona: lote <b>(" + S.B + ", " + lens[0] + ")</b>.<br><span class='good'>✓ Todas miden lo mismo.</span> Sube las muestras por lote a 2 o más y verás el error."
        : "Las frases miden <b>" + lens.join(", ") + "</b> palabras. La <code>collate_fn</code> por defecto usa <code>torch.stack</code>, que solo pega tensores del mismo tamaño:<br><span class='bad'>⚠ <b>RuntimeError</b>: stack expects each tensor to be equal size</span>";
      else t = "Las frases miden <b>" + lens.join(", ") + "</b> palabras. Se rellenan con ceros hasta la más larga (<b>" + maxL + "</b>): lote <b>(" + S.B + ", " + maxL + ")</b> con " + real + " valores reales y <b>" + (total - real) + "</b> de relleno (" + Math.round((total - real) / total * 100) + " %)." +
        "<br><span class='good'>✓ Se guardan también las longitudes reales <code>" + JSON.stringify(lens) + "</code> para que el modelo no tome el relleno por palabras.</span>";
    }
    view.redraw(); out.set(t);
  }
  update();
});
