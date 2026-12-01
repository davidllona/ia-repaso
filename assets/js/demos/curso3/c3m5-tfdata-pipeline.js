/* Experimento: cuello de botella en un pipeline tf.data. Dos «carriles»: el que prepara los lotes (leer + map) y el que entrena.
   Simulación de productor–consumidor (los tiempos son los que pones tú; las reglas son las de tf.data):
   · sin prefetch: se prepara un lote, se entrena con él y solo entonces se prepara el siguiente;
   · prefetch(k): el productor puede ir k lotes por delante mientras se entrena;
   · map(num_parallel_calls=n): el map de un lote usa n núcleos (su tiempo se divide entre n);
   · cache(): desde la 2.ª época leer y mapear cuesta ~1 ms (el resultado ya está en memoria). */
Lab.register("curso3/c3m5-tfdata-pipeline", function (root, api) {
  var D = api.d, N = 100, NSHOW = 6;
  var S = { R: 20, Mm: 40, T: 50, par: false, cores: 4, pre: false, cache: false };

  function times(epoch) {
    var cached = S.cache && epoch === 2, R = cached ? 0.5 : S.R, M = cached ? 0.5 : S.Mm / (S.par ? S.cores : 1);
    return { R: R, M: M, P: R + M };
  }
  function sim(n, tm) {
    var k = S.pre ? 2 : 0, ps = [], pe = [], cs = [], ce = [], i;
    for (i = 0; i < n; i++) {
      if (k === 0) ps[i] = i === 0 ? 0 : ce[i - 1];
      else ps[i] = Math.max(i === 0 ? 0 : pe[i - 1], i - k - 1 >= 0 ? cs[i - k - 1] : 0);
      pe[i] = ps[i] + tm.P;
      cs[i] = Math.max(pe[i], i === 0 ? 0 : ce[i - 1]);
      ce[i] = cs[i] + S.T;
    }
    return { ps: ps, pe: pe, cs: cs, ce: ce, total: ce[n - 1], util: n * S.T / ce[n - 1] };
  }
  var ui = api.controls(root);
  ui.toggle({ label: ".prefetch(AUTOTUNE)", value: false, onChange: function (v) { S.pre = v; update(); } });
  ui.toggle({ label: ".cache()", value: false, onChange: function (v) { S.cache = v; update(); } });
  ui.toggle({ label: "map en paralelo (num_parallel_calls)", value: false, onChange: function (v) { S.par = v; update(); } });
  ui.slider({ label: "Paso de entrenamiento del modelo (ms)", min: 10, max: 120, step: 5, value: S.T, onInput: function (v) { S.T = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.9, minH: 260, maxH: 340, label: "Diagrama de tiempos del pipeline: carril de datos y carril del modelo en las dos primeras épocas" });
  var ui2 = api.controls(root);
  ui2.slider({ label: "Leer un lote del disco (ms)", min: 5, max: 60, step: 5, value: S.R, onInput: function (v) { S.R = v; update(); } });
  ui2.slider({ label: "Preprocesar un lote, el map (ms)", min: 5, max: 100, step: 5, value: S.Mm, onInput: function (v) { S.Mm = v; update(); } });
  ui2.slider({ label: "Núcleos de CPU para el map en paralelo", min: 2, max: 8, step: 1, value: S.cores, onInput: function (v) { S.cores = v; update(); } });
  function fc(v, k) { return v.toFixed(k).replace(".", ","); }

  function draw(ctx, w, h, C) {
    var narrow = w < 480, padL = narrow ? 8 : 12, padR = 10, panelH = (h - 10) / 2, ep, tmax = 0, res = [], k, i;
    for (ep = 1; ep <= 2; ep++) { var tm = times(ep), r = sim(NSHOW, tm); res.push({ tm: tm, r: r }); tmax = Math.max(tmax, r.total); }
    var x0 = padL + 46, W = w - x0 - padR;
    function X(t) { return x0 + t / tmax * W; }
    for (ep = 0; ep < 2; ep++) {
      var oy = 4 + ep * (panelH + 2), laneH = Math.min(30, (panelH - 36) / 2), y1 = oy + 20, y2 = y1 + laneH + 10, rr = res[ep];
      D.text(ctx, "ÉPOCA " + (ep + 1) + (ep === 1 ? (S.cache ? " · con cache: datos ya en memoria" : " · sin cache: igual que la 1.ª") : " · primeros " + NSHOW + " lotes"), padL, oy + 12, { size: 11, weight: 700, color: C.ink2 });
      D.rect(ctx, x0, y1, W, laneH, C.surface, C.line, 1); D.rect(ctx, x0, y2, W, laneH, C.surface, C.line, 1);
      D.text(ctx, "datos", padL, y1 + laneH / 2 + 4, { size: 11, color: C.muted }); D.text(ctx, "modelo", padL, y2 + laneH / 2 + 4, { size: 11, color: C.muted });
      for (i = 0; i < NSHOW; i++) {
        var ps = rr.r.ps[i], rt = rr.tm.R, mt = rr.tm.M;
        D.rect(ctx, X(ps), y1 + 2, Math.max(1, X(ps + rt) - X(ps)), laneH - 4, C.cobalto, C.paper, 1);
        D.rect(ctx, X(ps + rt), y1 + 2, Math.max(1, X(ps + rt + mt) - X(ps + rt)), laneH - 4, C.marker, C.paper, 1);
        D.rect(ctx, X(rr.r.cs[i]), y2 + 2, Math.max(1, X(rr.r.ce[i]) - X(rr.r.cs[i])), laneH - 4, C.terracota, C.paper, 1);
        if (X(rr.r.ce[i]) - X(rr.r.cs[i]) > 14) D.text(ctx, String(i + 1), (X(rr.r.cs[i]) + X(rr.r.ce[i])) / 2, y2 + laneH / 2 + 4, { align: "center", size: 11, weight: 700, color: C.paper, mono: true });
      }
      D.text(ctx, "tiempo →  " + rr.r.ce[NSHOW - 1].toFixed(0) + " ms para " + NSHOW + " lotes", x0 + W, y2 + laneH + 14, { align: "right", size: 11, color: C.muted });
    }
  }
  view.draw(draw);

  function update() {
    var r1 = sim(N, times(1)), r2 = sim(N, times(2)), t1 = times(1);
    var gpuBound = t1.P <= S.T, why;
    if (S.pre) why = gpuBound
      ? "<span class='good'>✓ Ahora el límite es el modelo: los datos van por delante y el modelo casi nunca espera. Más trucos de tf.data ya no ganarían nada.</span>"
      : "<span class='bad'>⚠ Con prefetch las dos cosas se solapan, pero preparar un lote (" + fc(t1.P, 0) + " ms) tarda más que entrenarlo (" + S.T + " ms): el cuello de botella son <b>los datos</b>.</span> " + (S.cache ? "La cache ya ayuda desde la 2.ª época; para la 1.ª, prueba el map en paralelo." : "Prueba el map en paralelo o la cache.");
    else why = "<span class='bad'>⚠ Sin prefetch todo va en fila: cada lote cuesta " + fc(t1.P + S.T, 0) + " ms (preparar " + fc(t1.P, 0) + " + entrenar " + S.T + ") y el modelo pasa el <b>" + fc(100 * t1.P / (t1.P + S.T), 0) + " %</b> del tiempo esperando.</span>";
    out.set("Preparar un lote tarda <b>" + fc(t1.P, 0) + " ms</b> (leer " + t1.R + " + map " + fc(t1.M, 0) + ") y entrenar con él, <b>" + S.T + " ms</b>." +
      "<br>La 1.ª época (" + N + " lotes) dura <b>" + fc(r1.total / 1000, 2) + " s</b>, con el modelo trabajando el <b>" + fc(100 * r1.util, 0) + " %</b> del tiempo" +
      (Math.abs(r2.total - r1.total) > 20 ? "; desde la 2.ª época, gracias a la cache, <b>" + fc(r2.total / 1000, 2) + " s</b> (" + fc(100 * r2.util, 0) + " %)." : ".") +
      "<br>" + why);
    view.redraw();
  }
  update();
});
