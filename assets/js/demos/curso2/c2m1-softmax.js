/* Experimento: softmax (logits → probabilidades), temperatura, entropía cruzada y su gradiente p − y.
   Disfraz: la red mira el tráiler de una película y decide su género (acción, comedia, terror). */
Lab.register("curso2/c2m1-softmax", function (root, api) {
  var M = api.math, D = api.d, C0 = api.colors();
  var NAMES = ["acción", "comedia", "terror"];
  var S = { z: [2.0, 1.0, 0.1], T: 1, cls: 0 };

  var view = api.view(root, { aspect: 2.1, minH: 250, maxH: 380, label: "Tres paneles para los géneros acción, comedia y terror: logits, probabilidades softmax y gradiente de la entropía cruzada" });
  var ui = api.controls(root), out = api.readout(root);
  var sl = [];
  NAMES.forEach(function (n, i) {
    sl.push(ui.slider({ label: "Logit (puntuación) de «" + n + "»", min: -4, max: 4, step: 0.1, value: S.z[i], fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.z[i] = v; update(); } }));
  });
  ui.slider({ label: "Temperatura T (1 = softmax normal; menos de 1 = más tajante; más de 1 = más dudosa)", min: 0.2, max: 4, step: 0.1, value: 1, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.T = v; update(); } });
  ui.segmented({ label: "Género real de la película (la respuesta correcta, en verde)", value: 0, options: NAMES.map(function (n, i) { return [i, n]; }), onChange: function (v) { S.cls = v; update(); } });

  function probs() { return M.softmax(S.z, S.T); }

  function draw(ctx, w, h, C) {
    var P = probs(), g = P.map(function (p, i) { return (i === S.cls ? 1 : 0) - p; });   // hacia dónde se mueve cada logit al aprender: −(p − y)
    var top = 40, bot = 24, ph = h - top - bot, pw = w / 3, i;
    var panels = [
      { t: "1 · logits", sub: "puntuación cruda" }, { t: "2 · probabilidad", sub: "softmax: suman 1" }, { t: "3 · corrección", sub: "↑ sube · ↓ baja" }
    ];
    panels.forEach(function (pn, k) {
      var x0 = k * pw;
      if (k > 0) D.line(ctx, x0, 8, x0, h - 8, C.line, 1, [3, 3]);
      D.text(ctx, pn.t, x0 + pw / 2, 18, { size: Math.max(11, Math.min(13, pw / 9)), weight: 600, align: "center", color: C.ink });
      D.text(ctx, pn.sub, x0 + pw / 2, 33, { size: 11, align: "center", color: C.muted });
    });
    var bw = Math.min(40, pw / 5), mid = top + ph / 2, fs = 11;
    for (i = 0; i < 3; i++) {
      var cx1 = pw * 0.5 + (i - 1) * pw * 0.34, cx2 = pw + cx1, cx3 = 2 * pw + cx1;
      var isC = i === S.cls;
      // logits
      var zh = S.z[i] / 4 * (ph / 2 - 14);
      D.line(ctx, pw * 0.08, mid, pw * 0.92, mid, C.muted, 1);
      D.rect(ctx, cx1 - bw / 2, zh >= 0 ? mid - zh : mid, bw, Math.abs(zh), C.cobalto, C.ink, 1.2);
      D.text(ctx, S.z[i].toFixed(1), cx1, zh >= 0 ? mid - zh - 5 : mid - zh + 14, { size: fs, mono: true, weight: 600, align: "center" });
      // probabilidades
      var base = top + ph, p = P[i], hh = p * (ph - 16);
      D.line(ctx, pw + pw * 0.08, base, pw + pw * 0.92, base, C.muted, 1);
      D.rect(ctx, cx2 - bw / 2, base - hh, bw, hh, isC ? C.oliva : C.terracota, C.ink, 1.2);
      D.text(ctx, p.toFixed(3), cx2, base - hh - 5, { size: fs, mono: true, weight: 600, align: "center", color: C.ink });
      // gradiente
      var gh = g[i] * (ph / 2 - 14);
      D.line(ctx, 2 * pw + pw * 0.08, mid, 2 * pw + pw * 0.92, mid, C.muted, 1);
      D.rect(ctx, cx3 - bw / 2, gh >= 0 ? mid - gh : mid, bw, Math.abs(gh), g[i] > 0 ? C.oliva : C.terracota, C.ink, 1.2);
      D.text(ctx, (g[i] > 0 ? "+" : "") + g[i].toFixed(3), cx3, gh >= 0 ? mid - gh - 5 : mid - gh + 14, { size: fs, mono: true, weight: 600, align: "center" });
      // nombres
      [cx1, cx2, cx3].forEach(function (cx) { D.text(ctx, pw < 150 ? ["acc.", "com.", "terr."][i] : NAMES[i], cx, h - 7, { size: pw < 150 ? 11 : Math.min(12, pw / 9, pw * 0.34 / 3.7), align: "center", weight: isC ? 700 : 400, color: isC ? C.olivaInk : C.ink2 }); });
    }
  }

  function update() {
    var P = probs(), pc = P[S.cls], L = -Math.log(Math.max(pc, 1e-12));
    var e = S.z.map(function (z) { return Math.exp((z - Math.max.apply(null, S.z)) / S.T); });
    var raw = S.z.map(function (z) { return Math.exp(z / S.T); }), sum = M.sum(raw);
    var g = P.map(function (p, i) { return p - (i === S.cls ? 1 : 0); });
    function pct(v) { return (v * 100).toFixed(1) + " %"; }
    var orden = P.map(function (p, i) { return i; }).sort(function (a, b) { return P[b] - P[a]; });
    out.set(
      "La softmax convierte las puntuaciones " + S.z.map(function (z) { return z.toFixed(1); }).join(" · ") + " en probabilidades: " +
      NAMES.map(function (n, i) { return n + " <b>" + pct(P[i]) + "</b>"; }).join(" · ") + " (suman " + pct(M.sum(P)) + "). " +
      "La red apuesta por <b>" + NAMES[orden[0]] + "</b>.<br>" +
      "<small>Cuenta: e elevado a cada puntuación" + (S.T !== 1 ? " (dividida antes entre T = " + S.T.toFixed(1) + ")" : "") + " da " + raw.map(function (v) { return v.toFixed(3); }).join(" · ") +
      "; suman " + sum.toFixed(3) + "; y cada uno se divide entre esa suma.</small><br>" +
      "La peli es de <b>" + NAMES[S.cls] + "</b> y la red le da " + pct(pc) + ": pérdida = −ln(" + pc.toFixed(3) + ") = <b>" + L.toFixed(3) + "</b>. " +
      (pc > 0.9 ? "<span class='good'>✓ Segura y acertada: pérdida casi 0 y casi no hay nada que corregir.</span>" :
        pc < 0.2 ? "<span class='bad'>⚠ Da muy poca probabilidad al género correcto: pérdida alta y corrección fuerte: su puntuación subirá (+" + (-g[S.cls]).toFixed(2) + " en el panel 3).</span>" :
        "Al aprender, la puntuación del género correcto sube (+" + (-g[S.cls]).toFixed(2) + " en el panel 3) y las demás bajan.") +
      (S.T < 1 ? "<br>Con T menor que 1 la softmax exagera las diferencias: el ganador se lleva casi todo." : S.T > 1 ? "<br>Con T mayor que 1 la softmax suaviza las diferencias: las probabilidades se igualan." : "")
    );
    view.redraw();
  }
  view.draw(draw); update();
});
