/* Experimento: view / reshape / .T y la memoria. Un tensor es una tira de memoria (storage) más una forma y unos «strides»
   (cuántos pasos de memoria se salta al avanzar un índice). Se calculan de verdad forma, strides y contigüidad. */
Lab.register("curso4/c4m1-memoria", function (root, api) {
  var D = api.d;
  var base = [], i;
  for (i = 1; i <= 12; i++) base.push(i);
  var st = { store: base.slice(), copy: null, op: "v34", msg: "" };
  var OPS = {
    v12: { name: "x", shape: [12], strides: [1] },
    v34: { name: "x.view(3, 4)", shape: [3, 4], strides: [4, 1] },
    v43: { name: "x.view(4, 3)", shape: [4, 3], strides: [3, 1] },
    t43: { name: "x.view(3, 4).T", shape: [4, 3], strides: [1, 4] },
    cont: { name: "x.view(3, 4).T.contiguous()", shape: [4, 3], strides: [3, 1], copy: true }
  };
  var ui = api.controls(root);
  ui.select({ label: "1 · Cómo mira el tensor la misma memoria", value: "v34", options: [["v12", "x  (forma (12,))"], ["v34", "x.view(3, 4)"], ["v43", "x.view(4, 3)"], ["t43", "x.view(3, 4).T  (transpuesta)"], ["cont", "…T.contiguous()  (copia)"]], onChange: function (v) { st.op = v; st.copy = v === "cont" ? makeCopy() : null; st.msg = ""; update(); } });
  ui.button("2 · Probar .view(12) sobre esta vista", function () {
    var o = OPS[st.op];
    st.msg = isContig(o) ? "<span class='good'>✓ <code>.view(12)</code> funciona: la vista lee la memoria en orden, así que basta con mirarla con otra forma.</span>" : "<span class='bad'>⚠ <code>.view(12)</code> falla: «RuntimeError: view size is not compatible with input tensor's size and stride… Use .reshape(...) instead». La vista salta por la memoria y no se puede leer como una tira seguida.</span>";
    update();
  }, "primary");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.55, minH: 320, maxH: 420, label: "La memoria de 12 números seguidos y el tensor (parrilla) que los mira con una forma y unos strides" });
  function makeCopy() {
    var o = OPS.t43, arr = [], r, c;
    for (r = 0; r < o.shape[0]; r++) for (c = 0; c < o.shape[1]; c++) arr.push(base0()[r * o.strides[0] + c * o.strides[1]]);
    return arr;
  }
  function base0() { return st.store; }
  function isContig(o) {
    if (o.shape.length === 1) return o.strides[0] === 1;
    return o.strides[1] === 1 && o.strides[0] === o.shape[1];
  }
  var G = null;
  function draw(ctx, w, h, C) {
    var o = OPS[st.op], rows = o.shape.length === 1 ? 1 : o.shape[0], cols = o.shape.length === 1 ? o.shape[0] : o.shape[1];
    var sr = o.shape.length === 1 ? 0 : o.strides[0], sc = o.strides[o.strides.length - 1], r, c;
    var pad = 10, ms = Math.min(34, (w - 2 * pad) / 12);
    D.text(ctx, "MEMORIA: 12 números seguidos (abajo, su posición)", w / 2, 16, { align: "center", size: 12, weight: 700, color: C.ink });
    var mx = (w - ms * 12) / 2, my = 24;
    for (i = 0; i < 12; i++) {
      var shade = st.op === "cont" ? C.surface : (i % 2 ? C.cobaltoWash : C.paper2);
      D.rect(ctx, mx + i * ms, my, ms, ms, shade, C.ink, 1);
      D.text(ctx, String(st.store[i]), mx + i * ms + ms / 2, my + ms / 2 + 4, { align: "center", size: ms < 24 ? 11 : 12, mono: true, weight: 600, color: C.ink });
      D.text(ctx, String(i), mx + i * ms + ms / 2, my + ms + 11, { align: "center", size: 11, mono: true, color: C.muted });
    }
    var cs = Math.min(44, (w - 2 * pad - 20) / Math.max(cols, 4), (h - my - ms - 130) / Math.max(rows, 3));
    cs = Math.max(20, cs);
    var gx = (w - cols * cs) / 2, gy = my + ms + 62;
    D.text(ctx, "TENSOR " + o.name + " · strides " + (o.shape.length === 1 ? "(1,)" : "(" + o.strides.join(", ") + ")"), w / 2, my + ms + 34, { align: "center", size: w < 480 ? 11 : 12, mono: true, color: C.ink2, weight: 600 });
    G = { gx: gx, gy: gy, cs: cs, rows: rows, cols: cols, sr: sr, sc: sc };
    var src = st.op === "cont" ? st.copy : st.store;
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      var mem = st.op === "cont" ? r * cols + c : r * sr + c * sc;
      var v = src[mem], shade2 = st.op === "cont" ? C.olivaWash : (mem % 2 ? C.cobaltoWash : C.paper2);
      D.rect(ctx, gx + c * cs, gy + r * cs, cs, cs, shade2, C.ink, 1);
      D.text(ctx, String(v), gx + c * cs + cs / 2, gy + r * cs + cs / 2 + 1, { align: "center", size: cs < 28 ? 11 : 13, mono: true, weight: 700, color: C.ink });
      D.text(ctx, "m" + mem, gx + c * cs + cs / 2, gy + r * cs + cs - 5, { align: "center", size: 11, mono: true, color: C.muted });
      if (st.op !== "cont") {
        var ax = mx + mem * ms + ms / 2, ay = my + ms + 14;
        ctx.save(); ctx.globalAlpha = 0.28; D.line(ctx, ax, ay + 2, gx + c * cs + cs / 2, gy + r * cs, C.terracota, 1); ctx.restore();
      }
    }
    if (st.op === "cont") {
      D.text(ctx, "copia nueva: memoria propia (ya no comparte con x)", w / 2, gy + rows * cs + 16, { align: "center", size: 11, color: C.oliva, weight: 600 });
    }
  }
  view.draw(draw);
  view.pointer({ down: function (x, y) {
    var g = G; if (!g) return;
    var c = Math.floor((x - g.gx) / g.cs), r = Math.floor((y - g.gy) / g.cs);
    if (c < 0 || c >= g.cols || r < 0 || r >= g.rows) return;
    if (st.op === "cont") st.copy[r * g.cols + c] += 100;
    else st.store[r * g.sr + c * g.sc] += 100;
    st.msg = st.op === "cont" ? "Has sumado 100 a una casilla: cambia la copia, pero <b>la memoria de x (arriba) no</b>." : "Has sumado 100 a una casilla: el cambio aparece también <b>en la memoria de arriba</b>, y lo verá cualquier otra vista de x.";
    update();
  } });

  function update() {
    var o = OPS[st.op], contig = isContig(o), sh = o.shape.length === 1 ? "(12,)" : "(" + o.shape.join(", ") + ")";
    var h = "<b>" + o.name + "</b>: forma <b>" + sh + "</b>, strides <b>" + (o.shape.length === 1 ? "(1,)" : "(" + o.strides.join(", ") + ")") + "</b>. ";
    if (o.shape.length === 1) h += "Cada casilla lee la posición siguiente de la memoria.";
    else h += "Bajar una fila salta <b>" + o.strides[0] + (o.strides[0] === 1 ? " posición" : " posiciones") + "</b> de memoria y pasar a la columna siguiente, <b>" + o.strides[1] + "</b>: la casilla [i, j] lee la posición i·" + o.strides[0] + " + j·" + o.strides[1] + ".";
    h += "<br>" + (contig ? "Lee la memoria <b>en orden</b> (es contigua)." : "<b>No</b> lee la memoria en orden (no es contigua): va saltando.") +
      " " + (st.op === "cont" ? "Es una <b>copia</b>: tiene su propia memoria y ya no comparte nada con x." : "<b>Comparte</b> la memoria con x: no hay copia.");
    h += "<br>" + (st.msg || "Pulsa una casilla del tensor (la parrilla de abajo) para sumarle 100 y mira dónde más cambia.");
    out.set(h);
    view.redraw();
  }
  update();
});
