/* Experimento: qué hace el DataLoader con N muestras numeradas. Tres épocas seguidas: con shuffle=True el orden cambia en cada una;
   con drop_last=True el último lote incompleto se descarta. Cada casilla es la ficha de una película con su índice. */
Lab.register("curso4/c4m2-reparto-lotes", function (root, api) {
  var D = api.d, EP = 3;
  var S = { N: 10, B: 4, shuffle: true, drop: false, seed: 0 };
  var ui = api.controls(root);
  var sN = ui.slider({ label: "1 · Películas del catálogo (N)", min: 3, max: 24, step: 1, value: S.N, onInput: function (v) { S.N = v; if (S.B > v) { S.B = v; sB.set(v, true); } update(); } });
  var sB = ui.slider({ label: "2 · Películas por lote (batch_size)", min: 1, max: 24, step: 1, value: S.B, onInput: function (v) { S.B = Math.min(v, S.N); update(); } });
  ui.toggle({ label: "3 · Barajar cada época (shuffle=True)", value: true, onChange: function (v) { S.shuffle = v; update(); } });
  ui.toggle({ label: "4 · Tirar el último lote si está incompleto (drop_last=True)", value: false, onChange: function (v) { S.drop = v; update(); } });
  ui.button("Barajar con otra semilla", function () { S.seed++; update(); }, "primary");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 3.0, minH: 170, maxH: 230, label: "Las películas del catálogo repartidas en lotes durante tres épocas" });

  function epochs() {
    var res = [], e, k;
    for (e = 0; e < EP; e++) {
      var idx = []; for (k = 0; k < S.N; k++) idx.push(k);
      if (S.shuffle) api.rng(S.seed * 31 + e * 7 + 1).shuffle(idx);
      var batches = [];
      for (k = 0; k < S.N; k += S.B) batches.push(idx.slice(k, k + S.B));
      if (S.drop && batches.length && batches[batches.length - 1].length < S.B) batches.pop();
      res.push(batches);
    }
    return res;
  }
  function draw(ctx, w, h, C) {
    var E = epochs(), pad = 8, lab = 56, bgap = 7;
    var totalW = w - pad * 2 - lab, ncells = S.N, nbMax = Math.ceil(S.N / S.B);
    var cs = Math.max(8, Math.min(40, (totalW - bgap * (nbMax - 1)) / ncells)), rowH = Math.min(cs + 18, (h - 12) / EP);
    var pal = [[C.cobaltoWash, C.cobalto], [C.terracotaWash, C.terracota], [C.olivaWash, C.oliva]];
    E.forEach(function (batches, e) {
      var y = 10 + e * rowH, x = pad + lab, kept = 0;
      D.text(ctx, "época " + (e + 1), pad, y + cs / 2 + 4, { size: 11, color: C.ink2, weight: 600 });
      batches.forEach(function (b, bi) {
        var col = pal[bi % 3], partial = b.length < S.B;
        b.forEach(function (idx, k) {
          var xx = x + k * cs;
          D.rect(ctx, xx, y, cs - 1.5, cs - 1.5, col[0], partial ? C.ink : col[1], partial ? 2.2 : 1);
          if (cs >= 15) D.text(ctx, String(idx), xx + (cs - 1.5) / 2, y + cs / 2 + 4, { size: cs >= 20 ? 12 : 11, color: C.ink, align: "center", mono: true });
        });
        x += b.length * cs + bgap; kept += b.length;
      });
      if (S.drop && kept < S.N) {
        var dropped = S.N - kept;
        for (var q = 0; q < dropped; q++) { var xx2 = x + q * cs; D.rect(ctx, xx2, y, cs - 1.5, cs - 1.5, C.paper, C.muted, 1); D.line(ctx, xx2, y, xx2 + cs - 1.5, y + cs - 1.5, C.muted, 1.5); D.line(ctx, xx2 + cs - 1.5, y, xx2, y + cs - 1.5, C.muted, 1.5); }
      }
    });
  }
  view.draw(draw);

  function update() {
    var E = epochs(), nb = E[0].length, full = Math.floor(S.N / S.B), rest = S.N % S.B;
    var first = E[0][0] ? E[0][0] : [];
    var t = "Con <b>" + S.N + "</b> películas y lotes de <b>" + S.B + "</b> salen <b>" + nb + "</b> lote" + (nb > 1 ? "s" : "") + " por época: " + full + " completo" + (full !== 1 ? "s" : "") +
      (rest ? (S.drop ? " (las <b>" + rest + "</b> que sobran se tiran)" : " y 1 de solo <b>" + rest + "</b> película" + (rest > 1 ? "s" : "")) : "") + ". " +
      "En 3 épocas el modelo dará <b>" + nb * EP + "</b> pasos de entrenamiento. El primer lote de la época 1 lleva las películas " + first.join(", ") + ".";
    t += "<br>" + (!S.shuffle ? "<span class='bad'>⚠ Sin barajar, las tres épocas son idénticas: si el catálogo está ordenado por género, el modelo ve siempre primero todas las comedias y luego todo el terror.</span>"
                             : "<span class='good'>✓ Barajando, cada época reparte las películas en lotes distintos, y cada una aparece una sola vez por época.</span>");
    if (!S.drop && rest === 1) t += "<br><span class='bad'>⚠ El último lote tiene <b>1 sola película</b>: su gradiente es muy ruidoso (y algunas capas, como BatchNorm, fallan). Aquí conviene drop_last=True.</span>";
    out.set(t);
    view.redraw();
  }
  update();
});
