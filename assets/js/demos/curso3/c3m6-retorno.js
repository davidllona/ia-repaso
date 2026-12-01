/* Experimento: retorno descontado G = Σ γ^t · r_t. Dos recomendaciones (A y B) con recompensas editables (arrastra las barras);
   el slider de γ pondera el futuro y puede cambiar cuál de los dos caminos es mejor. */
Lab.register("curso3/c3m6-retorno", function (root, api) {
  var D = api.d, M = api.math;
  var N = 8;
  var PRESETS = {
    moneda: { n: "Éxito ya (+10) o serie larga (+30)", A: [10, 0, 0, 0, 0, 0, 0, 0], B: [0, 0, 0, 0, 0, 0, 0, 30] },
    camino: { n: "Anuncios (−1) y premio final", A: [-1, -1, -1, 12, 0, 0, 0, 0], B: [-1, -1, -1, -1, -1, -1, -1, 20] },
    riesgo: { n: "Estreno polémico o clásico seguro", A: [1, 1, 1, 8, -15, 0, 0, 0], B: [1, 1, 1, 1, 1, 1, 1, 4] }
  };
  var S = { gamma: 0.9, A: PRESETS.moneda.A.slice(), B: PRESETS.moneda.B.slice() };
  var ui = api.controls(root);
  var sel = ui.select({ label: "1 · Ejemplo", options: Object.keys(PRESETS).map(function (k) { return [k, PRESETS[k].n]; }), value: "moneda", onChange: function (k) { S.A = PRESETS[k].A.slice(); S.B = PRESETS[k].B.slice(); slB.set(S.B[N - 1], true); update(); } });
  var sl = ui.slider({ label: "2 · Descuento γ (cuánto vale el futuro)", min: 0.3, max: 1, step: 0.01, value: S.gamma, fmt: function (v) { return v.toFixed(2).replace(".", ","); }, onInput: function (v) { S.gamma = v; update(); } });
  /* alternativa al arrastre (en pantallas táctiles el lienzo no se arrastra, para no bloquear el scroll) */
  var slB = ui.slider({ label: "Premio de B en el último paso (t = 7)", min: -20, max: 40, step: 1, value: S.B[N - 1], fmt: function (v) { return String(v).replace("-", "−"); }, onInput: function (v) { S.B[N - 1] = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.55, minH: 250, maxH: 380, drag: !matchMedia("(pointer:coarse)").matches, label: "Barras de recompensa de dos recomendaciones A y B, y su contribución tras descontar con γ" });
  var p = api.plot(view, { xr: [0, N], yr: [-20, 40], xticks: N, yticks: 6, ylabel: "recompensa", pad: { l: 44, r: 10, t: 12, b: 46 }, xfmt: function () { return ""; }, yfmt: function (v) { return Math.round(v); } });

  function G(seq, g) { var s = 0; for (var t = 0; t < seq.length; t++) s += Math.pow(g, t) * seq[t]; return s; }
  function draw(ctx, w, h, C) {
    p.axes(ctx);
    var b = p.box, y0 = p.y(0);
    D.line(ctx, b.x, y0, b.x + b.w, y0, C.ink, 1.5);
    ctx.save(); p.clip(ctx);
    for (var t = 0; t < N; t++) {
      var x0 = p.x(t), cw = p.x(1) - p.x(0), bw = cw * 0.38;
      [[S.A, C.cobalto, x0 + cw * 0.08], [S.B, C.terracota, x0 + cw * 0.54]].forEach(function (q) {
        var v = q[0][t], d = Math.pow(S.gamma, t) * v, top = p.y(v), topd = p.y(d);
        ctx.strokeStyle = q[1]; ctx.lineWidth = 1.6; ctx.strokeRect(q[2], Math.min(y0, top), bw, Math.abs(top - y0));
        ctx.globalAlpha = 0.85; ctx.fillStyle = q[1]; ctx.fillRect(q[2], Math.min(y0, topd), bw, Math.abs(topd - y0)); ctx.globalAlpha = 1;
      });
    }
    ctx.restore();
    var small = b.w / N < 42;
    for (t = 0; t < N; t++) {
      var cx = p.x(t + 0.5);
      D.text(ctx, "t=" + t, cx, b.y + b.h + 14, { align: "center", size: 11, color: C.muted, mono: true });
      D.text(ctx, (small ? "" : "×") + Math.pow(S.gamma, t).toFixed(2).replace(".", ","), cx, b.y + b.h + 28, { align: "center", size: 11, color: C.ink2, mono: true, weight: 600 });
    }
    D.text(ctx, "peso γᵗ", b.x - 4, b.y + b.h + 28, { align: "right", size: 11, color: C.ink2 });
  }
  var drag = null;
  function hit(px, py) {
    var b = p.box; if (px < b.x || px > b.x + b.w || py < b.y - 6 || py > b.y + b.h + 6) return null;
    var f = (px - b.x) / b.w * N, t = Math.min(N - 1, Math.floor(f)), frac = f - t;
    return { seq: frac < 0.5 ? S.A : S.B, t: t };
  }
  function setv(y) { drag.seq[drag.t] = M.clamp(Math.round(p.iy(y)), -20, 40); slB.set(S.B[N - 1], true); update(); }
  view.pointer({ down: function (x, y) { drag = hit(x, y); if (drag) setv(y); }, drag: function (x, y) { if (drag) setv(y); }, up: function () { drag = null; } });

  function terms(seq, g) {
    var parts = [];
    for (var t = 0; t < N; t++) if (seq[t] !== 0) parts.push((t === 0 ? "" : g.toFixed(2).replace(".", ",") + "<sup>" + t + "</sup>·") + "(" + seq[t] + ")");
    return parts.join(" + ") || "0";
  }
  function fc(v) { return v.toFixed(2).replace(".", ",").replace("-", "−"); }
  function update() {
    var gA = G(S.A, S.gamma), gB = G(S.B, S.gamma), g1A = G(S.A, 1), g1B = G(S.B, 1);
    var gm = fc(S.gamma);
    var hor = S.gamma >= 0.995 ? "todo el futuro cuenta igual" : "en la práctica mira unos <b>" + (1 / (1 - S.gamma)).toFixed(0) + " pasos</b> hacia delante (1/(1−γ))";
    var veredicto = Math.abs(gA - gB) < 0.005 ? "<b>empatan</b>."
      : (gA > gB ? "<span class='good'>✓ <b>gana A</b></span>" : "<span class='good'>✓ <b>gana B</b></span>") +
        ((gA > gB) === (g1A > g1B) ? "." : ", aunque sin descontar ganaría " + (g1A > g1B ? "A" : "B") + ": el descuento ha cambiado la decisión.");
    out.set("Cada premio se multiplica por γ<sup>t</sup> (la fila «peso γᵗ» bajo las barras): cuanto más tarde llega, menos cuenta. Con γ = " + gm + ", " + hor + "." +
      "<br><b>A</b> suma " + g1A + " sin descontar y vale <b>" + fc(gA) + "</b>: " + terms(S.A, S.gamma) + "." +
      "<br><b>B</b> suma " + g1B + " sin descontar y vale <b>" + fc(gB) + "</b>: " + terms(S.B, S.gamma) + "." +
      "<br>Resultado: " + veredicto);
    view.redraw();
  }
  view.draw(draw); update();
});
