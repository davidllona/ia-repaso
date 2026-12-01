/* Experimento: máscara causal. 6 tokens con puntuaciones fijas; con la máscara cada fila solo reparte peso entre el token y los anteriores.
   Haz clic en un token y 'toca' su valor: se ve qué salidas cambian (sin máscara cambian todas; con máscara solo las de ese token y los siguientes). */
Lab.register("curso3/c3m3-mascara-causal", function (root, api) {
  var D = api.d, N = 6, TOK = ["el", "niño", "ve", "Titanic", "hoy", "."]   // subtítulo de una escena;
  var S = { mask: true, t: 3, bump: 0 };
  var r = api.rng(21), SC = [], V = [], i, j;
  for (i = 0; i < N; i++) { SC.push([]); for (j = 0; j < N; j++) SC[i].push(Math.round(r.normal(0, 1.2) * 10) / 10); V.push(Math.round(r.normal(0, 1) * 10) / 10); }
  function n(v, k) { return v.toFixed(k === undefined ? 2 : k).replace(".", ",").replace("-", "−"); }
  function att(Vv) {
    var A = [], O = [];
    for (var a = 0; a < N; a++) {
      var row = SC[a].map(function (v, b) { return (S.mask && b > a) ? -Infinity : v; }), m = Math.max.apply(null, row), e = row.map(function (v) { return Math.exp(v - m); }), s = e.reduce(function (x, y) { return x + y; }, 0);
      A.push(e.map(function (v) { return v / s; })); O.push(A[a].reduce(function (acc, w, b) { return acc + w * Vv[b]; }, 0));
    }
    return { A: A, O: O };
  }
  var ui = api.controls(root);
  var selT = ui.select({ label: "1 · Palabra que tocas", value: S.t, options: TOK.map(function (t, k) { return [k, (k + 1) + " · «" + t + "»"]; }), onChange: function (v) { S.t = parseInt(v, 10); update(); } });
  ui.slider({ label: "2 · Cuánto le sumas a su valor (V)", min: 0, max: 5, step: 0.5, value: 0, fmt: function (v) { return "+" + n(v, 1); }, onInput: function (v) { S.bump = v; update(); } });
  ui.toggle({ label: "Máscara causal: tapar las palabras futuras", value: true, onChange: function (v) { S.mask = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.55, minH: 270, maxH: 380, drag: false, label: "Mapa de atención de las 6 palabras de un subtítulo y cambio de cada salida al modificar el valor de la palabra elegida" });
  function geom(w, h) { var L = 52, T = 38, side = Math.min((w * (w < 500 ? 0.72 : 0.58) - L) / N, (h - T - 10) / N, 52); return { L: L, T: T, c: side }; }
  var R0 = att(V), R1 = R0;
  view.draw(function (ctx, w, h, C) {
    var g = geom(w, h), a, b, bx = g.L + g.c * N + 18, bw = Math.max(40, w - bx - 10), mx = 0.0001;
    for (a = 0; a < N; a++) mx = Math.max(mx, Math.abs(R1.O[a] - R0.O[a]));
    D.text(ctx, "mira a →", 4, 11, { size: 11, color: C.muted });
    for (b = 0; b < N; b++) {
      if (g.c >= 44) D.text(ctx, TOK[b], g.L + g.c * (b + 0.5), g.T - 8, { size: 11, align: "center", weight: b === S.t ? 700 : 500, color: b === S.t ? C.terracotaInk : C.ink });
      else { ctx.save(); ctx.translate(g.L + g.c * (b + 0.5), g.T - 5); ctx.rotate(-Math.PI / 4); D.text(ctx, TOK[b], 0, 0, { size: 11, align: "left", weight: b === S.t ? 700 : 500, color: b === S.t ? C.terracotaInk : C.ink }); ctx.restore(); }
    }
    D.text(ctx, w < 500 ? "cambio" : "cuánto cambia su salida", bx, 11, { size: 11, color: C.muted });
    for (a = 0; a < N; a++) {
      D.text(ctx, TOK[a], g.L - 6, g.T + g.c * (a + 0.5) + 4, { size: 11, align: "right", weight: a === S.t ? 700 : 500, color: a === S.t ? C.terracotaInk : C.ink });
      for (b = 0; b < N; b++) {
        var x = g.L + g.c * b, y = g.T + g.c * a, v = R0.A[a][b];
        D.rect(ctx, x, y, g.c, g.c, C.surface, C.line, 1);
        if (S.mask && b > a) { D.line(ctx, x + 5, y + g.c - 5, x + g.c - 5, y + 5, C.line, 1); continue; }
        ctx.save(); ctx.globalAlpha = Math.min(1, 0.06 + v * 0.94); ctx.fillStyle = C.cobalto; ctx.fillRect(x + 1, y + 1, g.c - 2, g.c - 2); ctx.restore();
        if (g.c >= 30) D.text(ctx, n(v, 2), x + g.c / 2, y + g.c / 2 + 4, { size: 11, mono: true, align: "center", color: v > 0.5 ? C.paper : C.ink });
      }
      var dv = Math.abs(R1.O[a] - R0.O[a]), len = dv / mx * (bw - 34);
      D.rect(ctx, bx, g.T + g.c * a + g.c * 0.25, Math.max(dv > 1e-9 ? 2 : 0, len), g.c * 0.5, dv > 1e-9 ? C.terracota : C.line);
      D.text(ctx, dv > 1e-9 ? n(dv, 2) : "0", bx + Math.max(4, len) + 4, g.T + g.c * (a + 0.5) + 4, { size: 11, mono: true, color: C.ink2 });
    }
    D.rect(ctx, g.L, g.T, g.c * N, g.c * N, null, C.ink, 1.5);
  });
  view.pointer({ down: function (px, py) {
    var g = geom(view.w, view.h), a = Math.floor((py - g.T) / g.c);
    if (a >= 0 && a < N && px < g.L + g.c * N + 10) { S.t = a; selT.set(a); update(); }
  } });
  function update() {
    var V2 = V.slice(); V2[S.t] += S.bump; R0 = att(V); R1 = att(V2);
    view.redraw();
    var ch = [], a; for (a = 0; a < N; a++) if (Math.abs(R1.O[a] - R0.O[a]) > 1e-9) ch.push(TOK[a]);
    var fila = R0.A[S.t].map(function (v) { return n(v, 2); }).join(" · ");
    out.set((S.bump > 0 ? "Sumas <b>+" + n(S.bump, 1) + "</b> al valor de <b>«" + TOK[S.t] + "»</b>. Cambia la salida de: <b>" + ch.map(function (t) { return "«" + t + "»"; }).join(", ") + "</b> (" + ch.length + " de " + N + ").<br>"
                       : "Has elegido <b>«" + TOK[S.t] + "»</b>, pero aún no le sumas nada: ninguna salida cambia. Mueve el control 2.<br>") +
      (S.mask ? (S.bump > 0 ? "<span class='good'>✓ Con máscara solo cambian la palabra tocada y las que van <b>después</b>: el pasado no se entera del futuro.</span>" : "Con máscara, las casillas de arriba a la derecha (el futuro) están tachadas: valen 0.")
             : (S.bump > 0 ? "<span class='bad'>⚠ Sin máscara cambian también las palabras de <b>antes</b>: el modelo podría «leer» la palabra que tiene que adivinar.</span>" : "Sin máscara, cada fila reparte su atención entre todas las palabras, también las de después."))
      + "<br>Atención de «" + TOK[S.t] + "» (su fila): " + fila + ". Suma 1.");
  }
  update();
});
