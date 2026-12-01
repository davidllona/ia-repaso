/* Experimento: las opciones de nn.CrossEntropyLoss (weight, label_smoothing, ignore_index, reduction) sobre un lote de
   2 muestras. La fórmula replica la de PyTorch (comprobada contra torch con 24 combinaciones). */
Lab.register("curso4/c4m5-opciones-loss", function (root, api) {
  var M = api.math, K = 3;
  var LG = [[2.0, 1.0, 0.1], [0.5, 2.5, 0.2]], Y = [0, 2], PELI = ["Vengadores", "Resplandor"], GEN = ["acción", "comedia", "terror"];
  var S = { eps: 0, w2: 1, ign: false, red: "mean" };
  var ui = api.controls(root);
  ui.slider({ label: "1 · weight: peso del terror (clase 2; acción y comedia pesan 1)", min: 1, max: 5, step: 0.5, value: 1, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.w2 = v; update(); } });
  ui.slider({ label: "2 · label_smoothing: suavizado (ε)", min: 0, max: 0.3, step: 0.01, value: 0, fmt: function (v) { return v.toFixed(2); }, onInput: function (v) { S.eps = v; update(); } });
  ui.toggle({ label: "3 · ignore_index: no contar El Resplandor (y = −100)", value: false, onChange: function (v) { S.ign = v; update(); } });
  ui.select({ label: "4 · reduction: cómo se juntan las pérdidas", value: "mean", options: [["mean", "mean (la media, por defecto)"], ["sum", "sum (la suma)"], ["none", "none (una pérdida por tráiler)"]], onChange: function (v) { S.red = v; update(); } });
  var out = api.readout(root);
  var tab = api.table(root, ["tráiler", "real", "p<sub>y</sub>", "−ln p<sub>y</sub>", "pérdida"]);
  var tbl = tab.el.querySelector("table"); tbl.style.fontSize = "clamp(.7rem, 2.9vw, .85rem)";
  Array.prototype.forEach.call(tab.el.querySelectorAll("th"), function (t) { t.style.textTransform = "none"; t.style.setProperty("padding", ".3rem .25rem", "important"); });
  var padFix = function () { Array.prototype.forEach.call(tab.el.querySelectorAll("td"), function (t) { t.style.setProperty("padding", ".3rem .25rem", "important"); t.style.whiteSpace = "nowrap"; }); };
  Array.prototype.forEach.call(tab.el.querySelectorAll("th"), function (t) { t.style.textTransform = "none"; });
  function f(v, n) { return v.toFixed(n).replace("-", "−"); }
  function update() {
    var w = [1, 1, S.w2], rows = [], li = [], sw = 0, tot = 0, i, k;
    for (i = 0; i < 2; i++) {
      var ig = S.ign && i === 1, lp = M.softmax(LG[i]).map(Math.log), nll = -w[Y[i]] * lp[Y[i]], sm = 0;
      for (k = 0; k < K; k++) sm -= w[k] * lp[k];
      var l = (1 - S.eps) * nll + S.eps / K * sm;
      if (ig) { rows.push([PELI[i], "−100", "—", "—", "<i>ignorada</i>"]); li.push(null); continue; }
      li.push(l); sw += w[Y[i]]; tot += l;
      rows.push([PELI[i], GEN[Y[i]], Math.exp(lp[Y[i]]).toFixed(3), f(-lp[Y[i]], 3), "<b>" + f(l, 4) + "</b>"]);
    }
    tab.set(rows); padFix();
    var res, ff = function (v) { return f(v, 4).replace(".", ","); };
    if (S.red === "mean") res = "Pérdida del lote (<code>mean</code>): <b>" + ff(tot / sw) + "</b> = suma de pérdidas " + ff(tot) + " ÷ suma de pesos de los tráilers que cuentan " + sw.toFixed(1).replace(".", ",") + ".";
    else if (S.red === "sum") res = "Pérdida del lote (<code>sum</code>): <b>" + ff(tot) + "</b>, la suma sin dividir.";
    else res = "Con <code>none</code> no se juntan: una pérdida por tráiler, <b>(" + li.map(function (v) { return v === null ? "0" : ff(v); }).join("; ") + ")</b>.";
    var notas = [];
    if (S.w2 !== 1 && !S.ign) notas.push("El peso " + S.w2.toFixed(1).replace(".", ",") + " multiplica solo la pérdida de El Resplandor, cuyo género real es terror.");
    if (S.eps > 0) notas.push("Con suavizado, la respuesta correcta pasa a valer " + ((1 - S.eps + S.eps / K) * 100).toFixed(1).replace(".", ",") + " % y el resto se reparte: castiga estar demasiado seguro.");
    if (S.ign) notas.push("El Resplandor no cuenta para nada: ni suma pérdida ni peso.");
    out.set(res + (notas.length ? "<br>" + notas.join(" ") : "<br>Todo por defecto: la media normal de las dos sorpresas."));
  }
  update();
});
