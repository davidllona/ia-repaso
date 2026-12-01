/* Experimento: forma (shape) de un tensor, reshape y reducción por ejes.
   Un tensor de 24 números 1..24; reshape nunca reordena los datos, y reduce_sum(axis=k) hace desaparecer el eje k.
   Arriba se dibuja el tensor ANTES; si sumas por un eje, debajo aparece el resultado DESPUÉS. */
Lab.register("curso3/c3m1-formas", function (root, api) {
  var D = api.d;
  var N = 24;
  var st = { rank: 3, dims: [2, 3, 4], axis: "none", keep: false };
  var DIMOPT = [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"], [8, "8"], [12, "12"], [24, "24"], [-1, "-1 (calcúlalo tú)"]];

  /* 1 y 2: lo que se toca primero, antes del dibujo */
  var ui = api.controls(root);
  ui.button("Forma (2, 3, 4)", function () { setShape(3, [2, 3, 4]); }, "primary");
  ui.button("Forma (4, 6)", function () { setShape(2, [4, 6, 1]); });
  ui.button("Forma (24,)", function () { setShape(1, [24, 1, 1]); });
  ui.button("Forma (4, -1)", function () { setShape(2, [4, -1, 1]); });
  var uiR = api.controls(root);
  var selAxis = uiR.select({ label: "2 · Sumar con tf.reduce_sum(…, axis=?)", value: "none", options: [["none", "no sumar"], ["0", "axis=0"], ["1", "axis=1"], ["2", "axis=2"], ["all", "sin axis (sumarlo todo)"]], onChange: function (v) { st.axis = v; fixAxis(); update(); } });
  var tgKeep = uiR.toggle({ label: "keepdims=True (no borrar el eje)", value: false, onChange: function (v) { st.keep = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.9, minH: 320, maxH: 380, label: "Los 24 números dispuestos según la forma elegida y, si sumas por un eje, el resultado debajo" });

  /* 3: forma a mano, debajo del dibujo */
  var ui2 = api.controls(root);
  ui2.segmented({ label: "3 · Número de ejes", value: 3, options: [[1, "1"], [2, "2"], [3, "3"]], onChange: function (v) { st.rank = v; fixAxis(); update(); } });
  var sel = [];
  for (var i = 0; i < 3; i++) (function (i) {
    sel[i] = ui2.select({ label: "Tamaño del eje " + i, value: st.dims[i], options: DIMOPT, onChange: function (v) { st.dims[i] = parseInt(v, 10); update(); } });
  })(i);

  function setShape(r, d) {
    st.rank = r; st.dims = d.slice(); st.axis = "none"; st.keep = false;
    syncUI(); update();
  }
  function syncUI() {
    ui2.el.querySelectorAll(".seg button").forEach(function (b, i) { b.setAttribute("aria-pressed", String(i + 1 === st.rank)); });
    for (var i = 0; i < 3; i++) sel[i].set(st.dims[i]);
    selAxis.set(st.axis); tgKeep.set(st.keep);
  }
  function fixAxis() {
    if (st.axis !== "none" && st.axis !== "all" && parseInt(st.axis, 10) >= st.rank) { st.axis = "none"; selAxis.set("none"); }
  }
  /* Devuelve {ok, shape, msg} resolviendo un posible -1 */
  function resolve() {
    var d = st.dims.slice(0, st.rank), neg = d.filter(function (v) { return v === -1; }).length;
    if (neg > 1) return { ok: false, msg: "Solo puede haber <b>un</b> −1 en la forma: con dos, TensorFlow no sabría cómo repartir los 24 números." };
    var prod = 1; d.forEach(function (v) { if (v !== -1) prod *= v; });
    if (neg === 1) {
      if (N % prod !== 0) return { ok: false, msg: "El −1 tendría que valer 24 ÷ " + prod + ", que no es un número entero. No hay forma de repartir los 24 números así." };
      d = d.map(function (v) { return v === -1 ? N / prod : v; });
      return { ok: true, shape: d, inferred: true, prod: prod };
    }
    if (prod !== N) return { ok: false, msg: "La forma " + fmtShape(d) + " pide <b>" + d.join(" × ") + " = " + prod + "</b> casillas, pero solo hay <b>24</b> números. Reshape nunca crea ni borra números, así que TensorFlow da error (<code>InvalidArgumentError</code>)." };
    return { ok: true, shape: d };
  }
  /* Suma por un eje. Devuelve los valores en orden de filas, la forma resultante, la forma con keepdims y los sumandos de la 1.ª casilla */
  function reduceTensor(shape, axis) {
    var s3 = shape.slice(); while (s3.length < 3) s3.push(1);
    function v(i, j, k) { return 1 + i * s3[1] * s3[2] + j * s3[2] + k; }
    var i, j, k;
    if (axis === "all") {
      var t = 0; for (i = 0; i < s3[0]; i++) for (j = 0; j < s3[1]; j++) for (k = 0; k < s3[2]; k++) t += v(i, j, k);
      return { shape: [], vals: [t], keepShape: shape.map(function () { return 1; }), first: [] };
    }
    var ax = parseInt(axis, 10), vals = [], first = [];
    var A = s3[0], B = s3[1], Cc = s3[2];
    var ia = ax === 0 ? 1 : A, ib = ax === 1 ? 1 : B, ic = ax === 2 ? 1 : Cc;
    for (i = 0; i < ia; i++) for (j = 0; j < ib; j++) for (k = 0; k < ic; k++) {
      var s = 0, n = ax === 0 ? A : ax === 1 ? B : Cc, q;
      for (q = 0; q < n; q++) {
        var val = v(ax === 0 ? q : i, ax === 1 ? q : j, ax === 2 ? q : k);
        s += val; if (!vals.length) first.push(val);
      }
      vals.push(s);
    }
    return { shape: shape.filter(function (_, q) { return q !== ax; }), vals: vals, first: first,
      keepShape: shape.map(function (d, q) { return q === ax ? 1 : d; }) };
  }
  function fmtShape(s) { return s.length === 0 ? "()" : s.length === 1 ? "(" + s[0] + ",)" : "(" + s.join(", ") + ")"; }
  /* nombre visual de cada eje según el rango: el último son columnas, el penúltimo filas, el primero (con 3) bloques */
  function visName(rank, a) {
    var v = a + (3 - rank);
    return v === 0 ? "bloques" : v === 1 ? "filas" : "columnas";
  }

  /* Coloca una cuadrícula d0 bloques × d1 filas × d2 columnas en el rectángulo (x, y, w, h) */
  function layout(s, x, y, w, h, maxSz) {
    var d0 = s[0], d1 = s[1], d2 = s[2], sz;
    for (sz = maxSz; sz >= 9; sz -= 1) {
      var bw = d2 * sz, bh = d1 * sz, g = Math.max(8, sz * 0.5);
      var cols = Math.max(1, Math.floor((w + g) / (bw + g))), rows = Math.ceil(d0 / cols);
      if (bw <= w && rows * (bh + g) - g <= h) {
        var totW = Math.min(d0, cols) * (bw + g) - g, totH = rows * (bh + g) - g;
        return { sz: sz, bw: bw, bh: bh, g: g, cols: cols, ox: x + (w - totW) / 2, oy: y + (h - totH) / 2 };
      }
    }
    return { sz: 9, bw: d2 * 9, bh: d1 * 9, g: 8, cols: d0, ox: x, oy: y };
  }
  function grid(ctx, C, s, L, valueAt, fillFor) {
    var b, ii, jj, n = 0;
    for (b = 0; b < s[0]; b++) {
      var cx = L.ox + (b % L.cols) * (L.bw + L.g), cy = L.oy + Math.floor(b / L.cols) * (L.bh + L.g);
      for (ii = 0; ii < s[1]; ii++) for (jj = 0; jj < s[2]; jj++) {
        var val = valueAt(n++);
        D.rect(ctx, cx + jj * L.sz, cy + ii * L.sz, L.sz, L.sz, fillFor(b), C.ink, 1);
        var txt = String(val);
        if (L.sz >= 7 * txt.length + 6) D.text(ctx, txt, cx + jj * L.sz + L.sz / 2, cy + ii * L.sz + L.sz / 2 + 4, { align: "center", size: L.sz >= 26 ? 12 : 11, mono: true, color: C.ink });
      }
    }
  }
  function pad3(s) { s = s.slice(); while (s.length < 3) s.unshift(1); return s; }

  function draw(ctx, w, h, C) {
    var R = resolve();
    if (!R.ok) {
      D.rect(ctx, 0, 0, w, h, C.terracotaWash);
      D.text(ctx, "Forma imposible", w / 2, h / 2 - 8, { align: "center", size: 18, weight: 700, color: C.terracotaInk });
      D.text(ctx, "los 24 números no caben en esa forma", w / 2, h / 2 + 14, { align: "center", size: 13, color: C.terracotaInk });
      return;
    }
    var palette = [C.cobaltoWash, C.terracotaWash, C.olivaWash];
    var reducing = st.axis !== "none", s = pad3(R.shape), rank = R.shape.length;
    var topH = reducing ? Math.round(h * 0.5) : h;
    /* ANTES */
    D.text(ctx, (reducing ? "ANTES · " : "") + "forma " + fmtShape(R.shape) + (R.inferred ? "  (el −1 se calculó)" : ""), w / 2, 15, { align: "center", size: 12, weight: 700, color: C.ink, mono: true });
    var L = layout(s, 8, 24, w - 16, topH - 24 - 22, 44);
    grid(ctx, C, s, L, function (n) { return n + 1; }, function (b) { return palette[b % 3]; });
    var key = [];
    for (var a = 0; a < rank; a++) key.push("eje " + a + " = " + visName(rank, a) + " (" + R.shape[a] + ")");
    D.text(ctx, key.join(" · "), w / 2, topH - 8, { align: "center", size: 11, color: C.muted });
    if (!reducing) return;
    /* DESPUÉS */
    D.line(ctx, 8, topH + 2, w - 8, topH + 2, C.line, 1, [4, 4]);
    var rd = reduceTensor(R.shape, st.axis);
    var shown = st.keep ? rd.keepShape : rd.shape;
    var titulo = st.axis === "all" ? "DESPUÉS de sumarlo todo · forma " + fmtShape(shown)
      : "DESPUÉS de sumar por el eje " + st.axis + " · forma " + fmtShape(shown);
    D.text(ctx, titulo, w / 2, topH + 20, { align: "center", size: w < 420 ? 11 : 12, weight: 700, color: C.olivaInk, mono: true });
    var rs = pad3(rd.keepShape.length ? rd.keepShape : [1]);
    var L2 = layout(rs, 8, topH + 30, w - 16, h - topH - 30 - 22, 40);
    var sumAxisVis = st.axis === "all" ? -1 : parseInt(st.axis, 10) + (3 - rank);
    grid(ctx, C, rs, L2, function (n) { return rd.vals[n]; }, function (b) { return sumAxisVis === 0 || st.axis === "all" ? C.olivaWash : palette[b % 3]; });
    var nota = st.axis === "all" ? "todo se suma en un solo número"
      : "las " + visName(rank, parseInt(st.axis, 10)) + " se han sumado " + (st.keep ? "y el eje queda con tamaño 1" : "y el eje " + st.axis + " desaparece");
    D.text(ctx, nota, w / 2, h - 8, { align: "center", size: 11, color: C.muted });
  }

  function update() {
    var R = resolve(), s = "";
    if (!R.ok) { out.set("<span class='bad'><b>⚠ Forma imposible.</b> " + R.msg + "</span>"); view.redraw(); return; }
    var shape = R.shape;
    var meaning = shape.join(",") === "2,3,4" ? " (2 series × 3 temporadas × 4 capítulos)" : shape.join(",") === "4,6" ? " (4 series × 6 capítulos)" : shape.join(",") === "24" ? " (24 capítulos en fila)" : "";
    s += "Los 24 números están en forma <b>" + fmtShape(shape) + "</b>" + meaning + ": <b>" + shape.length + "</b> eje" + (shape.length > 1 ? "s" : "") + ", y " + shape.join(" × ") + " = <b>24</b> casillas. ";
    if (R.inferred) s += "El −1 significa «calcúlalo tú»: 24 ÷ " + R.prod + " = <b>" + (N / R.prod) + "</b>. ";
    s += "<br><span class='good'>✓ Siguen en el mismo orden (1, 2, 3…): reshape solo cambia cómo se agrupan.</span>";
    if (st.axis !== "none") {
      var rd = reduceTensor(shape, st.axis);
      var shown = st.keep ? rd.keepShape : rd.shape;
      if (st.axis === "all") {
        s += "<br>Sin <code>axis</code> se suma <b>todo</b>: 1 + 2 + … + 24 = <b>" + rd.vals[0] + "</b>, forma <b>" + fmtShape(shown) + "</b>" + (st.keep ? " (con keepdims, todos los ejes quedan con tamaño 1)." : " (un solo número, sin ejes).");
      } else {
        var ax = parseInt(st.axis, 10);
        s += "<br>Con <code>axis=" + ax + "</code> se suman las <b>" + visName(shape.length, ax) + "</b> (el eje " + ax + ", de tamaño " + shape[ax] + "): la primera casilla del resultado es " + rd.first.join(" + ") + " = <b>" + rd.vals[0] + "</b>. " +
          "La forma pasa de " + fmtShape(shape) + " a <b>" + fmtShape(shown) + "</b>: " +
          (st.keep ? "con <code>keepdims=True</code> el eje " + ax + " no se borra, se queda con tamaño 1." : "el eje " + ax + " <b>desaparece</b>.");
      }
    }
    out.set(s);
    view.redraw();
  }
  view.draw(draw);
  update();
});
