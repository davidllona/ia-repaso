/* Experimento: cada modelo preentrenado espera los píxeles en SU escala. Un mismo píxel RGB se convierte con
   las reglas de VGG16/ResNet50 (BGR y resta de la media de ImageNet), MobileNetV2 ([-1, 1]), EfficientNet (sin cambios)
   y con el error típico (dividir entre 255 y dárselo a VGG16). Los números son exactos. */
Lab.register("curso3/c3m2-preproceso", function (root, api) {
  var st = { r: 200, g: 100, b: 50 };
  var MEAN = { b: 103.939, g: 116.779, r: 123.68 };

  function rows() {
    var R = st.r, G = st.g, B = st.b;
    return [
      { name: "VGG16 / ResNet50", note: "BGR − media", v: [B - MEAN.b, G - MEAN.g, R - MEAN.r], lab: ["B", "G", "R"], range: 255 },
      { name: "MobileNetV2", note: "x/127,5 − 1", v: [R / 127.5 - 1, G / 127.5 - 1, B / 127.5 - 1], lab: ["R", "G", "B"], range: 1 },
      { name: "EfficientNet", note: "sin cambios (reescala dentro)", v: [R, G, B], lab: ["R", "G", "B"], range: 255 },
      { name: "Solo /255", note: "[0, 1]", v: [R / 255, G / 255, B / 255], lab: ["R", "G", "B"], range: 1 },
      { name: "ERROR: x/255 → VGG16", note: "BGR − media sobre [0, 1]", v: [B / 255 - MEAN.b, G / 255 - MEAN.g, R / 255 - MEAN.r], lab: ["B", "G", "R"], range: 255 }
    ];
  }

  var ui = api.controls(root);
  function pon(r, g, b) { st.r = r; st.g = g; st.b = b; sR.set(r, true); sG.set(g, true); sB.set(b, true); update(); }
  ui.button("Naranja (200, 100, 50)", function () { pon(200, 100, 50); }, "primary");
  ui.button("Negro (0, 0, 0)", function () { pon(0, 0, 0); });
  ui.button("Blanco (255, 255, 255)", function () { pon(255, 255, 255); });
  var sR = ui.slider({ label: "Rojo (R)", min: 0, max: 255, step: 1, value: st.r, onInput: function (v) { st.r = v; update(); } });
  var sG = ui.slider({ label: "Verde (G)", min: 0, max: 255, step: 1, value: st.g, onInput: function (v) { st.g = v; update(); } });
  var sB = ui.slider({ label: "Azul (B)", min: 0, max: 255, step: 1, value: st.b, onInput: function (v) { st.b = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.55, minH: 300, maxH: 400, label: "Valores de un mismo píxel según el preprocesado de cada modelo" });

  view.draw(function (ctx, w, h, C) {
    var D = api.d, R = rows(), top = 8, rh = (h - top - 6) / R.length, lw = Math.min(150, w * 0.4), fs = Math.min(11, w / 36), i, j;
    var swatch = "rgb(" + st.r + "," + st.g + "," + st.b + ")";
    R.forEach(function (row, k) {
      var y = top + k * rh, bad = k === 4;
      if (k % 2 === 0) D.rect(ctx, 0, y, w, rh, C.paper2 || C.paper);
      D.text(ctx, row.name, 6, y + rh * 0.42, { size: Math.max(11, fs), weight: 600, color: bad ? "#E5484D" : C.ink });
      D.text(ctx, row.note, 6, y + rh * 0.78, { size: Math.max(11, fs * 0.88), color: C.muted });
      /* tres barras (una por canal), eje cero en el centro del bloque */
      var bx = lw + 10, bw = w - bx - 8, zero = bx + bw / 2, half = bw / 2 - 40, bh = Math.max(5, (rh - 8) / 3);
      D.line(ctx, zero, y + 3, zero, y + rh - 3, C.muted, 1);
      row.v.forEach(function (v, c) {
        var frac = Math.max(-1, Math.min(1, v / row.range)), len = frac * half, yy = y + 4 + c * bh;
        var col = [C.cobalto, C.oliva, C.terracota][row.lab[c] === "R" ? 2 : (row.lab[c] === "G" ? 1 : 0)];
        D.rect(ctx, Math.min(zero, zero + len), yy, Math.max(1.5, Math.abs(len)), bh - 1.5, col);
        var txt = row.lab[c] + " " + (Math.abs(v) < 10 && row.range === 1 ? v.toFixed(2) : v.toFixed(0)).replace(".", ",").replace("-", "−");
        var right = len >= 0;
        D.text(ctx, txt, right ? zero + len + 4 : zero + len - 4, yy + bh - 3, { size: Math.max(11, Math.min(9.5, bh * 0.95)), mono: true, color: C.ink2, align: right ? "left" : "right" });
      });
    });
  });

  function n(x, k) { return x.toFixed(k).replace(".", ",").replace("-", "−"); }
  function update() {
    view.redraw();
    var R = rows(), v = R[0].v;
    var sw = "<span style='display:inline-block;width:1em;height:1em;vertical-align:-.15em;border:1px solid var(--ink);background:rgb(" + st.r + "," + st.g + "," + st.b + ")'></span>";
    var e0 = [0 - MEAN.b, 0 - MEAN.g, 0 - MEAN.r].map(function (x) { return n(x, 1); }).join("; ");
    var e1 = [1 - MEAN.b, 1 - MEAN.g, 1 - MEAN.r].map(function (x) { return n(x, 1); }).join("; ");
    out.set("Tu píxel: " + sw + " (R " + st.r + ", G " + st.g + ", B " + st.b + ").<br>" +
      "<b>VGG16/ResNet50</b> lo quiere con los canales al revés (B, G, R) y restando la media de ImageNet: (" + st.b + " − 103,9; " + st.g + " − 116,8; " + st.r + " − 123,7) = (<b>" + v.map(function (x) { return n(x, 1); }).join("; ") + "</b>).<br>" +
      "<b>MobileNetV2</b> lo quiere entre −1 y 1: (<b>" + R[1].v.map(function (x) { return n(x, 2); }).join("; ") + "</b>). <b>EfficientNet</b> lo quiere tal cual, de 0 a 255.<br>" +
      "<span class='bad'>⚠ El error: dividir entre 255 y luego aplicar lo de VGG16. Así, el negro queda en (" + e0 + ") y el blanco en (" + e1 + "): casi iguales. Toda la imagen se vuelve casi del mismo color y el modelo no ve nada, sin dar ningún error.</span>");
  }
  update();
});
