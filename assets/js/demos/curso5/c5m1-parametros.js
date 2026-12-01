/* Experimento: formas y parámetros de una red de una capa oculta nn.Linear(d_in, h) → activación → nn.Linear(h, d_out).
   Se eligen d_in, h, d_out y el tamaño del lote y se ve la forma de cada tensor y cuántos números hay que aprender. */
Lab.register("curso5/c5m1-parametros", function (root, api) {
  var D = api.d;
  var S = { din: 64, h: 16, dout: 10, n: 32 };
  var PRESETS = [["XOR 2-2-1", 2, 2, 1, 4], ["Lunas 2-8-1", 2, 8, 1, 32], ["Dígitos 64-16-10", 64, 16, 10, 32], ["MNIST 784-100-10", 784, 100, 10, 100]];

  var ui = api.controls(root), out = api.readout(root);
  var sIn, sH, sOut, sN;
  sIn = ui.slider({ label: "1 · Rasgos de entrada (d_in)", min: 1, max: 784, step: 1, value: S.din, fmt: function (v) { return v; }, onInput: function (v) { S.din = v; update(); } });
  sH = ui.slider({ label: "2 · Neuronas ocultas (h)", min: 1, max: 256, step: 1, value: S.h, fmt: function (v) { return v; }, onInput: function (v) { S.h = v; update(); } });
  sOut = ui.slider({ label: "3 · Neuronas de salida (d_out)", min: 1, max: 20, step: 1, value: S.dout, fmt: function (v) { return v; }, onInput: function (v) { S.dout = v; update(); } });
  sN = ui.slider({ label: "4 · Tamaño del lote (N)", min: 1, max: 256, step: 1, value: S.n, fmt: function (v) { return v; }, onInput: function (v) { S.n = v; update(); } });
  PRESETS.forEach(function (p) {
    ui.button(p[0], function () { S.din = p[1]; S.h = p[2]; S.dout = p[3]; S.n = p[4]; sIn.set(p[1], true); sH.set(p[2], true); sOut.set(p[3], true); sN.set(p[4], true); update(); });
  });

  var view = api.view(root, { aspect: 3.2, minH: 150, maxH: 170, label: "Barra con la parte de los parámetros que corresponde a cada tensor" });
  function fmtN(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function parts() {
    return [
      { k: "W1", n: S.h * S.din, t: "W1 " + S.h + "×" + S.din },
      { k: "b1", n: S.h, t: "b1" },
      { k: "W2", n: S.dout * S.h, t: "W2 " + S.dout + "×" + S.h },
      { k: "b2", n: S.dout, t: "b2" }
    ];
  }
  view.draw(function (ctx, w, h, C) {
    var P = parts(), tot = P.reduce(function (s, q) { return s + q.n; }, 0), x = 10, bw = w - 20, y = 34, bh = 34;
    var fills = [C.cobalto, C.cobaltoWash, C.terracota, C.terracotaWash];
    D.text(ctx, w < 520 ? "ancho = cuántos números hay que aprender" : "Cada trozo es un tensor de parámetros; su ancho es proporcional a cuántos números tiene", w / 2, 18, { size: 11, align: "center", color: C.muted });
    P.forEach(function (q, i) {
      var pw = bw * q.n / tot;
      D.rect(ctx, x, y, Math.max(pw, 1.5), bh, fills[i], C.ink, 1);
      q.x = x; q.w = pw; x += pw;
    });
    // etiquetas debajo, alternando alturas para que no se pisen
    var lastEnd = -100, row = 0, labs = [];
    P.forEach(function (q, i) {
      var label = q.t + " = " + fmtN(q.n), cx = q.x + q.w / 2;
      ctx.save(); ctx.font = "500 11px 'IBM Plex Mono',monospace"; var tw = ctx.measureText(label).width; ctx.restore();
      var left = Math.max(4, Math.min(w - tw - 4, cx - tw / 2));
      if (left < lastEnd + 6) row++; else row = 0;
      lastEnd = left + tw;
      var yy = y + bh + 16 + row * 15;
      D.line(ctx, cx, y + bh, cx, yy - 10, C.muted, 1);
      labs.push([label, left, yy, tw, i]);
    });
    labs.forEach(function (L) {
      D.rect(ctx, L[1] - 2, L[2] - 11, L[3] + 4, 14, C.paper);
      D.text(ctx, L[0], L[1], L[2], { size: 11, mono: true, weight: 500, color: L[4] < 2 ? C.cobaltoInk : C.terracotaInk });
    });
  });

  function update() {
    var P = parts(), tot = P.reduce(function (s, q) { return s + q.n; }, 0);
    out.set(
      "<b>Formas:</b> entran <b>" + S.n + "</b> ejemplos de <b>" + S.din + "</b> rasgos, x = <b>(" + S.n + ", " + S.din + ")</b>. La capa oculta lo convierte en <b>(" + S.n + ", " + S.h + ")</b> y la de salida en <b>(" + S.n + ", " + S.dout + ")</b>: siempre una fila por ejemplo.<br>" +
      "<b>Números que aprender:</b> capa 1 = " + S.h + "×" + S.din + " pesos + " + S.h + " sesgos = <b>" + fmtN(P[0].n + P[1].n) + "</b>; capa 2 = " + S.dout + "×" + S.h + " + " + S.dout + " = <b>" + fmtN(P[2].n + P[3].n) + "</b>. Total: <b>" + fmtN(tot) + "</b>. El lote (" + S.n + ") no aparece en la cuenta.<br>" +
      "<span class='bad'>⚠ Si le pasas ejemplos con " + (S.din + 1) + " rasgos en vez de " + S.din + ", PyTorch falla: <code>RuntimeError: mat1 and mat2 shapes cannot be multiplied (" + S.n + "x" + (S.din + 1) + " and " + S.din + "x" + S.h + ")</code></span>");
    view.redraw();
  }
  update();
});
