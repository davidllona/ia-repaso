/* Experimento: la escala de los pesos iniciales decide qué le pasa a la señal capa a capa (solo forward, con datos y pesos reales).
   x ~ N(0, 1) con 100 valores; cada capa es Linear(100, 100) con pesos N(0, σ²) y bias 0. */
Lab.register("curso5/c5m2-init-varianza", function (root, api) {
  var D = api.d, C0 = api.colors(), N = 100, B = 120, LMAX = 20;
  function pot(e) { var m = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" }; return "10" + String(e).split("").map(function (c) { return m[c]; }).join(""); }
  var S = { act: "tanh", sigma: 0.1, depth: 10 };
  var r = api.rng(11), X0 = new Float64Array(B * N), Z = [], i, l;
  for (i = 0; i < B * N; i++) X0[i] = r.normal(0, 1);
  for (l = 0; l < LMAX; l++) { var z = new Float64Array(N * N); for (i = 0; i < N * N; i++) z[i] = r.normal(0, 1); Z.push(z); }
  var PRE = { small: ["N(0; 0,01)", 0.01], big: ["N(0; 1)", 1], torch: ["Por defecto de nn.Linear", 1 / Math.sqrt(3 * N)], xavier: ["Xavier", Math.sqrt(2 / (2 * N))], he: ["He", Math.sqrt(2 / N)] };

  function run() {
    var a = X0, res = { std: [], layers: [] }, k, s, j;
    for (l = 0; l < S.depth; l++) {
      var nx = new Float64Array(B * N), W = Z[l], sg = S.sigma;
      for (s = 0; s < B; s++) for (j = 0; j < N; j++) {
        var sum = 0, base = j * N, off = s * N;
        for (k = 0; k < N; k++) sum += W[base + k] * a[off + k];
        sum *= sg; nx[off + j] = S.act === "tanh" ? Math.tanh(sum) : (sum > 0 ? sum : 0);
      }
      a = nx;
      var m = 0, v = 0; for (k = 0; k < a.length; k++) m += a[k]; m /= a.length; for (k = 0; k < a.length; k++) v += (a[k] - m) * (a[k] - m); v /= a.length;
      res.std.push(Math.sqrt(v)); res.layers.push(a);
    }
    return res;
  }

  var ui = api.controls(root), out = api.readout(root);
  ui.select({ label: "1 · Activación", value: S.act, options: [["tanh", "tanh"], ["relu", "ReLU"]], onChange: function (v) { S.act = v; update(); } });
  var sl = ui.slider({ label: "2 · Tamaño de los pesos de partida (σ)", min: -2, max: 0.5, step: 0.01, value: Math.log10(S.sigma), fmt: function (v) { return Math.pow(10, v).toFixed(3); }, onInput: function (v) { S.sigma = Math.pow(10, v); update(); } });
  ui.slider({ label: "3 · Capas", min: 1, max: LMAX, step: 1, value: S.depth, onInput: function (v) { S.depth = v; update(); } });
  Object.keys(PRE).forEach(function (k) { ui.button(PRE[k][0], function () { S.sigma = PRE[k][1]; sl.set(Math.log10(S.sigma), true); update(); }); });
  var R;
  var vA = api.view(root, { aspect: 2.2, minH: 210, maxH: 300, label: "Desviación típica de las activaciones en cada capa, en escala logarítmica" });
  var po = { xr: [0.5, 20.5], yr: [-12, 12], xticks: 1, yticks: 6, xlabel: "capa", ylabel: "dispersión", pad: { l: 56, r: 10, t: 12, b: 36 }, xfmt: function () { return ""; }, yfmt: function (v) { return pot(Math.round(v)); } };
  var pA = api.plot(vA, po);
  var vH = api.view(root, { aspect: 3.0, minH: 150, maxH: 210, label: "Histogramas de las activaciones en la primera capa, en una capa intermedia y en la última" });

  function drawA(ctx, w, h, C) {
    pA.xr = [0.5, S.depth + 0.5];
    var fac = S.sigma * Math.sqrt(N) / (S.act === "relu" ? Math.SQRT2 : 1), s1 = R.std[0], pts = [], i;
    var lg = R.std.map(function (v) { return Math.log10(Math.max(1e-300, v)); }), lt = [];
    for (i = 0; i < S.depth; i++) lt.push(Math.log10(Math.max(1e-300, s1 * Math.pow(fac, i))));
    var lo = Math.floor(Math.min(Math.min.apply(null, lg), 0)) - 1, hi = Math.ceil(Math.max(Math.max.apply(null, lg), 0)) + 1;
    lo = Math.max(lo, -40); hi = Math.min(hi, 40);
    if (hi - lo < 4) { hi += 2; lo -= 2; }
    var stp = (hi - lo) > 24 ? 8 : (hi - lo) > 12 ? 4 : (hi - lo) > 6 ? 2 : 1;
    lo = stp * Math.floor(lo / stp); hi = stp * Math.ceil(hi / stp);
    pA.yr = [lo, hi]; po.yticks = (hi - lo) / stp;
    pA.axes(ctx); ctx.save(); pA.clip(ctx);
    var th = []; for (i = 0; i < S.depth; i++) th.push([pA.x(i + 1), pA.y(Math.max(lo - 5, Math.min(hi + 5, lt[i])))]);
    D.path(ctx, th, C.terracota, 1.6, [5, 4]);
    for (i = 0; i < S.depth; i++) pts.push([pA.x(i + 1), pA.y(lg[i])]);
    D.path(ctx, pts, C.cobalto, 2.6);
    pts.forEach(function (p) { D.circle(ctx, p[0], p[1], 3.2, C.cobalto, C.paper, 1); });
    D.line(ctx, pA.box.x, pA.y(0), pA.box.x + pA.box.w, pA.y(0), C.muted, 1, [2, 3]);
    ctx.restore();
    var step = S.depth > 12 ? 2 : 1;
    for (i = 1; i <= S.depth; i += step) D.text(ctx, String(i), pA.x(i), pA.box.y + pA.box.h + 14, { size: 11, mono: true, align: "center", color: C.muted });
    D.text(ctx, "real", pA.box.x + 8, pA.box.y + 14, { size: 11, color: C.cobaltoInk, weight: 600 });
    D.text(ctx, "- - cuenta: ×σ·√n" + (S.act === "relu" ? "/√2" : "") + " por capa", pA.box.x + 44, pA.box.y + 14, { size: 11, color: C.terracotaInk, weight: 600 });
  }
  function drawH(ctx, w, h, C) {
    var idx = [0, Math.floor((S.depth - 1) / 2), S.depth - 1], names = ["capa 1", "capa " + (idx[1] + 1), "capa " + S.depth];
    if (S.depth === 1) { idx = [0]; names = ["capa 1"]; }
    var pw = w / idx.length, k, b;
    idx.forEach(function (li, p) {
      var a = R.layers[li], lo = S.act === "tanh" ? -1 : 0, hi = S.act === "tanh" ? 1 : Math.max(1e-12, Math.max.apply(null, Array.prototype.slice.call(a.subarray(0, Math.min(a.length, 4000)))));
      var nb = 20, cnt = new Array(nb).fill(0), sat = 0;
      for (k = 0; k < a.length; k++) { var bi = Math.min(nb - 1, Math.max(0, Math.floor((a[k] - lo) / (hi - lo) * nb))); cnt[bi]++; if (S.act === "tanh" && Math.abs(a[k]) > 0.99) sat++; }
      var mx = Math.max.apply(null, cnt), x0 = p * pw + 8, bw = pw - 16, y0 = h - 34, hh = h - 56;
      D.line(ctx, x0, y0, x0 + bw, y0, C.ink2, 1.2);
      for (b = 0; b < nb; b++) { var bh = hh * cnt[b] / mx; D.rect(ctx, x0 + bw * b / nb + 0.5, y0 - bh, bw / nb - 1, bh, S.act === "tanh" && (b === 0 || b === nb - 1) && cnt[b] / a.length > 0.2 ? C.terracota : C.cobalto, null); }
      D.text(ctx, names[p], x0 + bw / 2, 14, { size: 11.5, align: "center", weight: 600, color: C.ink2 });
      D.text(ctx, S.act === "tanh" ? "−1" : "0", x0, y0 + 13, { size: 11, mono: true, color: C.muted });
      D.text(ctx, S.act === "tanh" ? "1" : (hi < 100 ? hi.toFixed(1) : hi.toExponential(0)), x0 + bw, y0 + 13, { size: 11, mono: true, color: C.muted, align: "right" });
      D.text(ctx, S.act === "tanh" ? "en ±1: " + (100 * sat / a.length).toFixed(0) + " %" : "disp. " + R.std[li].toExponential(1).replace(".", ","), x0 + bw / 2, y0 + 27, { size: 11, mono: true, color: C.ink2, align: "center" });
    });
  }
  function sci(v) { if (v === 0) return "0"; var e = v.toExponential(1).split("e"); return e[0].replace(".", ",") + "·10<sup>" + String(parseInt(e[1], 10)).replace("-", "−") + "</sup>"; }
  function satFrac(a) { var c = 0; for (var k = 0; k < a.length; k++) if (Math.abs(a[k]) > 0.99) c++; return c / a.length; }
  function update() {
    R = run(); vA.draw(drawA); vH.draw(drawH);
    var fac = S.sigma * Math.sqrt(N) / (S.act === "relu" ? Math.SQRT2 : 1), first = R.std[0], last = R.std[R.std.length - 1], rr = last / first, v;
    var sat = S.act === "tanh" ? satFrac(R.layers[R.layers.length - 1]) : 0;
    function c(x, k) { return x.toFixed(k).replace(".", ","); }
    var s = "Pesos de partida con σ = <b>" + c(S.sigma, 3) + "</b>. Según la cuenta, cada capa multiplica la señal por σ·√100" + (S.act === "relu" ? "/√2 (la ReLU tira la mitad)" : "") + " = <b>" + c(fac, 2) + "</b>. " +
      "La dispersión de la señal es <b>" + c(first, 2) + "</b> en la capa 1 y <b>" + (last < 0.01 || last > 1e3 ? sci(last) : c(last, 2)) + "</b> en la capa " + S.depth + ".";
    if (S.act === "tanh" && sat > 0.3) v = "<span class='bad'>⚠ La señal se <b>satura</b>: el " + Math.round(100 * sat) + " % de las neuronas de la última capa están pegadas a ±1. Ahí la tanh es plana (derivada ≈ 0) y el gradiente no pasa.</span>";
    else if (last < 1e-3 || (S.depth > 2 && rr < 0.1)) v = "<span class='bad'>⚠ La señal se <b>apaga</b>: cada capa la encoge, y las últimas casi no reciben nada de la entrada.</span>";
    else if (last > 1e3 || (S.depth > 2 && rr > 10)) v = "<span class='bad'>⚠ La señal <b>explota</b>: cada capa la agranda y los números se disparan.</span>";
    else v = "<span class='good'>✓ La señal mantiene su tamaño de capa a capa: llega viva hasta el final.</span>";
    out.set(s + "<br>" + v);
  }
  update();
});
