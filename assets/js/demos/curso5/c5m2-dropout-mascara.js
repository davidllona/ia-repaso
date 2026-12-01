/* Experimento: Dropout con 8 neuronas. Se sortea una máscara (cada neurona se apaga con probabilidad p), las supervivientes se
   reescalan por 1/(1−p) y se calcula la suma ponderada z = w·h de la neurona siguiente. Después se repite con miles de máscaras. */
Lab.register("curso5/c5m2-dropout-mascara", function (root, api) {
  var D = api.d, C0 = api.colors();
  var H = [0.8, 0.5, 0.9, 0.3, 0.6, 0.2, 0.7, 0.4], W = [1.0, -0.5, 0.8, 1.2, -0.7, 0.9, 0.5, -0.3];
  var ZEVAL = 0; for (var q = 0; q < 8; q++) ZEVAL += H[q] * W[q];
  var S = { p: 0.5, scale: true, mask: null, zs: [] };
  var R = api.rng(5);

  function sample() {
    var m = [], sc = S.scale ? 1 / (1 - S.p) : 1, i;
    for (i = 0; i < 8; i++) m.push(R.next() < S.p ? 0 : sc);
    return m;
  }
  function zOf(m) { var z = 0; for (var i = 0; i < 8; i++) z += W[i] * H[i] * m[i]; return z; }
  function many(n) { S.zs = []; for (var k = 0; k < n; k++) S.zs.push(zOf(sample())); }

  var ui = api.controls(root), out = api.readout(root);
  ui.slider({ label: "1 · Probabilidad de que falte cada crítico (p)", min: 0, max: 0.9, step: 0.05, value: S.p, fmt: function (v) { return v.toFixed(2); }, onInput: function (v) { S.p = v; S.mask = sample(); many(2000); update(); } });
  ui.toggle({ label: "2 · Reescalar: los presentes hablan ×1/(1−p) más alto", value: S.scale, onChange: function (v) { S.scale = v; S.mask = sample(); many(2000); update(); } });
  ui.button("Sortear otra máscara", function () { S.mask = sample(); update(); }, "primary");
  ui.button("Sortear 2000 máscaras", function () { many(2000); update(); });
  var vA = api.view(root, { aspect: 2.5, minH: 170, maxH: 250, label: "Panel de ocho críticos: cuáles faltan con la máscara actual y cómo suenan los que están" });
  var vB = api.view(root, { aspect: 3.0, minH: 140, maxH: 210, label: "Histograma de la suma ponderada z de la neurona siguiente con 2000 máscaras distintas" });

  function drawA(ctx, w, h, C) {
    var m = S.mask, bw = w / 8, base = h - 30, top = 22, ymax = Math.max(1, S.scale ? 1 / (1 - S.p) : 1) * 1.0, i;
    D.line(ctx, 4, base, w - 4, base, C.ink2, 1.2);
    for (i = 0; i < 8; i++) {
      var x = bw * i + bw * 0.14, bww = bw * 0.72, hh0 = (base - top) * H[i] / ymax, hh = (base - top) * H[i] * m[i] / ymax;
      if (m[i] === 0) { D.rect(ctx, x, base - hh0, bww, hh0, null, C.muted, 1.4); D.line(ctx, x, base - hh0, x + bww, base, C.terracota, 1.6); D.line(ctx, x + bww, base - hh0, x, base, C.terracota, 1.6); }
      else { D.rect(ctx, x, base - hh, bww, hh, C.cobalto, C.cobaltoInk, 1); ctx.save(); ctx.setLineDash([4, 3]); D.rect(ctx, x, base - hh0, bww, hh0, null, C.ink2, 1.4); ctx.restore(); }
      D.text(ctx, (w < 420 ? "" : "h" + (i + 1) + "=") + H[i].toFixed(1), x + bww / 2, h - 18, { size: 11, mono: true, align: "center", color: C.ink2 });
      D.text(ctx, m[i] === 0 ? "0" : (H[i] * m[i]).toFixed(2), x + bww / 2, h - 4, { size: 11, mono: true, align: "center", color: m[i] === 0 ? C.terracotaInk : C.cobaltoInk, weight: 500 });
    }
    D.text(ctx, "números: entusiasmo real / lo que se oye hoy", 6, 13, { size: 11, color: C.muted });
  }
  function drawB(ctx, w, h, C) {
    var zs = S.zs, lo = -3, hi = 5, nb = 36, cnt = new Array(nb).fill(0), i, mean = 0;
    for (i = 0; i < zs.length; i++) { mean += zs[i]; var b = Math.min(nb - 1, Math.max(0, Math.floor((zs[i] - lo) / (hi - lo) * nb))); cnt[b]++; }
    mean /= zs.length;
    var mx = Math.max.apply(null, cnt), x0 = 10, bw = w - 20, y0 = h - 32, hh = h - 52;
    D.line(ctx, x0, y0, x0 + bw, y0, C.ink2, 1.2);
    for (i = 0; i < nb; i++) D.rect(ctx, x0 + bw * i / nb + 0.5, y0 - hh * cnt[i] / mx, bw / nb - 1, hh * cnt[i] / mx, C.cobalto, null);
    function px(v) { return x0 + bw * (v - lo) / (hi - lo); }
    D.line(ctx, px(ZEVAL), 14, px(ZEVAL), y0, C.ink, 2, [5, 3]);
    D.line(ctx, px(mean), 14, px(mean), y0, C.terracota, 2.2);
    for (var t = lo; t <= hi; t++) D.text(ctx, String(t), px(t), y0 + 13, { size: 11, mono: true, align: "center", color: C.muted });
    D.text(ctx, "z = lo que recibe la neurona siguiente", x0 + bw / 2, h - 2, { size: 11, align: "center", color: C.ink2 });
    D.text(ctx, "sin dropout: " + ZEVAL.toFixed(2).replace(".", ","), Math.min(px(ZEVAL) + 5, w - 110), 12, { size: 11, color: C.ink, weight: 600 });
  }
  S.mask = sample(); many(2000);
  vA.draw(drawA); vB.draw(drawB);
  function update() {
    var zs = S.zs, mean = 0, sd = 0, i; zs.forEach(function (z) { mean += z; }); mean /= zs.length; zs.forEach(function (z) { sd += (z - mean) * (z - mean); }); sd = Math.sqrt(sd / zs.length);
    var nOff = S.mask.filter(function (v) { return v === 0; }).length, ok = Math.abs(mean - ZEVAL) < 0.05 * Math.max(1, Math.abs(ZEVAL));
    function c(x) { return x.toFixed(2).replace(".", ",").replace("-", "−"); }
    var esp = S.scale ? ZEVAL : (1 - S.p) * ZEVAL;
    var txt = "Con esta máscara faltan <b>" + nOff + " de 8</b> críticos" + (S.scale && S.p > 0 ? " y los presentes cuentan ×" + c(1 / (1 - S.p)) : "") + ". La neurona siguiente recibe z = <b>" + c(zOf(S.mask)) + "</b>; con el panel completo (sin dropout) recibiría <b>" + c(ZEVAL) + "</b>." +
      "<br>Repetido con <b>" + zs.length + "</b> máscaras al azar, z sale de media <b>" + c(mean) + "</b> (línea naranja)";
    if (S.p === 0) txt += ". Con p = 0 no falta nadie: siempre sale lo mismo.";
    else if (S.scale) txt += ". <span class='good'>✓ La media coincide con " + c(ZEVAL) + ": gracias al reescalado, en promedio la neurona siguiente recibe lo mismo entrenando que al predecir.</span>";
    else txt += ", que es (1 − " + c(S.p) + ") · " + c(ZEVAL) + " = " + c(esp) + ". <span class='bad'>⚠ Sin reescalar, al entrenar la señal es más floja; al predecir (sin dropout) llegaría " + c(1 / (1 - S.p)) + " veces más fuerte de lo que la red está acostumbrada.</span>";
    out.set(txt);
    vA.redraw(); vB.redraw();
  }
  update();
});
