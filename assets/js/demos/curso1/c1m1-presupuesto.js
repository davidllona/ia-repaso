/* Experimento: optimización de decisiones. Repartir 100.000 € para anunciar el estreno de una película entre canales con rendimientos decrecientes. */
Lab.register("curso1/c1m1-presupuesto", function (root, api) {
  var CAN = [["YouTube", 2], ["Instagram", Math.sqrt(3)], ["TikTok", Math.sqrt(2)], ["Email", 1]], TOTAL = 100, S = 3;
  var w = [25, 25, 25, 25], sl = [];
  var ui = api.controls(root);
  CAN.forEach(function (c, i) {
    sl.push(ui.slider({ label: "Peso de " + c[0], min: 0, max: 100, step: 5, value: w[i], onInput: function (v) { w[i] = v; update(); } }));
  });
  ui.button("1 · Reparto igual", function () { set([25, 25, 25, 25]); });
  ui.button("2 · Reparto óptimo", function () { set(CAN.map(function (c) { return c[1] * c[1] * 10; })); }, "primary");
  ui.button("Todo en YouTube", function () { set([100, 0, 0, 0]); });
  var tabla = api.table(root, ["Canal", "Inviertes", "Ventas", "Último €"]);
  (function () { var st = document.createElement("style"); st.textContent = ".lab-table.c1m1-tb td,.lab-table.c1m1-tb th{padding:.3rem .28rem!important}@media (max-width:560px){.lab-table.c1m1-tb{font-size:.7rem!important}.lab-table.c1m1-tb th{font-size:.6rem!important}}"; root.appendChild(st); tabla.el.firstChild.classList.add("c1m1-tb"); })();
  var out = api.readout(root);

  function set(v) { w = v.slice(); sl.forEach(function (s, i) { s.set(w[i], true); }); update(); }
  function reparto(pesos) {
    var t = pesos.reduce(function (a, b) { return a + b; }, 0);
    return pesos.map(function (p) { return t ? TOTAL * p / t : TOTAL / pesos.length; });
  }
  /* Ventas (miles de €) = 3 · a · √inversión (miles de €): cada euro extra rinde menos que el anterior. */
  function ventas(x) { return x.reduce(function (s, xi, i) { return s + S * CAN[i][1] * Math.sqrt(xi); }, 0); }
  function update() {
    var x = reparto(w), tot = ventas(x), opt = reparto(CAN.map(function (c) { return c[1] * c[1]; })), vOpt = ventas(opt), vIgual = ventas([25, 25, 25, 25]);
    tabla.set(x.map(function (xi, i) {
      var marg = xi > 0 ? S * CAN[i][1] / (2 * Math.sqrt(xi)) : Infinity;
      return [CAN[i][0], f1(xi) + " k", f1(S * CAN[i][1] * Math.sqrt(xi)) + " k", isFinite(marg) ? marg.toFixed(2).replace(".", ",") + " €" : "∞"];
    }));
    var mi = 0, ma = 0;
    x.forEach(function (xi, i) { var m = xi > 0 ? S * CAN[i][1] / (2 * Math.sqrt(xi)) : Infinity; if (m < (x[mi] > 0 ? S * CAN[mi][1] / (2 * Math.sqrt(x[mi])) : Infinity)) mi = i; if (m > (x[ma] > 0 ? S * CAN[ma][1] / (2 * Math.sqrt(x[ma])) : Infinity)) ma = i; });
    out.set("Con tu reparto, los <b>100.000 €</b> traen <b>" + f1(tot) + " mil €</b> en ventas.<br>" +
      "Como referencia: repartir igual (25 mil € a cada canal) trae " + f1(vIgual) + " mil €; el mejor reparto posible (" + opt.map(function (o) { return Math.round(o); }).join(" / ") + " mil €) trae <b>" + f1(vOpt) + " mil €</b>.<br>" +
      (tot >= vOpt - 0.05 ? "<span class='good'>✓ Has llegado al óptimo: el último euro rinde lo mismo en todos los canales, así que mover dinero de uno a otro ya no mejora nada.</span>"
        : "<span class='bad'>⚠ Te faltan " + f1(vOpt - tot) + " mil € para el óptimo.</span> Pista: el último euro rinde más en <b>" + CAN[ma][0] + "</b> que en <b>" + CAN[mi][0] + "</b>; pasa dinero de " + CAN[mi][0] + " a " + CAN[ma][0] + "."));
  }
  function f1(v) { return v.toFixed(1).replace(".", ","); }
  update();
});
