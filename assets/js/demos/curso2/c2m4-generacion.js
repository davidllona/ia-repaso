/* Experimento: generar texto token a token. MODELO JUGUETE: no es un Transformer, es una tabla de conteos (n-gramas) de un corpus
   de 30 líneas de subtítulos de una película de piratas. Lo que sí es real es el final del proceso: logits -> temperatura -> top-k -> top-p -> muestreo. */
Lab.register("curso2/c2m4-generacion", function (root, api) {
  var D = api.d, C0 = api.colors();
  var CORPUS = [
    "el capitán duerme en el camarote .", "el capitán bebe ron en la cubierta .", "el loro duerme en el puerto .", "el loro corre por el barco .",
    "el loro come carne en la cubierta .", "la sirena lee un mapa en el camarote .", "la sirena corre por el barco .", "el capitán corre por el puerto .",
    "la luna brilla sobre el mar .", "el sol brilla sobre el barco .", "el capitán mira la luna .", "el loro mira al capitán .",
    "el capitán mira al loro .", "la sirena bebe ron en la cubierta .", "el grumete come pan en el puerto .", "el grumete lee un mapa en la cubierta .",
    "el loro bebe agua en el puerto .", "el capitán come pescado en la cubierta .", "la sirena mira el mar .", "el sol brilla sobre el puerto .",
    "el grumete corre por el puerto .", "el capitán duerme en la cubierta .", "la sirena duerme en el camarote .", "el loro mira la luna .",
    "el grumete bebe agua en la cubierta .", "la luna brilla sobre el puerto .", "el capitán corre por el barco .", "la sirena come pan en el puerto .",
    "el grumete mira el mar .", "el loro duerme en el camarote ."
  ];
  var S = { order: 1, T: 1, k: 15, p: 1, ctx: ["el"], text: [], last: null, seed: 3 };
  var rng = api.rng(S.seed);
  var uni = {}, bi = {}, tri = {};
  CORPUS.forEach(function (s) {
    var w = s.split(" ");
    w.forEach(function (t, i) {
      if (i > 0) { (bi[w[i - 1]] = bi[w[i - 1]] || {})[t] = ((bi[w[i - 1]] || {})[t] || 0) + 1; }
      if (i > 1) { var key = w[i - 2] + " " + w[i - 1]; (tri[key] = tri[key] || {})[t] = (tri[key][t] || 0) + 1; }
      uni[t] = (uni[t] || 0) + 1;
    });
  });
  function n(v, k) { return v.toFixed(k === undefined ? 3 : k).replace(".", ",").replace("-", "−"); }

  function counts() {
    var c = S.ctx, key;
    if (S.order === 2 && c.length >= 2) { key = c[c.length - 2] + " " + c[c.length - 1]; if (tri[key]) return { c: tri[key], via: "«" + key + "»" }; }
    key = c[c.length - 1];
    return { c: bi[key] || {}, via: "«" + key + "»" };
  }
  var R;
  function compute() {
    var base = counts(), toks = Object.keys(base.c), tot = 0;
    toks.forEach(function (t) { tot += base.c[t]; });
    var items = toks.map(function (t) { var p = base.c[t] / tot; return { t: t, n: base.c[t], p0: p, logit: Math.log(p) }; });
    items.sort(function (a, b) { return b.p0 - a.p0 || (a.t < b.t ? -1 : 1); });
    // temperatura
    var m = Math.max.apply(null, items.map(function (o) { return o.logit; })), z = 0;
    items.forEach(function (o) { o.e = Math.exp((o.logit - m) / S.T); z += o.e; });
    items.forEach(function (o) { o.p1 = o.e / z; o.keep = true; });
    // top-k
    items.forEach(function (o, i) { if (i >= S.k) o.keep = false; });
    // top-p (sobre lo que queda de top-k, ya ordenado por p1)
    var kept = items.filter(function (o) { return o.keep; }), ksum = 0;
    kept.forEach(function (o) { ksum += o.p1; });
    var acc = 0, cut = false;
    kept.forEach(function (o) { if (cut) { o.keep = false; return; } acc += o.p1 / ksum; if (acc >= S.p - 1e-9) cut = true; });
    var fin = 0; items.forEach(function (o) { if (o.keep) fin += o.p1; });
    items.forEach(function (o) { o.p2 = o.keep ? o.p1 / fin : 0; });
    var H = 0; items.forEach(function (o) { if (o.p2 > 0) H -= o.p2 * Math.log2(o.p2); });
    R = { items: items, via: base.via, H: H, nkeep: items.filter(function (o) { return o.keep; }).length };
  }

  var ui = api.controls(root), out = api.readout(root);
  var view = api.view(root, { aspect: 2.3, minH: 270, maxH: 310, label: "Probabilidad de cada palabra candidata para el siguiente token, antes y después de aplicar temperatura, top-k y top-p" });
  ui.select({ label: "Empezar con…", value: "el", options: [["el", "el"], ["el capitán", "el capitán"], ["el loro", "el loro"], ["la sirena", "la sirena"], ["la luna", "la luna"]], onChange: function (v) { reset(v); } });
  ui.segmented({ label: "Contexto que mira el modelo", value: 1, options: [[1, "1 palabra"], [2, "2 palabras"]], onChange: function (v) { S.order = v; update(); } });
  ui.slider({ label: "Temperatura T", min: 0.1, max: 3, step: 0.05, value: S.T, fmt: function (v) { return n(v, 2); }, onInput: function (v) { S.T = v; update(); } });
  ui.slider({ label: "top-k (cuántas candidatas se quedan)", min: 1, max: 15, step: 1, value: S.k, fmt: function (v) { return v >= 15 ? "todas" : v; }, onInput: function (v) { S.k = v; update(); } });
  ui.slider({ label: "top-p (masa de probabilidad que se queda)", min: 0.1, max: 1, step: 0.05, value: S.p, fmt: function (v) { return v >= 1 ? "100 %" : Math.round(v * 100) + " %"; }, onInput: function (v) { S.p = v; update(); } });
  ui.button("Generar la siguiente palabra", function () { step(); }, "primary");
  ui.button("Generar hasta el punto", function () { var g = 0; while (S.ctx[S.ctx.length - 1] !== "." && g++ < 14) step(true); update(); });
  ui.button("Borrar y volver a empezar", function () { reset(S.start || "el"); });
  S.start = "el";

  function reset(v) { S.start = v; S.ctx = v.split(" "); S.last = null; update(); }
  function step(quiet) {
    if (S.ctx[S.ctx.length - 1] === ".") return;       // la frase ya terminó
    compute();
    var u = rng.next(), acc = 0, pick = R.items[0], i;
    for (i = 0; i < R.items.length; i++) { acc += R.items[i].p2; if (u < acc) { pick = R.items[i]; break; } }
    if (pick.p2 === 0) pick = R.items.filter(function (o) { return o.keep; })[0] || R.items[0];
    S.last = { t: pick.t, p: pick.p2 }; S.ctx.push(pick.t);
    if (!quiet) update();
  }

  function draw(ctx, w, h, C) {
    var items = R.items.slice(0, 9), rowH = Math.min(26, (h - 36) / Math.max(items.length, 1)), L = 62, Rr = 64, bw = w - L - Rr - 8, i;
    D.text(ctx, "Candidatas para seguir tras " + R.via + " (" + R.items.length + ")", 8, 15, { size: 11.5, color: C.ink2, weight: 500 });
    items.forEach(function (o, k) {
      var y = 28 + k * rowH;
      D.text(ctx, o.t, L - 8, y + rowH * 0.62, { size: 12, align: "right", weight: o.keep ? 600 : 400, color: o.keep ? C.ink : C.muted });
      D.rect(ctx, L, y + 3, bw * o.p0, rowH - 6, C.line);
      if (o.keep) D.rect(ctx, L, y + rowH * 0.28, bw * o.p2, rowH * 0.44, C.cobalto);
      else D.text(ctx, "descartada", L + bw * Math.max(o.p0, 0.02) + 6, y + rowH * 0.62, { size: 11, color: C.muted });
      D.text(ctx, o.keep ? n(o.p2 * 100, 1) + " %" : n(o.p1 * 100, 1) + " %", w - 6, y + rowH * 0.62, { size: 11, mono: true, align: "right", color: o.keep ? C.cobaltoInk : C.muted });
    });
    if (R.items.length > 9) D.text(ctx, "… y " + (R.items.length - 9) + " candidatas más (menos probables)", 8, h - 6, { size: 11, color: C.muted });
  }
  compute();
  view.draw(draw);

  function update() {
    compute(); view.redraw();
    var txt = S.ctx.join(" "), fin = S.ctx[S.ctx.length - 1] === ".", top = R.items.filter(function (o) { return o.keep; })[0];
    out.set("Texto hasta ahora: <b>" + txt + "</b>" + (fin ? " <span class='good'>✓ frase terminada</span>" : "") +
      (S.last ? "<br>La última palabra, «<b>" + S.last.t + "</b>», salió en un sorteo en el que tenía un <b>" + n(S.last.p * 100, 1) + " %</b> de probabilidad." : "") +
      (fin ? "" : "<br>Para seguir tras " + R.via + ", el corpus tiene " + R.items.length + " candidata" + (R.items.length > 1 ? "s" : "") + "; con tus ajustes quedan <b>" + R.nkeep + "</b>. La favorita ahora es «<b>" + top.t + "</b>» (" + n(top.p2 * 100, 1) + " %).") +
      (fin ? "<br>Pulsa «Borrar y volver a empezar» para otra frase." :
       R.items.length === 1 ? "<br>Tras " + R.via + " el corpus solo conoce una continuación: no hay nada que sortear." :
       R.nkeep === 1 ? "<br><span class='bad'>⚠ Solo queda una candidata: saldrá siempre la misma frase (decodificación voraz o <i>greedy</i>).</span>" :
       S.T > 2 ? "<br><span class='bad'>⚠ T alta: las palabras raras ganan peso y el texto se vuelve más imprevisible.</span>" :
       S.T < 0.5 ? "<br>T baja: las favoritas ganan todavía más peso; el texto será seguro y repetitivo." : ""));
  }
  update();
});
