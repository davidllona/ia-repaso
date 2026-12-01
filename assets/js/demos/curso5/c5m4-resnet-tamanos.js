/* Experimento: el viaje de una imagen por ResNet-18. Calcula con la fórmula de la convolución el tamaño de cada etapa para el lado
   de entrada elegido y lo compara con los parámetros de cada etapa (que NO dependen del tamaño de la imagen). */
Lab.register("curso5/c5m4-resnet-tamanos", function (root, api) {
  var D = api.d;
  var S = { lado: 224 };
  /* etapa: nombre, kernel, stride, padding de la operación que cambia el tamaño, canales de salida, parámetros reales de ResNet-18 */
  var ET = [
    { n: "conv1", k: 7, s: 2, p: 3, c: 64, par: 9536 },
    { n: "maxpool", k: 3, s: 2, p: 1, c: 64, par: 0 },
    { n: "layer1", k: 3, s: 1, p: 1, c: 64, par: 147968 },
    { n: "layer2", k: 3, s: 2, p: 1, c: 128, par: 525568 },
    { n: "layer3", k: 3, s: 2, p: 1, c: 256, par: 2099712 },
    { n: "layer4", k: 3, s: 2, p: 1, c: 512, par: 8393728 },
    { n: "avgpool", k: 0, s: 0, p: 0, c: 512, par: 0 },
    { n: "fc", k: 0, s: 0, p: 0, c: 1000, par: 513000 }
  ];
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function sizes(lado) {
    var res = [], n = lado, i, e;
    for (i = 0; i < ET.length; i++) {
      e = ET[i];
      if (e.n === "avgpool") n = 1;
      else if (e.n !== "fc") n = Math.floor((n + 2 * e.p - e.k) / e.s) + 1;
      res.push({ lado: n, c: e.c, n: e.n });
    }
    return res;
  }

  var ui = api.controls(root), out = api.readout(root);
  var sl = ui.slider({ label: "1 · Lado de la carátula de entrada (píxeles)", min: 32, max: 448, step: 32, value: S.lado, onInput: function (v) { S.lado = v; update(); } });
  ui.button("Volver a 224 (el tamaño con que se entrenó)", function () { sl.set(224); }, "primary");
  var view = api.view(root, { aspect: 1.9, minH: 220, maxH: 280, label: "Tamaño del mapa de características en cada etapa de ResNet-18" });

  function draw(ctx, w, h, C) {
    var z = sizes(S.lado), n = z.length, i, cellW = (w - 8) / n, baseY = h - 50, maxPx = h - 80, fs = 11, SH = { conv1: "conv1", maxpool: "pool", layer1: "L1", layer2: "L2", layer3: "L3", layer4: "L4", avgpool: "avg", fc: "fc" };
    for (i = 0; i < n; i++) {
      var kk = Math.min(maxPx / 224 * 0.9, cellW * 0.92 / 112), side = z[i].n === "fc" ? 5 : Math.max(5, Math.min(maxPx, cellW * 0.92, z[i].lado * kk));
      var cx = 4 + cellW * (i + 0.5), layers = z[i].n === "fc" ? 1 : Math.max(1, Math.round(Math.log2(z[i].c / 3)) - 2), j;
      for (j = layers - 1; j >= 0; j--) {
        var off = j * 2.4;
        D.rect(ctx, cx - side / 2 + off, baseY - side - off, side, side, j === 0 ? C.cobaltoWash : C.surface, C.cobalto, 1.2);
      }
      D.text(ctx, w < 520 ? SH[z[i].n] : z[i].n, cx, h - 30, { size: fs, mono: true, color: C.ink2, align: "center" });
      D.text(ctx, z[i].n === "fc" ? "1000" : (z[i].lado + "²"), cx, h - 16, { size: fs, mono: true, color: C.cobaltoInk, align: "center", weight: 600 });
      D.text(ctx, z[i].n === "fc" ? "" : ("×" + z[i].c), cx, 14, { size: fs, mono: true, color: C.terracotaInk, align: "center" });
    }
    D.text(ctx, w < 560 ? "abajo: lado del mapa · arriba: canales" : "abajo: lado del mapa (el cuadrado es proporcional) · arriba: número de canales", w / 2, h - 3, { size: 11, color: C.muted, align: "center" });
  }
  view.draw(draw);

  function update() {
    var z = sizes(S.lado), i, tot = 0, s = "";
    for (i = 0; i < ET.length; i++) tot += ET[i].par;
    s += "Entra una carátula de <b>" + S.lado + "×" + S.lado + "</b> píxeles (3 canales). Cada etapa reduce el lado y aumenta los canales: ";
    for (i = 0; i < 6; i++) s += z[i].n + " <b>" + z[i].lado + "×" + z[i].lado + "</b>" + (i < 5 ? " → " : ".");
    s += "<br>Al final, <b>avgpool</b> hace la media de esos " + z[5].lado + "×" + z[5].lado + " = " + (z[5].lado * z[5].lado) + " valores en cada uno de los 512 canales, y <b>fc</b> da 1000 puntuaciones. Por eso la red acepta cualquier tamaño.";
    s += "<br>Los parámetros son siempre <b>" + fmt(tot) + "</b>: no dependen del tamaño. Lo que sí crece es la memoria: solo conv1 produce <b>" + fmt(z[0].lado * z[0].lado * 64) + "</b> números por imagen.";
    if (z[5].lado < 2) s += "<br><span class='bad'>⚠ layer4 se queda en 1×1: ya no queda ninguna estructura espacial que promediar.</span>";
    else if (S.lado !== 224) s += "<br><span class='bad'>⚠ No es el tamaño con que se entrenó (224): funciona, pero ve las imágenes a otra escala y suele acertar menos.</span>";
    else s += "<br><span class='good'>✓ Es el tamaño de ImageNet, el de su entrenamiento: llega 7×7 a avgpool.</span>";
    out.set(s); view.redraw();
  }
  update();
});
