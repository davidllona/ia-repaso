/* Experimento: etiquetas enteras u One-Hot, y qué loss hay que usar con cada formato. */
Lab.register("curso2/c2m2-onehot-sparse", function (root, api) {
  var M = api.math, st = { C: 4, fmt: "int", loss: "sparse", seed: 3, real: "mnist" };
  var N = 6, logits, ys;
  var REAL = { mnist: ["Dígitos MNIST · 10 clases", 60000, 10], genero: ["Géneros de peli · 20 clases", 1000000, 20],
    sub: ["Subgéneros · 1000 clases", 1000000, 1000], catalogo: ["Catálogo · 50 000 títulos", 1000000, 50000] };

  var tbl = api.table(root, ["peli", "p (softmax)", "y", "−ln p[y]"]);
  var ui = api.controls(root), out = api.readout(root);
  ui.slider({ label: "Número de géneros (clases)", min: 3, max: 6, step: 1, value: st.C, onInput: function (v) { st.C = v; gen(); update(); } });
  ui.segmented({ label: "1 · Formato de las etiquetas y", value: st.fmt, options: [["int", "enteros: 2, 0, 1…"], ["oh", "One-Hot: [0,0,1,0]"]], onChange: function (v) { st.fmt = v; update(); } });
  ui.select({ label: "2 · loss en compile()", value: st.loss, options: [["sparse", "sparse_categorical_crossentropy"], ["cat", "categorical_crossentropy"]], onChange: function (v) { st.loss = v; update(); } });
  ui.select({ label: "Escala real (para el cálculo de memoria)", value: st.real, options: Object.keys(REAL).map(function (k) { return [k, REAL[k][0]]; }), onChange: function (v) { st.real = v; update(); } });
  ui.button("Otras muestras", function () { st.seed += 5; gen(); update(); }, "warm");

  function gen() {
    var r = api.rng(10 + st.seed), i, j; logits = []; ys = [];
    for (i = 0; i < N; i++) {
      var z = []; for (j = 0; j < st.C; j++) z.push(r.normal(0, 1.4));
      var t = r.int(0, st.C - 1); z[t] += r.range(0.4, 2.2);
      logits.push(z); ys.push(t);
    }
  }
  function fmtN(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function bytes(b) {
    if (b < 1024) return b + " B"; if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
    if (b < 1073741824) return (b / 1048576).toFixed(1) + " MB"; return (b / 1073741824).toFixed(2) + " GB";
  }
  function update() {
    var rows = [], tot = 0, i, j;
    for (i = 0; i < N; i++) {
      var p = M.softmax(logits[i]), l = -Math.log(p[ys[i]]); tot += l;
      var yv = st.fmt === "int" ? String(ys[i]) : "[" + p.map(function (_, k) { return k === ys[i] ? 1 : 0; }).join(", ") + "]";
      var nar = root.clientWidth < 520;
      if (nar && st.fmt !== "int") yv = yv.replace(/, /g, ",");
      rows.push([i + 1, "[" + p.map(function (v) { return nar ? v.toFixed(2).replace(/^0/, "") : v.toFixed(2); }).join(nar ? "," : ", ") + "]", "<b>" + yv + "</b>", l.toFixed(nar ? 2 : 3)]);
    }
    tbl.set(rows);
    tbl.el.firstChild.style.fontSize = root.clientWidth < 520 ? ".72rem" : "";
    var shape = st.fmt === "int" ? "(" + N + ",)" : "(" + N + ", " + st.C + ")";
    var ok = (st.fmt === "int" && st.loss === "sparse") || (st.fmt === "oh" && st.loss === "cat");
    var lossName = st.loss === "sparse" ? "sparse_categorical_crossentropy" : "categorical_crossentropy";
    var msg;
    if (ok) msg = "<span class='good'>✓ El formato y la pérdida encajan: model.fit funciona.</span> Pérdida media de las " + N + " pelis = (" + rows.map(function (r) { return r[3]; }).join(" + ") + ") / " + N + " = <b>" + (tot / N).toFixed(3) + "</b>.";
    else if (st.fmt === "int") msg = "<span class='bad'>⚠ No encajan: <code>categorical_crossentropy</code> espera un vector One-Hot por peli y recibe un solo número. Keras se para con un error:</span><br><small><code>ValueError: Arguments `target` and `output` must have the same rank (ndim). Received: target.shape=(None,), output.shape=(None, " + st.C + ")</code></small>";
    else msg = "<span class='bad'>⚠ No encajan: <code>sparse_categorical_crossentropy</code> espera un número por peli y recibe un vector entero. Keras se para con un error:</span><br><small><code>ValueError: Argument `output` must have rank (ndim) `target.ndim - 1`. Received: target.shape=(None, " + st.C + "), output.shape=(None, " + st.C + ")</code></small>";
    var R = REAL[st.real], nOh = R[1] * R[2], bOh = nOh * 4, bInt = R[1] * 4;
    var conv = st.fmt === "oh" ? "y = keras.utils.to_categorical(y_enteros, num_classes=" + st.C + ")" : "y = y_enteros   # tal cual, sin convertir";
    out.set("Etiquetas como <b>" + (st.fmt === "int" ? "enteros" : "vectores One-Hot") + "</b> (forma " + shape + ") y pérdida <b>" + lossName.replace(/_/g, "_<wbr>") + "</b>.<br>" + msg +
      "<br><small>" + conv + "</small>" +
      "<br>Memoria de las etiquetas con " + R[0].split(" · ")[0] + ": como enteros, " + fmtN(R[1]) + " números ≈ <b>" + bytes(bInt) + "</b>; como One-Hot, " + fmtN(nOh) + " números ≈ <b>" + bytes(bOh) + "</b> (" + fmtN(R[2]) + " veces más).");
  }
  gen(); update();
});
