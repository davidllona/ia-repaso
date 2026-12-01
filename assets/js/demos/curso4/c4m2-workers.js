/* Experimento: num_workers. Simulación de tiempos (ficticios, en ms) de un cargador que prepara 8 lotes y de un modelo que los consume.
   Con 0 trabajadores todo ocurre en serie; con W trabajadores el reparto es por turnos (lote k → trabajador k mod W) y cada uno puede ir un máximo de 2 lotes por delante. */
Lab.register("curso4/c4m2-workers", function (root, api) {
  var D = api.d, NB = 8, PREF = 2;
  var S = { W: 0, load: 60, step: 30 };
  var ui = api.controls(root);
  ui.slider({ label: "1 · Ayudantes que preparan lotes (num_workers)", min: 0, max: 4, step: 1, value: S.W, onInput: function (v) { S.W = v; update(); } });
  ui.slider({ label: "2 · Tiempo en preparar un lote (ms)", min: 5, max: 120, step: 5, value: S.load, onInput: function (v) { S.load = v; update(); } });
  ui.slider({ label: "3 · Tiempo del modelo con un lote (ms)", min: 5, max: 120, step: 5, value: S.step, onInput: function (v) { S.step = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.6, minH: 190, maxH: 240, label: "Diagrama de tiempos: el modelo y los ayudantes, lote a lote" });

  function simulate() {
    var W = S.W, L = S.load, T = S.step, k, loads = [], steps = [], t = 0;
    if (W === 0) {
      for (k = 0; k < NB; k++) { loads.push({ lane: 0, s: t, e: t + L, k: k }); t += L; steps.push({ s: t, e: t + T, k: k }); t += T; }
      return { loads: loads, steps: steps, total: t, W: 0 };
    }
    var fin = [], consStart = [], prevEnd = 0;
    for (k = 0; k < NB; k++) {
      var s = 0;
      if (k - W >= 0) s = Math.max(s, fin[k - W]);
      if (k - PREF * W >= 0) s = Math.max(s, consStart[k - PREF * W]);
      fin[k] = s + L; loads.push({ lane: (k % W) + 1, s: s, e: s + L, k: k });
      consStart[k] = Math.max(prevEnd, fin[k]);
      steps.push({ s: consStart[k], e: consStart[k] + T, k: k }); prevEnd = consStart[k] + T;
    }
    return { loads: loads, steps: steps, total: prevEnd, W: W };
  }
  function draw(ctx, w, h, C) {
    var sim = simulate(), lanes = sim.W === 0 ? 1 : sim.W + 1, pad = { l: 84, r: 26, t: 12, b: 26 };
    var lw = w - pad.l - pad.r, laneH = Math.min(34, (h - pad.t - pad.b) / lanes), maxT = Math.max(sim.total, 100), sx = lw / maxT;
    var names = ["modelo"]; for (var q = 1; q <= sim.W; q++) names.push("ayudante " + (q - 1));
    if (sim.W === 0) names = ["todo en uno"];
    names.forEach(function (nm, i) { D.text(ctx, nm, pad.l - 6, pad.t + i * laneH + laneH / 2 + 4, { size: 11, color: C.ink2, align: "right" }); D.line(ctx, pad.l, pad.t + (i + 1) * laneH, w - pad.r, pad.t + (i + 1) * laneH, C.line, 1); });
    sim.loads.forEach(function (b) {
      var y = pad.t + (sim.W === 0 ? 0 : b.lane) * laneH + 3, x = pad.l + b.s * sx, bw = (b.e - b.s) * sx;
      D.rect(ctx, x, y, Math.max(1, bw - 1), laneH - 6, C.cobaltoWash, C.cobalto, 1);
      if (bw > 14) D.text(ctx, String(b.k), x + bw / 2, y + (laneH - 6) / 2 + 4, { size: 11, color: C.cobaltoInk, align: "center", mono: true });
    });
    sim.steps.forEach(function (b) {
      var y = pad.t + 3, x = pad.l + b.s * sx, bw = (b.e - b.s) * sx;
      D.rect(ctx, x, y, Math.max(1, bw - 1), laneH - 6, C.terracotaWash, C.terracota, 1);
      if (bw > 14) D.text(ctx, String(b.k), x + bw / 2, y + (laneH - 6) / 2 + 4, { size: 11, color: C.terracotaInk, align: "center", mono: true });
    });
    var yb = pad.t + lanes * laneH;
    D.line(ctx, pad.l, yb + 2, w - pad.r, yb + 2, C.ink, 1);
    var ticks = w < 520 ? 3 : 4, i;
    for (i = 0; i <= ticks; i++) { var tv = maxT * i / ticks; D.text(ctx, Math.round(tv) + " ms", Math.min(pad.l + tv * sx, w - 24), yb + 15, { size: 11, color: C.muted, align: "center", mono: true }); }
  }
  view.draw(draw);

  function update() {
    var sim = simulate(), base = NB * (S.load + S.step), busy = NB * S.step, util = busy / sim.total;
    var t = "8 lotes. Preparar cada uno cuesta <b>" + S.load + " ms</b> y el modelo tarda <b>" + S.step + " ms</b> en entrenar con él. " +
      (S.W === 0 ? "Sin ayudantes, el mismo proceso prepara y entrena por turnos: <b>" + Math.round(sim.total) + " ms</b> en total."
                 : "Con <b>" + S.W + "</b> ayudante" + (S.W > 1 ? "s" : "") + " preparando en paralelo, todo acaba en <b>" + Math.round(sim.total) + " ms</b> (sin ayudantes, " + base + " ms: " + (base / sim.total).toFixed(1).replace(".", ",") + " veces más rápido).");
    var espera = Math.max(0, sim.total - S.load - busy);
    t += "<br>El modelo trabaja el <b>" + Math.round(util * 100) + " %</b> del tiempo. Aparte de esperar al primer lote (" + S.load + " ms), se queda parado <b>" + Math.round(espera) + " ms</b>.";
    t += " " + (espera / sim.total < 0.15 ? "<span class='good'>✓ Casi nunca espera: cuando acaba un lote, el siguiente ya está listo.</span>" : "<span class='bad'>⚠ Pasa mucho tiempo parado, esperando a que le preparen el siguiente lote.</span>");
    t += "<br><span style='color:var(--muted)'>Tiempos inventados para ver el reparto, no medidos en tu ordenador.</span>";
    out.set(t);
    view.redraw();
  }
  update();
});
