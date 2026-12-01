/* Experimento: ToTensor + Normalize con números. Histograma REAL de los 115 008 píxeles de load_digits (niveles 0..16 → ToTensor los lleva a 0..1)
   y el mismo histograma tras (x - media) / desviación con la media y la desviación que elijas. */
Lab.register("curso4/c4m2-normalize", function (root, api) {
  var D = api.d, M = api.math;
  var CNT = [56272, 4095, 3296, 2944, 3261, 2803, 2559, 2627, 3464, 2585, 2711, 2845, 3668, 3509, 3609, 4304, 10456];
  var TOTAL = CNT.reduce(function (a, b) { return a + b; }, 0), L = CNT.length - 1;
  var mu0 = 0, sd0 = 0, k;
  CNT.forEach(function (c, i) { mu0 += c * i / L; }); mu0 /= TOTAL;
  CNT.forEach(function (c, i) { sd0 += c * Math.pow(i / L - mu0, 2); }); sd0 = Math.sqrt(sd0 / TOTAL);
  var S = { mu: 0.5, sd: 0.5, px: 128 };

  function f(v, d) { return v.toFixed(d).replace(".", ",").replace("-", "−"); }
  var ui = api.controls(root);
  var sMu = ui.slider({ label: "1 · Media que se resta (mean)", min: 0, max: 1, step: 0.01, value: S.mu, fmt: function (v) { return f(v, 2); }, onInput: function (v) { S.mu = v; update(); } });
  var sSd = ui.slider({ label: "2 · Desviación entre la que se divide (std)", min: 0.1, max: 1, step: 0.01, value: S.sd, fmt: function (v) { return f(v, 2); }, onInput: function (v) { S.sd = v; update(); } });
  var sPx = ui.slider({ label: "3 · Un píxel de ejemplo (0 = fondo, 255 = trazo)", min: 0, max: 255, step: 1, value: S.px, onInput: function (v) { S.px = v; update(); } });
  function setMS(m, s) { S.mu = m; S.sd = s; sMu.set(m, true); sSd.set(s, true); update(); }
  ui.button("Usar las del dataset", function () { setMS(Math.round(mu0 * 1e4) / 1e4, Math.round(sd0 * 1e4) / 1e4); }, "primary");
  ui.button("0,5 / 0,5", function () { setMS(0.5, 0.5); });
  ui.button("Las de MNIST (0,1307 / 0,3081)", function () { setMS(0.1307, 0.3081); });
  var out = api.readout(root);
  var v1 = api.view(root, { aspect: 3.2, minH: 120, maxH: 150, label: "Histograma de los píxeles entre 0 y 1, tras ToTensor" });
  var v2 = api.view(root, { aspect: 3.2, minH: 120, maxH: 150, label: "Histograma de los píxeles tras Normalize" });

  function hist(ctx, w, h, C, lo, hi, color, fill, title, mapx, pxv) {
    var pad = { l: 14, r: 14, t: 20, b: 22 }, W = w - pad.l - pad.r, H = h - pad.t - pad.b, mx = 20000, i;
    D.rect(ctx, pad.l, pad.t, W, H, C.surface, C.line, 1);
    for (i = 0; i <= L; i++) {
      var x = pad.l + (mapx(i / L) - lo) / (hi - lo) * W;
      var bh = Math.min(CNT[i] / mx, 1) * (H - 2), bwid = Math.max(3, (mapx(1) - mapx(0)) / L / (hi - lo) * W * 0.7);
      D.rect(ctx, x - bwid / 2, pad.t + H - bh, bwid, bh, fill, color, 1);
    }
    D.text(ctx, title, 14, 13, { size: 11, color: C.ink2, weight: 600 });
    if (w >= 560) D.text(ctx, "(la barra del 0, el fondo, sale cortada: 56 272 píxeles)", w - 14, 13, { size: 11, color: C.muted, align: "right" });
    var nt = 4;
    for (i = 0; i <= nt; i++) { var v = lo + (hi - lo) * i / nt; D.text(ctx, f(v, 2), M.clamp(pad.l + W * i / nt, 18, w - 18), h - 6, { size: 11, color: C.muted, align: "center", mono: true }); }
    /* el píxel de ejemplo */
    var xp = pad.l + (pxv - lo) / (hi - lo) * W;
    D.line(ctx, xp, pad.t, xp, pad.t + H, C.oliva, 2.5);
    return { pad: pad, W: W, lo: lo, hi: hi };
  }
  function d1(ctx, w, h, C) { hist(ctx, w, h, C, -0.05, 1.05, C.cobalto, C.cobaltoWash, "Tras ToTensor: valor = píxel ÷ 255", function (t) { return t; }, S.px / 255); }
  function d2(ctx, w, h, C) {
    var a = (0 - S.mu) / S.sd, b = (1 - S.mu) / S.sd, m = (b - a) * 0.05;
    var r = hist(ctx, w, h, C, a - m, b + m, C.terracota, C.terracotaWash, "Tras Normalize: (valor − " + f(S.mu, 2) + ") ÷ " + f(S.sd, 2), function (t) { return (t - S.mu) / S.sd; }, (S.px / 255 - S.mu) / S.sd);
    if (a - m < 0 && b + m > 0) { var x0 = r.pad.l + (0 - r.lo) / (r.hi - r.lo) * r.W; D.line(ctx, x0, r.pad.t, x0, r.pad.t + h - r.pad.t - r.pad.b, C.ink, 1.2, [3, 3]); }
  }
  v1.draw(d1); v2.draw(d2);

  function update() {
    var nm = (mu0 - S.mu) / S.sd, ns = sd0 / S.sd, a = (0 - S.mu) / S.sd, b = (1 - S.mu) / S.sd;
    var x = S.px / 255, z = (x - S.mu) / S.sd, good = Math.abs(nm) < 0.02 && Math.abs(ns - 1) < 0.03;
    out.set("Tras ToTensor, los píxeles del dataset van de 0 a 1, con media <b>" + f(mu0, 3) + "</b> y desviación <b>" + f(sd0, 3) + "</b>.<br>" +
      "Normalize con media " + f(S.mu, 2) + " y desviación " + f(S.sd, 2) + " los lleva a ir de <b>" + f(a, 2) + "</b> a <b>" + f(b, 2) + "</b>, con media <b>" + f(nm, 2) + "</b> y desviación <b>" + f(ns, 2) + "</b>.<br>" +
      "Tu píxel (línea verde): " + S.px + " ÷ 255 = <b>" + f(x, 3) + "</b> → (" + f(x, 3) + " − " + f(S.mu, 2) + ") ÷ " + f(S.sd, 2) + " = <b>" + f(z, 3) + "</b>.<br>" +
      (good ? "<span class='good'>✓ Con la media y la desviación del propio dataset, los datos quedan centrados en 0 y con desviación 1.</span>"
            : "<span class='bad'>⚠ Con estos números los datos no quedan centrados en 0 con desviación 1 (que es lo ideal). La forma del histograma, eso sí, es la misma.</span>"));
    v1.redraw(); v2.redraw();
  }
  update();
});
