/* Experimento: de PIL/NumPy (alto, ancho, canal) a tensor (canal, alto, ancho). La imagen de 2x3 píxeles del fragmento del módulo.
   Se elige un píxel y se ve a dónde van sus tres valores. Con el interruptor se ve el error típico: reshape en lugar de permute. */
Lab.register("curso4/c4m2-ejes-imagen", function (root, api) {
  var D = api.d;
  var H = 2, W = 3, CH = 3;
  var PX = [[[255, 0, 0], [0, 255, 0], [0, 0, 255]], [[0, 0, 0], [128, 128, 128], [255, 255, 255]]];
  var CN = ["R", "G", "B"], CNL = ["rojo", "verde", "azul"], S = { r: 0, c: 0, bad: false };
  var flat = []; PX.forEach(function (row) { row.forEach(function (p) { p.forEach(function (v) { flat.push(v); }); }); });

  var ui = api.controls(root);
  ui.slider({ label: "1 · Fila del píxel", min: 0, max: H - 1, step: 1, value: S.r, onInput: function (v) { S.r = v; update(); } });
  ui.slider({ label: "2 · Columna del píxel", min: 0, max: W - 1, step: 1, value: S.c, onInput: function (v) { S.c = v; update(); } });
  ui.toggle({ label: "3 · Error típico: reshape(3, 2, 3) en vez de permute", value: false, onChange: function (v) { S.bad = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.9, minH: 280, maxH: 340, label: "La imagen de 2×3 píxeles como se guarda (alto, ancho, canal) y como tensor (canal, alto, ancho)" });

  function tensorVal(ch, r, c) { return S.bad ? flat[ch * H * W + r * W + c] : PX[r][c][ch]; }
  function pxColor(v, ch, C) { return v; }
  function draw(ctx, w, h, C) {
    var half = w / 2, small = w < 560, fs = 11, k, r, c, ch, RED = "#E5484D";
    D.text(ctx, small ? "IMAGEN (alto, ancho, canal)" : "IMAGEN guardada: (alto, ancho, canal)", half / 2, 14, { size: 11, color: C.ink2, align: "center", weight: 700 });
    D.text(ctx, S.bad ? (small ? "reshape: ¡mezclado!" : "reshape(3, 2, 3): ¡mezclado!") : (small ? "TENSOR (canal, alto, ancho)" : "TENSOR: (canal, alto, ancho)"), half + half / 2, 14, { size: 11, color: S.bad ? RED : C.ink2, align: "center", weight: 700 });
    D.line(ctx, half, 24, half, h - 6, C.line, 1);
    var cw = Math.min(120, (half - 20) / W), chh = Math.min(82, (h - 80) / H);
    var x0 = (half - cw * W) / 2, y0 = 34;
    for (r = 0; r < H; r++) for (c = 0; c < W; c++) {
      var sel = r === S.r && c === S.c, p = PX[r][c];
      D.rect(ctx, x0 + c * cw, y0 + r * chh, cw - 2, chh - 2, sel ? C.markerWash : C.surface, sel ? C.marker : C.line, sel ? 2.5 : 1);
      D.rect(ctx, x0 + c * cw + 4, y0 + r * chh + 4, 11, 11, "rgb(" + p[0] + "," + p[1] + "," + p[2] + ")", C.ink, 1);
      for (k = 0; k < 3; k++) D.text(ctx, CN[k] + " " + p[k], x0 + c * cw + cw / 2 + 4, y0 + r * chh + 16 + (k + 0.6) * (chh - 20) / 3, { size: fs, color: C.ink, align: "center", mono: true });
    }
    D.text(ctx, "un píxel = sus 3 colores juntos", half / 2, y0 + H * chh + 18, { size: fs, color: C.muted, align: "center" });
    var pw = Math.min(70, (half - 16) / W), ph = Math.min(30, (h - 36 - 3 * 28) / (CH * H)), px0 = half + (half - pw * W) / 2, py = 28;
    for (ch = 0; ch < CH; ch++) {
      D.text(ctx, "capa " + ch + ": " + CNL[ch] + " (" + CN[ch] + ")", half + half / 2, py + 8, { size: fs, color: C.cobaltoInk, align: "center", weight: 600 });
      for (r = 0; r < H; r++) for (c = 0; c < W; c++) {
        var v = tensorVal(ch, r, c), sel2 = r === S.r && c === S.c;
        D.rect(ctx, px0 + c * pw, py + 12 + r * ph, pw - 2, ph - 2, sel2 ? (S.bad ? "rgba(229,72,77,0.18)" : C.markerWash) : C.surface, sel2 ? (S.bad ? RED : C.marker) : C.line, sel2 ? 2.5 : 1);
        D.text(ctx, S.bad ? String(v) : (v / 255).toFixed(2).replace(/0$/, "").replace(/\.$/, "").replace(".", ","), px0 + c * pw + pw / 2 - 1, py + 12 + r * ph + ph / 2 + 4, { size: fs, color: C.ink, align: "center", mono: true });
      }
      py += 12 + H * ph + 16;
    }
  }
  view.draw(draw);

  function update() {
    var p = PX[S.r][S.c], t = "";
    t += "El píxel (fila " + S.r + ", columna " + S.c + ") guarda <b>juntos</b> sus tres colores: rojo <b>" + p[0] + "</b>, verde <b>" + p[1] + "</b>, azul <b>" + p[2] + "</b> (enteros de 0 a 255).<br>";
    if (!S.bad) {
      t += "En el tensor, ese mismo píxel está <b>repartido en las tres capas</b>, en la misma posición de cada una: capa rojo → <b>" + (p[0] / 255).toFixed(2).replace(".", ",") + "</b>, capa verde → <b>" + (p[1] / 255).toFixed(2).replace(".", ",") + "</b>, capa azul → <b>" + (p[2] / 255).toFixed(2).replace(".", ",") + "</b> (cada valor ÷ 255).";
      t += "<br><span class='good'>✓ <code>permute(2, 0, 1)</code> (lo que hace <code>ToTensor</code>) mueve cada número a su sitio: cada capa tiene un solo color.</span>";
    } else {
      var q = [0, 1, 2].map(function (ch) { return flat[ch * H * W + S.r * W + S.c]; });
      t += "Con <code>reshape(3, 2, 3)</code> los mismos 18 números se cortan en 3 trozos <b>en el orden en que estaban</b>, sin moverlos. En esa posición, las capas tienen <b class='bad'>" + q.join(", ") + "</b>, que no son los colores de tu píxel.";
      t += "<br><span class='bad'>⚠ La forma es la correcta, (3, 2, 3), pero el contenido está revuelto: la capa «rojo» mezcla rojos, verdes y azules. No da ningún error, y el modelo aprendería con basura.</span>";
    }
    view.redraw(); out.set(t);
  }
  update();
});
