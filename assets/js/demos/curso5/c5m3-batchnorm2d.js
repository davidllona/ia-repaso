/* Experimento: nn.BatchNorm2d(2) con un lote de 2 imágenes de 2 canales y mapas de 3x3.
   Entrenamiento: una media y una varianza POR CANAL, calculadas sobre N·H·W = 18 valores. Evaluación: usa running_mean y running_var. */
(function () {
  var N = 2, C = 2, H = 3, W = 3, EPS = 1e-5, MOM = 0.1;

  /* data[n][c][h][w] */
  function stats(data, c) {
    var vals = [], n, h, w, s = 0, q = 0;
    for (n = 0; n < N; n++) for (h = 0; h < H; h++) for (w = 0; w < W; w++) vals.push(data[n][c][h][w]);
    vals.forEach(function (v) { s += v; });
    var mean = s / vals.length;
    vals.forEach(function (v) { q += (v - mean) * (v - mean); });
    return { mean: mean, varB: q / vals.length, varU: q / (vals.length - 1), count: vals.length };
  }
  function normalize(data, c, mean, variance, gamma, beta) {
    return data.map(function (img) {
      return img[c].map(function (row) { return row.map(function (v) { return gamma * (v - mean) / Math.sqrt(variance + EPS) + beta; }); });
    });
  }
  var core = { stats: stats, normalize: normalize, EPS: EPS, MOM: MOM };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  if (typeof Lab === "undefined") return;

  Lab.register("curso5/c5m3-batchnorm2d", function (root, api) {
    var D = api.d;
    var S = { mu1: 20, sd1: 8, gamma: 1, beta: 0, train: true, seed: 11, rm: [0, 0], rv: [1, 1], tracked: 0, data: null };
    function fmt1(x) { return (Math.round(x * 10) / 10).toFixed(1).replace("-0.0", "0.0").replace(".", ",").replace("-", "−"); }
    function fmtc(x) { return Math.abs(x) >= 10 ? String(Math.round(x)) : fmt1(x); }
    function fmt2(x) { return (Math.round(x * 100) / 100).toFixed(2).replace("-0.00", "0.00").replace(".", ",").replace("-", "−"); }

    function sample() {
      var r = api.rng(S.seed), d = [], n, c, h, w;
      for (n = 0; n < N; n++) { d.push([]); for (c = 0; c < C; c++) { d[n].push([]); for (h = 0; h < H; h++) { d[n][c].push([]); for (w = 0; w < W; w++) d[n][c][h].push(c === 0 ? r.normal(2, 1) : r.normal(S.mu1, S.sd1)); } } }
      return d;
    }
    function resample(raw) {
      S.data = sample();
      if (S.train && !raw) {
        for (var c = 0; c < C; c++) { var st = stats(S.data, c); S.rm[c] = (1 - MOM) * S.rm[c] + MOM * st.mean; S.rv[c] = (1 - MOM) * S.rv[c] + MOM * st.varU; }
        S.tracked++;
      }
    }

    var ui = api.controls(root), out = api.readout(root);
    ui.slider({ label: "Media del canal 1 (el canal 0 tiene media 2)", min: 0, max: 40, step: 1, value: S.mu1, onInput: function (v) { S.mu1 = v; S.data = sample(); update(); } });
    ui.slider({ label: "Dispersión del canal 1 (el canal 0 tiene 1)", min: 1, max: 15, step: 1, value: S.sd1, onInput: function (v) { S.sd1 = v; S.data = sample(); update(); } });
    ui.slider({ label: "γ: escala de la salida (weight)", min: 0.5, max: 3, step: 0.5, value: S.gamma, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.gamma = v; update(); } });
    ui.slider({ label: "β: centro de la salida (bias)", min: -2, max: 2, step: 0.5, value: S.beta, fmt: function (v) { return v.toFixed(1); }, onInput: function (v) { S.beta = v; update(); } });
    ui.segmented({ label: "Modo", value: "train", options: [["train", "model.train()"], ["eval", "model.eval()"]], onChange: function (v) { S.train = v === "train"; update(); } });
    ui.button("Nuevo lote ▶", function () { S.seed += 7; resample(); update(); }, "primary");
    ui.button("Reiniciar running stats", function () { S.rm = [0, 0]; S.rv = [1, 1]; S.tracked = 0; update(); });
    var narrow = !!(window.matchMedia && window.matchMedia("(max-width:520px)").matches);
    var view = api.view(root, { aspect: narrow ? 0.54 : 1.6, minH: narrow ? 520 : 230, maxH: narrow ? 620 : 300, label: "Mapas de características de dos imágenes y dos canales, antes y después de BatchNorm2d" });

    function used(c) {
      if (S.train) { var st = stats(S.data, c); return { mean: st.mean, v: st.varB }; }
      return { mean: S.rm[c], v: S.rv[c] };
    }
    function out4() { var res = []; for (var c = 0; c < C; c++) { var u = used(c); res.push(normalize(S.data, c, u.mean, u.v, S.gamma, S.beta)); } return res; }  // res[c][n][h][w]

    function draw(ctx, w, h, C0) {
      var per = w < 480 ? 2 : 4, mrows = 4 / per, n, c, i, j, outv = out4();
      var cell = Math.max(16, Math.min(per === 2 ? 34 : 30, (w - 16 - (per - 1) * 14) / (per * 3), (h - 74 - 2 * mrows * 22) / (2 * mrows * 3)));
      var mapW = cell * 3, gap = (w - per * mapW) / (per + 1), blockH = mrows * (mapW + 22);
      var tops = [30, 30 + blockH + 22];
      D.text(ctx, "ANTES (lo que llega)", 4, 12, { size: 11, weight: 700, color: C0.ink2 });
      D.text(ctx, "DESPUÉS" + (S.train ? " (con la media del lote)" : " (con la media acumulada)"), 4, tops[1] - 18, { size: 11, weight: 700, color: C0.ink2 });
      var k = 0;
      for (c = 0; c < C; c++) for (n = 0; n < N; n++) {
        var x0 = gap + (k % per) * (mapW + gap), dy = Math.floor(k / per) * (mapW + 22);
        [0, 1].forEach(function (b) {
          var y0 = tops[b] + dy;
          D.text(ctx, "canal " + c + " · img " + n, x0 + mapW / 2, y0 - 5, { size: 11, align: "center", color: c === 0 ? C0.cobaltoInk : C0.terracotaInk, weight: 600 });
          for (i = 0; i < H; i++) for (j = 0; j < W; j++) {
            var v = b ? outv[c][n][i][j] : S.data[n][c][i][j];
            D.rect(ctx, x0 + j * cell, y0 + i * cell, cell, cell, v >= 0 ? C0.cobaltoWash : C0.terracotaWash, C0.line, 1);
            D.text(ctx, fmtc(v), x0 + (j + 0.5) * cell, y0 + (i + 0.5) * cell + 4, { size: Math.max(11, Math.min(12, cell * 0.4)), align: "center", mono: true, color: C0.ink });
          }
        });
        k++;
      }
    }
    S.data = sample(); view.draw(draw);

    function update() {
      var t = "", c, o = out4();
      for (c = 0; c < C; c++) {
        var st = stats(S.data, c), vals = [];
        o[c].forEach(function (m) { m.forEach(function (r) { r.forEach(function (v) { vals.push(v); }); }); });
        t += "<b>Canal " + c + "</b>: llega con media <b>" + fmt2(st.mean) + "</b> y desviación <b>" + fmt2(Math.sqrt(st.varB)) + "</b> → sale con media <b>" + fmt2(api.math.mean(vals)) + "</b> y desviación <b>" + fmt2(api.math.std(vals)) + "</b>.<br>";
      }
      if (S.train) t += "Cada canal se normaliza con <b>sus propios números</b>: los " + stats(S.data, 0).count + " valores de ese canal en las 2 imágenes. Luego se escala por γ = " + fmt1(S.gamma) + " y se desplaza β = " + fmt1(S.beta) + ".";
      else t += "En <b>eval</b> no usa el lote: usa las medias acumuladas, running_mean = [" + fmt2(S.rm[0]) + "; " + fmt2(S.rm[1]) + "], tras <b>" + S.tracked + "</b> lote" + (S.tracked === 1 ? "" : "s") + ".";
      if (!S.train && S.tracked < 20) t += "<br><span class='bad'>⚠ Con tan pocos lotes, esas medias aún están lejos de las reales y la salida no queda centrada. Vuelve a model.train() y pulsa «Nuevo lote ▶» unas 30 veces.</span>";
      else if (!S.train) t += "<br><span class='good'>✓ Tras " + S.tracked + " lotes las medias acumuladas ya se parecen a las reales: la salida queda casi centrada.</span>";
      out.set(t); view.redraw();
    }
    resample(); update();
  });
})();
