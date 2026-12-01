/* Experimento: Naive Bayes de reseñas de películas (positiva / negativa) calculado en vivo con un corpus de 10 reseñas. */
Lab.register("curso1/c1m3-naive-bayes", function (root, api) {
  var D = api.d;
  var SPAM = ["genial emocionante increíble", "emocionante genial recomiendo", "recomiendo increíble genial", "emocionante increíble actores"];
  var HAM = ["actores predecible lenta", "aburrida predecible lenta", "actores aburrida", "predecible increíble", "actores lenta", "genial aburrida"];
  var VOCAB = ["aburrida", "actores", "emocionante", "genial", "increíble", "lenta", "predecible", "recomiendo"];   /* SPAM = reseñas positivas, HAM = reseñas negativas */
  var cs = {}, ch = {}, totS = 0, totH = 0, alpha = 1, on = {}, toggles = {};
  VOCAB.forEach(function (w) { cs[w] = 0; ch[w] = 0; on[w] = false; });
  SPAM.forEach(function (m) { m.split(" ").forEach(function (w) { cs[w]++; totS++; }); });
  HAM.forEach(function (m) { m.split(" ").forEach(function (w) { ch[w]++; totH++; }); });
  var PS = SPAM.length / (SPAM.length + HAM.length), PH = 1 - PS, V = VOCAB.length;

  var ui = api.controls(root);
  ui.select({ label: "1 · Reseña de ejemplo", value: "genial predecible", options: [["genial predecible", "genial predecible"], ["emocionante aburrida", "emocionante aburrida"], ["genial emocionante recomiendo", "genial emocionante recomiendo"], ["actores predecible", "actores predecible"], ["", "(vacía: elige tú las palabras)"]],
    onChange: function (v) { VOCAB.forEach(function (w) { on[w] = false; }); v.split(" ").forEach(function (w) { if (w) on[w] = true; }); sync(); update(); } });
  ui.slider({ label: "2 · Suavizado de Laplace (α): se suma a cada recuento", min: 0, max: 3, step: 0.5, value: alpha, fmt: function (v) { return v.toFixed(1).replace(".", ","); }, onInput: function (v) { alpha = v; update(); } });
  VOCAB.forEach(function (w) { toggles[w] = ui.toggle({ label: w, value: on[w], onChange: function (v) { on[w] = v; update(); } }); });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 5, minH: 84, maxH: 120, label: "Probabilidad final de reseña positiva y de reseña negativa para el texto elegido" });
  var tbl = api.table(root, ["Qué se multiplica", "Positiva", "Negativa"]);
  function sync() { VOCAB.forEach(function (w) { toggles[w].set(on[w]); }); }

  function pw(counts, tot, w) { return (counts[w] + alpha) / (tot + alpha * V); }
  function fmt(x) { return x === 0 ? "0" : (x < 0.0001 ? x.toExponential(2) : x.toFixed(4)); }
  function calc() {
    var ws = VOCAB.filter(function (w) { return on[w]; }), s = PS, h = PH, rows = [["Antes de leer", "4/10 = 0,4", "6/10 = 0,6"]];
    ws.forEach(function (w) {
      var a = pw(cs, totS, w), b = pw(ch, totH, w); s *= a; h *= b;
      var dS = totS + alpha * V, dH = totH + alpha * V, nm = function (x) { return String(+x.toFixed(1)).replace(".", ","); };
      rows.push(["«" + w + "»", "(" + nm(cs[w] + alpha) + ")/" + nm(dS) + " = " + a.toFixed(4).replace(".", ","), "(" + nm(ch[w] + alpha) + ")/" + nm(dH) + " = " + b.toFixed(4).replace(".", ",")]);
    });
    rows.push(["<b>Puntuación</b>", "<b>" + fmt(s).replace(".", ",") + "</b>", "<b>" + fmt(h).replace(".", ",") + "</b>"]);
    return { ws: ws, s: s, h: h, rows: rows, post: (s + h) > 0 ? s / (s + h) : null };
  }
  function draw(ctx, w, h, C) {
    var r = calc(), x0 = 14, bw = w - 28, by = h / 2 - 15, bh = 30;
    D.rect(ctx, x0, by, bw, bh, C.paper2, C.ink, 1.5);
    if (r.post === null) { D.text(ctx, "0 / 0: sin suavizado el modelo no puede decidir", w / 2, by + 20, { size: 13, align: "center", color: C.terracotaInk, weight: 600 }); return; }
    var ws = bw * r.post;
    D.rect(ctx, x0, by, ws, bh, C.terracota); D.rect(ctx, x0 + ws, by, bw - ws, bh, C.cobalto); D.rect(ctx, x0, by, bw, bh, null, C.ink, 1.5);
    D.text(ctx, "positiva " + (r.post * 100).toFixed(1).replace(".", ",") + " %", x0, by - 8, { size: 12, color: C.terracotaInk, weight: 600 });
    D.text(ctx, "negativa " + ((1 - r.post) * 100).toFixed(1).replace(".", ",") + " %", x0 + bw, by - 8, { size: 12, color: C.cobaltoInk, weight: 600, align: "right" });
    D.line(ctx, x0 + bw / 2, by - 3, x0 + bw / 2, by + bh + 3, C.ink, 1.5);
    D.text(ctx, "50 %", x0 + bw / 2, by + bh + 16, { size: 11, color: C.muted, align: "center" });
  }
  function update() {
    var r = calc(); tbl.set(r.rows); view.redraw();
    var c4 = function (x) { return fmt(x).replace(".", ","); };
    var msg = r.ws.length ? "«" + r.ws.join(" ") + "»" : "(sin palabras)";
    var txt = "Reseña " + msg + " con α = <b>" + alpha.toFixed(1).replace(".", ",") + "</b>.<br>";
    if (r.post === null) txt += "<span class='bad'>⚠ Las dos puntuaciones valen 0, así que no se puede decidir (0 entre 0). Una palabra que nunca salió en reseñas positivas anula la positiva, y otra que nunca salió en negativas anula la negativa. Sube α por encima de 0.</span>";
    else {
      txt += "Puntuación positiva <b>" + c4(r.s) + "</b> y negativa <b>" + c4(r.h) + "</b>. Repartido al 100 %: <b>" + (r.post * 100).toFixed(1).replace(".", ",") + " %</b> positiva → el modelo dice <b>" + (r.post > 0.5 ? "positiva" : "negativa") + "</b>.";
      if (alpha === 0 && (r.s === 0 || r.h === 0)) txt += "<br><span class='bad'>⚠ Sin suavizado, una sola palabra que nunca salió en una clase pone esa clase a 0: el modelo está seguro al 100 % con muy poca información.</span>";
      else if (alpha >= 2.5 && r.ws.length) txt += "<br>Con α tan alto todas las palabras parecen igual de probables en las dos clases, y el resultado se acerca al 40 % que diría <b>sin leer nada</b>.";
    }
    out.set(txt);
  }
  VOCAB.forEach(function (w) { on[w] = false; }); on["genial"] = true; on["predecible"] = true; sync();
  view.draw(draw); update();
});
