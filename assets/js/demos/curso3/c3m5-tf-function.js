/* Experimento: la caché de trazados de @tf.function.
   Regla (TensorFlow 2.x): para cada argumento Tensor, la clave es (dtype, forma); para un número de Python, el VALOR.
   Si la clave ya está en la caché se reutiliza el grafo; si no, Python vuelve a ejecutar el cuerpo («trazar»).
   Con reduce_retracing=True, al ver otra forma del mismo dtype y rango se traza una versión generalizada (None). */
Lab.register("curso3/c3m5-tf-function", function (root, api) {
  var D = api.d;
  var S = { cache: [], calls: [], traces: 0, reduce: false, msg: "", total: 0 };

  var CALLS = [
    { label: "f(tf.constant(3.0))", kind: "tensor", dtype: "float32", shape: [], val: "3.0" },
    { label: "f(tf.constant(4.0))", kind: "tensor", dtype: "float32", shape: [], val: "4.0" },
    { label: "f(tf.constant([1., 2.]))", kind: "tensor", dtype: "float32", shape: [2] },
    { label: "f(tf.constant([1., 2., 3.]))", kind: "tensor", dtype: "float32", shape: [3] },
    { label: "f(tf.constant([1., 2., 3., 4.]))", kind: "tensor", dtype: "float32", shape: [4] },
    { label: "f(tf.constant(5))", kind: "tensor", dtype: "int32", shape: [], val: "5" }
  ];
  function shapeStr(sh) { return "(" + sh.map(function (d) { return d === null ? "None" : d; }).join(", ") + (sh.length === 1 ? "," : "") + ")"; }
  function sigOf(c) { return c.kind === "py" ? "Python " + c.value : c.dtype + " " + shapeStr(c.shape); }
  /* lo mismo en palabras */
  function human(e, corto) {
    if (e.kind === "py") return "el número de Python " + e.value;
    var tipo = e.dtype === "int32" ? "entero" : "decimal", tipos = e.dtype === "int32" ? "enteros" : "decimales";
    if (!e.shape.length) return "un " + tipo + " suelto";
    if (e.shape[0] === null) return corto ? "vector de cualquier largo" : "vector de " + tipos + " de cualquier longitud";
    return "vector de " + e.shape[0] + " " + tipos;
  }

  function call(c) {
    var sig = sigOf(c), hit = null, i, e;
    for (i = 0; i < S.cache.length; i++) {
      e = S.cache[i];
      if (e.sig === sig) { hit = e; break; }
      if (S.reduce && c.kind === "tensor" && e.relaxed && e.dtype === c.dtype && e.rank === c.shape.length) { hit = e; break; }
    }
    var rec = { trace: false };
    if (hit) {
      hit.uses++;
      S.msg = "<span class='good'>✓ <b>Reutiliza el grafo " + hit.id + "</b></span>: ya había uno para «" + human(hit) + "»" +
        (hit.relaxed ? " (el comodín, que vale para cualquier longitud)" : "") + ". " +
        (c.kind === "tensor" ? "Con tensores el valor no importa: solo cuentan el <b>tipo</b> y la <b>forma</b>. " : "") +
        "Python no ejecuta el cuerpo: es rápido y el <code>print</code> de dentro no sale.";
    } else {
      var nsig = sig, relaxed = false, shape = c.shape;
      if (S.reduce && c.kind === "tensor") {
        var same = S.cache.filter(function (q) { return q.dtype === c.dtype && q.rank === c.shape.length && !q.relaxed && c.shape.length > 0; });
        if (same.length) { shape = c.shape.map(function () { return null; }); nsig = c.dtype + " " + shapeStr(shape); relaxed = true; }
      }
      S.traces++; rec.trace = true;
      var ent = { sig: nsig, uses: 1, id: S.traces, kind: c.kind, value: c.value, dtype: c.dtype, shape: shape, rank: c.shape ? c.shape.length : 0, relaxed: relaxed };
      S.cache.push(ent);
      S.msg = "<span class='bad'>⚠ <b>Traza otra vez</b> (trazado nº " + S.traces + ")</span>: no había grafo para «" + human(c) + "». Python ejecuta todo el cuerpo (lento, y aquí sí sale el <code>print</code>) y se guarda un grafo nuevo en la caché" +
        (relaxed ? ". Como <code>reduce_retracing</code> está activo y ya había visto otra longitud, lo guarda como <b>comodín</b> (<code>None</code> = cualquier longitud)." : ".");
    }
    S.calls.push(rec); if (S.calls.length > 16) S.calls.shift();
    S.total++;
    update();
  }
  function loopPy() {
    var antes = S.traces;
    for (var i = 0; i < 5; i++) call({ kind: "py", value: i });
    S.msg = "<span class='bad'>⚠ <b>Bucle con números de Python</b></span>: para un número de Python cuenta el <b>valor</b>, así que 0, 1, 2, 3 y 4 son cinco firmas distintas → <b>" + (S.traces - antes) + " trazados nuevos</b>. Es el fallo de rendimiento más común (por ejemplo, pasar la época como número)."; update();
  }
  function loopTensor() {
    var antes = S.traces;
    for (var i = 0; i < 5; i++) call({ kind: "tensor", dtype: "int32", shape: [] });
    S.msg = "<span class='good'>✓ <b>Bucle con tensores</b></span>: las 5 llamadas son «un entero suelto», la misma forma → <b>" + (S.traces - antes) + " trazado" + (S.traces - antes === 1 ? "" : "s") + " nuevo" + (S.traces - antes === 1 ? "" : "s") + "</b> y el resto reutiliza. Así se arregla el bucle anterior."; update();
  }

  var ui = api.controls(root);
  CALLS.forEach(function (c) { ui.button(c.label, function () { call(c); }); });
  ui.button("for i in range(5): f(i)", loopPy, "warm");
  ui.button("for i in range(5): f(tf.constant(i))", loopTensor, "warm");
  ui.toggle({ label: "reduce_retracing=True", value: false, onChange: function (v) { S.reduce = v; reset(v ? "Caché vaciada y <code>reduce_retracing</code> <b>activado</b>. Prueba ahora los vectores de 2, 3 y 4." : "Caché vaciada y <code>reduce_retracing</code> desactivado."); } });
  ui.button("Vaciar caché", function () { reset("Caché vacía."); });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.1, minH: 240, maxH: 330, label: "Arriba, las últimas llamadas (naranja = trazó, verde = reutilizó); debajo, los grafos guardados en la caché" });
  function reset(m) { S.cache = []; S.calls = []; S.traces = 0; S.total = 0; S.msg = m + " Pulsa un botón de llamada."; update(); }

  function draw(ctx, w, h, C) {
    var narrow = w < 480, pad = 12, i, e;
    D.text(ctx, "LLAMADAS, una cajita por llamada (la última, a la derecha)", pad, 16, { size: 11, weight: 700, color: C.ink2 });
    var n = 16, gap = 3, bw = Math.min(40, (w - 2 * pad - gap * (n - 1)) / n);
    for (i = 0; i < S.calls.length; i++) {
      var c = S.calls[i], x = pad + i * (bw + gap);
      D.rect(ctx, x, 26, bw, 24, c.trace ? C.terracota : C.olivaWash, c.trace ? C.terracotaInk : C.oliva, 1.5);
      D.text(ctx, c.trace ? "T" : "✓", x + bw / 2, 42, { align: "center", size: 11, weight: 700, color: c.trace ? C.paper : C.olivaInk });
    }
    if (!S.calls.length) D.text(ctx, "todavía ninguna", pad, 42, { size: 11, color: C.muted });
    D.text(ctx, "CACHÉ: un grafo guardado por fila", pad, 76, { size: 11, weight: 700, color: C.ink2 });
    if (!S.cache.length) D.text(ctx, "vacía", pad, 102, { size: 12, color: C.muted });
    var rowH = 24, y0 = 86, maxRows = Math.floor((h - y0 - 6) / (rowH + 4));
    for (i = 0; i < Math.min(S.cache.length, maxRows); i++) {
      e = S.cache[i];
      var y = y0 + i * (rowH + 4);
      D.rect(ctx, pad, y, w - 2 * pad, rowH, e.relaxed ? C.markerWash : C.cobaltoWash, e.relaxed ? C.marker : C.cobalto, 1.5);
      D.text(ctx, "grafo " + e.id + " · " + human(e, narrow) + (narrow ? "" : "  ·  " + e.sig), pad + 8, y + 16, { size: narrow ? 11 : 12, color: C.ink, weight: 600 });
      D.text(ctx, e.uses + (e.uses === 1 ? " uso" : " usos"), w - pad - 8, y + 16, { align: "right", size: narrow ? 11 : 12, color: C.ink2 });
    }
    if (S.cache.length > maxRows) D.text(ctx, "… y " + (S.cache.length - maxRows) + " grafos más", pad, h - 6, { size: 11, color: C.terracotaInk, weight: 600 });
  }
  view.draw(draw);

  function update() {
    var reus = S.total - S.traces;
    out.set((S.msg || "Todavía no has llamado a la función. Pulsa <b>f(tf.constant(3.0))</b>.") +
      "<br>Llevas <b>" + S.total + "</b> llamada" + (S.total === 1 ? "" : "s") + ": <b>" + S.traces + "</b> trazaron (lento) y <b>" + reus + "</b> reutilizaron un grafo (rápido)." +
      (S.cache.length > 6 ? "<br><span class='bad'>⚠ Demasiados trazados: cada uno cuesta decenas o cientos de ms y ocupa memoria. TensorFlow avisa con «triggered tf.function retracing».</span>" : ""));
    view.redraw();
  }
  update();
});
