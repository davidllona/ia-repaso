/* Experimento: cada neurona oculta es un corte recto en el mapa de gustos (acción, comedia).
   Con H rectas sin paralelas, el plano queda en 1 + H + H(H−1)/2 trozos como máximo:
   el 1 de partida, uno más por recta y uno más por cada cruce. Los trozos se pintan
   alternando dos colores (los vecinos siempre son de color distinto). */
Lab.register("curso5/c5m1-regiones", function (root, api) {
  var D = api.d;
  var S = { H: 3, lineas: [], cruces: [], semilla: 1 };
  var ui = api.controls(root);
  ui.slider({ label: "Neuronas ocultas (H) = rectas", min: 1, max: 6, step: 1, value: S.H, fmt: function (v) { return v; }, onInput: function (v) { S.H = v; nuevas(); } });
  ui.button("Otras rectas", function () { S.semilla++; nuevas(); }, "primary");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.25, minH: 260, maxH: 430, drag: false, label: "Mapa de gustos cortado por H rectas, con los trozos coloreados" });

  // Una recta: a·x + b·y + c = 0 (normal unitaria). Dominio visible: [-1, 1] × [-1, 1].
  function cruce(l1, l2) {
    var det = l1.a * l2.b - l2.a * l1.b;
    if (Math.abs(det) < 1e-9) return null;
    return [(l1.b * l2.c - l2.b * l1.c) / det, (l2.a * l1.c - l1.a * l2.c) / det];
  }
  function todosCruces(ls) {
    var pts = [], i, j;
    for (i = 0; i < ls.length; i++) for (j = i + 1; j < ls.length; j++) {
      var p = cruce(ls[i], ls[j]);
      if (p && Math.abs(p[0]) < 0.98 && Math.abs(p[1]) < 0.98) pts.push(p);
    }
    return pts;
  }
  function nuevas() {
    // Busca H rectas cuyos cruces caigan todos dentro del mapa y separados entre sí (para que se vean).
    // Si no lo consigue, se queda con el intento con más cruces visibles. Los cruces se cuentan siempre de verdad.
    var r = api.rng(S.semilla * 101 + S.H * 7), mejor = null, k, maxi = S.H * (S.H - 1) / 2;
    var minAng = S.H >= 5 ? 0.15 : 0.25, minDist = S.H >= 5 ? 0.1 : 0.22, lim = S.H >= 5 ? 0.92 : 0.85;
    for (k = 0; k < 3000; k++) {
      var ls = [], i, j, ok = true;
      for (i = 0; i < S.H; i++) {
        var th = r.range(0, Math.PI), px = r.range(-0.45, 0.45), py = r.range(-0.45, 0.45);
        var a = Math.cos(th), b = Math.sin(th);
        ls.push({ a: a, b: b, c: -(a * px + b * py), th: th });
      }
      for (i = 0; i < S.H && ok; i++) for (j = i + 1; j < S.H && ok; j++) if (Math.abs(Math.sin(ls[i].th - ls[j].th)) < minAng) ok = false;
      var pts = todosCruces(ls), dentro = pts.filter(function (p) { return Math.abs(p[0]) <= lim && Math.abs(p[1]) <= lim; });
      if (ok && dentro.length === maxi) {
        for (i = 0; i < pts.length && ok; i++) for (j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < minDist) { ok = false; break; }
        if (ok) { mejor = ls; break; }
      }
      if (!mejor || pts.length > todosCruces(mejor).length) mejor = ls;
    }
    S.lineas = mejor; S.cruces = todosCruces(mejor);
    update();
  }

  view.draw(function (ctx, w, h, C) {
    var pad = 8, side = Math.min(w, h) - 2 * pad, ox = (w - side) / 2, oy = (h - side) / 2;
    function X(x) { return ox + (x + 1) / 2 * side; }
    function Y(y) { return oy + (1 - (y + 1) / 2) * side; }
    var cel = Math.max(3, Math.round(side / 110)), i, j;
    for (i = 0; i < side; i += cel) for (j = 0; j < side; j += cel) {
      var x = -1 + 2 * (i + cel / 2) / side, y = 1 - 2 * (j + cel / 2) / side, par = 0;
      S.lineas.forEach(function (l) { if (l.a * x + l.b * y + l.c > 0) par ^= 1; });
      D.rect(ctx, ox + i, oy + j, cel + 0.5, cel + 0.5, par ? C.cobaltoWash : C.terracotaWash);
    }
    D.rect(ctx, ox, oy, side, side, null, C.line, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, side, side); ctx.clip();
    S.lineas.forEach(function (l) {
      // dos puntos lejanos de la recta
      var px = -l.a * l.c, py = -l.b * l.c, dx = -l.b * 3, dy = l.a * 3;
      D.line(ctx, X(px - dx), Y(py - dy), X(px + dx), Y(py + dy), C.ink, 2.2);
    });
    S.cruces.forEach(function (p) { D.circle(ctx, X(p[0]), Y(p[1]), 5, "#E5484D", C.paper, 1.4); });
    ctx.restore();
    D.text(ctx, "acción →", ox + side - 6, oy + side - 8, { size: 12, align: "right", color: C.ink2 });
    D.text(ctx, "comedia ↑", ox + 6, oy + 16, { size: 12, color: C.ink2 });
  });

  function update() {
    var H = S.H, maxi = 1 + H + H * (H - 1) / 2, nc = S.cruces.length, n = 1 + H + nc;
    var txt = "Con <b>" + H + "</b> recta" + (H > 1 ? "s" : "") + " y <b>" + nc + "</b> cruce" + (nc === 1 ? "" : "s") + ", el mapa queda en 1 + " + H + " + " + nc + " = <b>" + n + "</b> trozos (el máximo con " + H + " recta" + (H > 1 ? "s" : "") + " es " + maxi + "). Cada trozo es una zona donde la red puede responder distinto.";
    txt += H <= 2 ? "<br><span class='bad'>⚠ Todos los trozos llegan al borde: ninguno queda encerrado, así que la red no puede rodear una zona.</span>"
                  : "<br><span class='good'>✓ Ya hay trozos cerrados en el centro: la red puede rodear una zona.</span>";
    txt += "<br>Una red 2-" + H + "-1 tiene 4·" + H + " + 1 = <b>" + (4 * H + 1) + "</b> números que aprender.";
    out.set(txt);
    view.redraw();
  }
  nuevas();
});
