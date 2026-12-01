/* Experimento: forward propagation paso a paso en una red 2-2-1 (todas las multiplicaciones y sumas a la vista).
   Disfraz: x1 = cuánto encaja el género con el usuario, x2 = duración de la peli, y = 1 si el usuario la termina. */
Lab.register("curso2/c2m1-forward", function (root, api) {
  var M = api.math, D = api.d;
  var P0 = { w11: 0.4, w12: -0.6, b1: 0.1, w21: 0.7, w22: 0.2, b2: -0.3, v1: 0.5, v2: -0.8, c: 0.2 };
  var S = { x1: 1, x2: 0.5, y: 1, step: 0, act: "sigmoid", P: Object.assign({}, P0), seed: 3 };
  var ACT = {
    sigmoid: { f: function (z) { return 1 / (1 + Math.exp(-z)); }, sym: "σ", def: function (z) { return "1 / (1 + e^(−" + n4(z) + "))"; } },
    tanh: { f: Math.tanh, sym: "tanh", def: function (z) { return "tanh(" + n4(z) + ")"; } },
    relu: { f: function (z) { return Math.max(0, z); }, sym: "ReLU", def: function (z) { return "max(0, " + n4(z) + ")"; } }
  };
  var sig = function (z) { return 1 / (1 + Math.exp(-z)); };
  function mi(s) { return s.replace(/-/g, "−"); }
  function n4(v) { return mi((Math.abs(v) < 5e-5 ? 0 : v).toFixed(4)); }
  function n2(v) { return mi((Math.abs(v) < 5e-3 ? 0 : v).toFixed(2)); }
  function par(v, k) { return v < 0 ? "(" + mi(v.toFixed(k)) + ")" : v.toFixed(k); }

  function calc() {
    var P = S.P, A = ACT[S.act], R = {};
    R.z1 = P.w11 * S.x1 + P.w12 * S.x2 + P.b1; R.h1 = A.f(R.z1);
    R.z2 = P.w21 * S.x1 + P.w22 * S.x2 + P.b2; R.h2 = A.f(R.z2);
    R.zo = P.v1 * R.h1 + P.v2 * R.h2 + P.c; R.yh = sig(R.zo);
    R.L = -(S.y * Math.log(R.yh) + (1 - S.y) * Math.log(1 - R.yh));
    return R;
  }

  var uiPasos = api.controls(root), out = api.readout(root);
  uiPasos.button("◀ Paso anterior", function () { S.step = Math.max(0, S.step - 1); update(); });
  uiPasos.button("Paso siguiente ▶", function () { S.step = Math.min(7, S.step + 1); update(); }, "primary");
  uiPasos.button("Calcular todo", function () { S.step = 7; update(); });
  var view = api.view(root, { aspect: 2.0, minH: 290, maxH: 400, label: "Red neuronal 2-2-1 que predice si un usuario terminará una película, con los valores calculados paso a paso" });
  var ui = api.controls(root);
  function upd() { S.step = Math.min(S.step, 7); update(); }
  ui.slider({ label: "x₁ · encaje del género con el usuario", min: -2, max: 2, step: 0.1, value: S.x1, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.x1 = v; upd(); } });
  ui.slider({ label: "x₂ · duración de la peli", min: -2, max: 2, step: 0.1, value: S.x2, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.x2 = v; upd(); } });
  ui.select({ label: "Activación de la capa oculta", value: "sigmoid", options: [["sigmoid", "Sigmoide"], ["tanh", "tanh"], ["relu", "ReLU"]], onChange: function (v) { S.act = v; upd(); } });
  ui.segmented({ label: "Respuesta correcta y (solo se usa en el último paso, la pérdida)", value: 1, options: [[1, "y = 1 (la termina)"], [0, "y = 0 (la abandona)"]], onChange: function (v) { S.y = v; upd(); } });
  ui.button("Pesos al azar", function () {
    var r = api.rng(S.seed++); Object.keys(S.P).forEach(function (k) { S.P[k] = Math.round(r.normal(0, 0.8) * 10) / 10; }); update();
  });
  ui.button("Pesos del ejemplo", function () { S.P = Object.assign({}, P0); update(); });

  function draw(ctx, w, h, C) {
    var R = calc(), P = S.P, st = S.step, r = M.clamp(w * 0.05, 15, 26), fs = w > 600 ? 12 : 11;
    var N = { x1: [0.1 * w, 0.27 * h], x2: [0.1 * w, 0.73 * h], h1: [0.46 * w, 0.27 * h], h2: [0.46 * w, 0.73 * h], o: [0.84 * w, 0.5 * h] };
    var active = { 1: ["x1h1", "x2h1"], 3: ["x1h2", "x2h2"], 5: ["h1o", "h2o"] }[st] || [];
    function edge(id, a, b, wt, t) {
      var A = N[a], B = N[b], on = active.indexOf(id) >= 0;
      var col = on ? C.marker : (wt >= 0 ? C.cobalto : C.terracota);
      ctx.save(); ctx.globalAlpha = on ? 1 : 0.7;
      D.line(ctx, A[0], A[1], B[0], B[1], on ? C.ink : col, on ? 4.5 : 1 + Math.min(2.2, Math.abs(wt) * 1.6));
      if (on) D.line(ctx, A[0], A[1], B[0], B[1], C.marker, 2.5);
      ctx.restore();
      var lx = A[0] + (B[0] - A[0]) * t, ly = A[1] + (B[1] - A[1]) * t, s = n2(wt);
      ctx.save(); ctx.font = "600 11px 'IBM Plex Mono',monospace"; var tw = ctx.measureText(s).width + 6; ctx.restore();
      D.rect(ctx, lx - tw / 2, ly - 8, tw, 16, C.surface, on ? C.ink : null, 1);
      D.text(ctx, s, lx, ly + 4, { size: 11, mono: true, weight: 600, align: "center", color: C.ink });
    }
    edge("x1h1", "x1", "h1", P.w11, 0.5); edge("x1h2", "x1", "h2", P.w21, 0.72);
    edge("x2h1", "x2", "h1", P.w12, 0.72); edge("x2h2", "x2", "h2", P.w22, 0.5);
    edge("h1o", "h1", "o", P.v1, 0.5); edge("h2o", "h2", "o", P.v2, 0.5);
    function node(k, txt, fill, hot, known) {
      var p = N[k]; D.circle(ctx, p[0], p[1], r, fill, hot ? C.terracota : C.ink, hot ? 4 : 2);
      D.text(ctx, known ? txt : "?", p[0], p[1] + 4, { size: r > 19 ? 13 : 11, mono: true, weight: 600, align: "center", color: known ? C.ink : C.muted });
    }
    node("x1", S.x1.toFixed(1), C.paper, false, true); node("x2", S.x2.toFixed(1), C.paper, false, true);
    node("h1", n2(R.h1), C.cobaltoWash, st === 2, st >= 2); node("h2", n2(R.h2), C.cobaltoWash, st === 4, st >= 4);
    node("o", n2(R.yh), C.terracotaWash, st === 6, st >= 6);
    function lines(k, arr, below) {
      var p = N[k], y0 = below ? p[1] + r + 15 : p[1] - r - 7 - 14 * (arr.length - 1);
      arr.forEach(function (t, i) { D.text(ctx, t[0], p[0], y0 + 14 * i, { size: fs, mono: true, align: "center", weight: t[1] ? 600 : 400, color: t[1] ? C.ink : C.muted }); });
    }
    lines("x1", [["x₁", true]], false); lines("x2", [["x₂", true]], true);
    lines("h1", [[st >= 1 ? "z₁ = " + n4(R.z1) : "z₁ = ?", st === 1], ["b₁ = " + n2(P.b1), false], ["h₁", true]], false);
    lines("h2", [["h₂", true], ["b₂ = " + n2(P.b2), false], [st >= 3 ? "z₂ = " + n4(R.z2) : "z₂ = ?", st === 3]], true);
    lines("o", [[st >= 5 ? "z_o = " + n4(R.zo) : "z_o = ?", st === 5], ["c = " + n2(P.c), false], ["ŷ", true]], false);
    lines("o", [["y = " + S.y, false], [st >= 7 ? "L = " + n4(R.L) : "L = ?", st === 7]], true);
  }

  function update() {
    var R = calc(), P = S.P, A = ACT[S.act], st = S.step, s = "";
    var titles = ["Paso 0 de 7 · Entran los datos", "Paso 1 de 7 · La neurona oculta 1 suma", "Paso 2 de 7 · La neurona oculta 1 se activa",
      "Paso 3 de 7 · La neurona oculta 2 suma", "Paso 4 de 7 · La neurona oculta 2 se activa", "Paso 5 de 7 · La salida suma",
      "Paso 6 de 7 · La salida se activa: la predicción", "Paso 7 de 7 · La nota: la pérdida"];
    var actNom = { sigmoid: "sigmoide", tanh: "tanh", relu: "ReLU" }[S.act];
    s += "<b>" + titles[st] + "</b><br>";
    if (st === 0) s += "El usuario tiene x₁ = <b>" + S.x1.toFixed(1) + "</b> (encaje del género) y x₂ = <b>" + S.x2.toFixed(1) + "</b> (duración). Las neuronas de dentro aún no han calculado nada: por eso tienen «?». Pulsa «Paso siguiente ▶».";
    if (st === 1) s += "Multiplica cada dato por el peso de su línea y suma el bias: z₁ = " + par(P.w11, 2) + "·" + par(S.x1, 1) + " + " + par(P.w12, 2) + "·" + par(S.x2, 1) + " + " + par(P.b1, 2) + " = " + n4(P.w11 * S.x1) + " + " + par(P.w12 * S.x2, 4) + " + " + par(P.b1, 4) + " = <b>" + n4(R.z1) + "</b>.";
    if (st === 2) s += "La activación (" + actNom + ") transforma esa suma: h₁ = " + A.sym + "(" + n4(R.z1) + ") = <b>" + n4(R.h1) + "</b>. Ese número ya aparece dentro del círculo h₁.";
    if (st === 3) s += "La misma cuenta, con sus propios pesos: z₂ = " + par(P.w21, 2) + "·" + par(S.x1, 1) + " + " + par(P.w22, 2) + "·" + par(S.x2, 1) + " + " + par(P.b2, 2) + " = " + n4(P.w21 * S.x1) + " + " + par(P.w22 * S.x2, 4) + " + " + par(P.b2, 4) + " = <b>" + n4(R.z2) + "</b>.";
    if (st === 4) s += "Activación: h₂ = " + A.sym + "(" + n4(R.z2) + ") = <b>" + n4(R.h2) + "</b>. La capa oculta ya está completa.";
    if (st === 5) s += "Ahora las entradas de la salida son h₁ y h₂: z_o = " + par(P.v1, 2) + "·" + n4(R.h1) + " + " + par(P.v2, 2) + "·" + n4(R.h2) + " + " + par(P.c, 2) + " = " + n4(P.v1 * R.h1) + " + " + par(P.v2 * R.h2, 4) + " + " + par(P.c, 4) + " = <b>" + n4(R.zo) + "</b>.";
    if (st === 6) s += "La sigmoide de la salida lo convierte en probabilidad: ŷ = σ(" + n4(R.zo) + ") = <b>" + n4(R.yh) + "</b>. La red dice: <b>" + (R.yh * 100).toFixed(1) + " %</b> de que termine la peli" + (Math.abs(R.yh - 0.5) < 0.05 ? ", casi una moneda al aire." : ".");
    if (st === 7) s += "Ahora sí se usa la respuesta correcta (y = " + S.y + ", " + (S.y ? "la termina" : "la abandona") + "): pérdida L = " + (S.y === 1 ? "−ln(" + n4(R.yh) + ")" : "−ln(1 − " + n4(R.yh) + ")") + " = <b>" + n4(R.L) + "</b>. Cuanto más baja, mejor." +
      (R.L > 0.6 ? "<br><span class='bad'>⚠ Pérdida alta: la red todavía no acierta.</span>" : "<br><span class='good'>✓ Pérdida baja: la red acierta.</span>");
    out.set(s);
    view.redraw();
  }
  view.draw(draw); update();
});
