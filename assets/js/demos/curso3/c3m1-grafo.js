/* Experimento: construye un grafo de la API funcional (con atajo Add/Concatenate y una rama paralela)
   y calcula las formas y los parámetros que mostraría model.summary(). Add exige formas iguales; Concatenate suma los anchos. */
Lab.register("curso3/c3m1-grafo", function (root, api) {
  var D = api.d, M = api.math;
  var st = { nin: 8, a: 16, b: 16, r: 8, k: 3, skip: "add", branch: false };
  /* Arriba lo que se toca en los pasos y su efecto; luego el dibujo, el resumen y los tamaños a mano */
  var ui = api.controls(root);
  var seg = ui.segmented({ label: "1 · Cómo se une el atajo (de densa_a a la salida de densa_b)", value: "add", options: [["none", "Sin atajo"], ["add", "Add (sumar)"], ["concat", "Concatenate (pegar)"]], onChange: function (v) { st.skip = v; update(); } });
  ui.button("Hacer b ≠ a", function () { st.b = st.a === 16 ? 10 : 16; sB.set(st.b, true); update(); });
  ui.button("Igualar b a a", function () { st.b = st.a; sB.set(st.a, true); update(); }, "primary");
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.1, minH: 250, maxH: 330, label: "Grafo de capas de un modelo funcional con atajo y rama opcional" });
  var lst = api.readout(root);
  var ui2 = api.controls(root);
  var sNin = ui2.slider({ label: "Entradas (datos del usuario)", min: 2, max: 32, step: 1, value: st.nin, onInput: function (v) { st.nin = v; update(); } });
  var sA = ui2.slider({ label: "Neuronas de densa_a (a)", min: 2, max: 64, step: 1, value: st.a, onInput: function (v) { st.a = v; update(); } });
  var sB = ui2.slider({ label: "Neuronas de densa_b (b)", min: 2, max: 64, step: 1, value: st.b, onInput: function (v) { st.b = v; update(); } });
  var sR = ui2.slider({ label: "Neuronas de la rama paralela", min: 2, max: 32, step: 1, value: st.r, onInput: function (v) { st.r = v; update(); } });
  var tg = ui2.toggle({ label: "Añadir rama paralela desde la entrada", value: false, onChange: function (v) { st.branch = v; update(); } });

  function build() {
    var rows = [], err = null, tot = 0, w;
    function dense(name, nin, n, src) { var p = nin * n + n; tot += p; return { n: name + " (Dense) ← " + src, shape: n, p: p, f: nin + "·" + n + " + " + n + " = " + p }; }
    rows.push({ n: "entrada (InputLayer)", shape: st.nin, p: 0, f: "0" });
    rows.push(dense("densa_a", st.nin, st.a, "entrada"));
    rows.push(dense("densa_b", st.a, st.b, "densa_a"));
    w = st.b;
    if (st.skip === "add") {
      if (st.a !== st.b) err = "ValueError: Inputs have incompatible shapes. Received shapes (" + st.a + ",) and (" + st.b + ",)";
      rows.push({ n: "suma (Add) ← densa_a, densa_b", shape: err ? null : st.a, p: 0, f: "0", bad: !!err });
      w = st.a;
    } else if (st.skip === "concat") {
      w = st.a + st.b;
      rows.push({ n: "union (Concatenate) ← densa_a, densa_b", shape: w, p: 0, f: "0" });
    }
    if (!err) {
      if (st.branch) {
        rows.push(dense("densa_r", st.nin, st.r, "entrada"));
        w += st.r;
        rows.push({ n: "union2 (Concatenate) ← anterior, densa_r", shape: w, p: 0, f: "0" });
      }
      rows.push(dense("salida", w, st.k, st.branch || st.skip !== "none" ? "unión" : "densa_b"));
    }
    return { rows: rows, err: err, tot: tot, wOut: w };
  }

  function draw(ctx, w, h, C) {
    var B = build(), nodes = [], i;
    nodes.push({ id: "in", t: "Input", s: st.nin, c: C.paper, nm: "entrada" });
    nodes.push({ id: "a", t: "Dense", s: st.a, c: C.cobaltoWash, nm: "densa_a" });
    nodes.push({ id: "b", t: "Dense", s: st.b, c: C.cobaltoWash, nm: "densa_b" });
    if (st.skip !== "none") nodes.push({ id: "m1", t: st.skip === "add" ? "Add" : "Concat", s: st.skip === "add" ? (B.err ? "?" : st.a) : st.a + st.b, c: B.err ? C.terracotaWash : C.terracotaWash, bad: !!B.err });
    if (st.branch) nodes.push({ id: "m2", t: "Concat", s: B.err ? "?" : B.wOut, c: C.terracotaWash });
    nodes.push({ id: "out", t: "Dense", s: st.k, c: C.olivaWash, soft: true, nm: "salida" });
    var n = nodes.length, cw = w / n, bw = Math.min(86, cw - 14), bh = 48, ym = h * (st.branch ? 0.38 : 0.5), P = {};
    nodes.forEach(function (nd, k) { P[nd.id] = { x: cw * (k + 0.5), y: ym }; });
    var yr = h * 0.82;
    function arrowH(a, b2, col, wd) { D.arrow(ctx, P[a].x + bw / 2, P[a].y, P[b2].x - bw / 2 - 1, P[b2].y, col, wd || 1.6); }
    var order = nodes.map(function (q) { return q.id; });
    /* cadena principal: in→a→b→(m1)→(m2)→out */
    for (i = 0; i < order.length - 1; i++) arrowH(order[i], order[i + 1], B.err && i >= 2 ? C.line : C.ink, 1.6);
    /* atajo */
    if (st.skip !== "none") {
      var xa = P.a.x, xm = P.m1.x, ytop = ym - bh / 2 - 22;
      D.path(ctx, [[xa, ym - bh / 2], [xa, ytop], [xm - 4, ytop]], C.terracota, 2.4);
      D.arrow(ctx, xm - 4, ytop, xm - 4, ym - bh / 2 - 1, C.terracota, 2.4);
      D.text(ctx, "atajo (skip)", (xa + xm) / 2, ytop - 5, { align: "center", size: 11, weight: 700, color: C.terracotaInk });
    }
    /* rama */
    if (st.branch) {
      var xr = (P.a.x + P.b.x) / 2, xend = P.m2.x;
      D.path(ctx, [[P.in.x, ym + bh / 2], [P.in.x, yr], [xr - bw / 2, yr]], C.oliva, 2.4);
      D.rect(ctx, xr - bw / 2, yr - bh / 2 + 2, bw, bh - 4, C.olivaWash, C.ink, 1.4);
      D.text(ctx, "Dense", xr, yr - 3, { align: "center", size: 11, mono: true, weight: 700, color: C.ink });
      D.text(ctx, bw < 72 ? String(st.r) : "(None," + st.r + ")", xr, yr + 11, { align: "center", size: 11, mono: true, color: C.ink2 });
      D.path(ctx, [[xr + bw / 2, yr], [xend - 4, yr]], C.oliva, 2.4);
      D.arrow(ctx, xend - 4, yr, xend - 4, ym + bh / 2 + 1, C.oliva, 2.4);
      D.text(ctx, "rama paralela", xr, yr + bh / 2 + 6, { align: "center", size: 11, weight: 700, color: C.olivaInk });
    }
    nodes.forEach(function (nd) {
      var p = P[nd.id];
      D.rect(ctx, p.x - bw / 2, p.y - bh / 2, bw, bh, nd.c, nd.bad ? "#E5484D" : C.ink, nd.bad ? 3 : 1.6);
      var fs = 11.5;
      D.text(ctx, nd.t, p.x, p.y - 4, { align: "center", size: fs, weight: 700, color: C.ink, mono: true });
      D.text(ctx, nd.bad ? "ERROR" : (bw < 60 ? String(nd.s) : bw < 72 ? "ancho " + nd.s : "(None," + nd.s + ")"), p.x, p.y + 12, { align: "center", size: 11, mono: !(bw < 72), color: nd.bad ? "#E5484D" : C.ink2, weight: nd.bad ? 700 : 400 });
      if (nd.nm) D.text(ctx, nd.nm, p.x, p.y + bh / 2 + 13, { align: "center", size: 11, color: C.muted });
    });
  }
  function update() {
    var B = build(), rows = [];
    B.rows.forEach(function (r) {
      var shp = r.shape === null ? "<span class='bad'>—</span>" : "(None, " + r.shape + ")";
      rows.push((r.bad ? "<span class='bad'>" + r.n + "</span>" : "<b>" + r.n.split(" ")[0] + "</b> " + r.n.split(" ").slice(1).join(" ")) + "<br>&nbsp;&nbsp;" + shp + " · <b>" + (r.p || 0) + "</b> parám." + (r.p ? " <span style='opacity:.75'>(" + r.f + ")</span>" : ""));
    });
    lst.set("<b>Lo que imprimiría <code>model.summary()</code></b> (capa ← de dónde lee · forma · parámetros):<br>" + rows.join("<br>") + (B.err ? "" : "<br><b>Total: " + B.tot + " parámetros</b>"));
    var salida = B.rows[B.rows.length - 1];
    if (B.err) out.set("<span class='bad'><b>⚠ Error al conectar.</b> Add suma casilla a casilla un vector de " + st.a + " (densa_a) con uno de " + st.b + " (densa_b): no miden lo mismo y no se pueden sumar. Keras lo dice <b>antes de ver un solo dato</b>:<br><code>" + B.err + "</code></span><br>Iguala b a a, o usa Concatenate.");
    else out.set((st.skip === "add" ? "<span class='good'>✓ Add suma casilla a casilla dos vectores de " + st.a + ": el resultado sigue midiendo <b>" + st.a + "</b> y la unión no tiene parámetros.</span>"
      : st.skip === "concat" ? "Concatenate <b>pega</b> los dos vectores uno detrás de otro: " + st.a + " + " + st.b + " = <b>" + (st.a + st.b) + "</b> de ancho. La unión no tiene parámetros, pero la capa siguiente recibe más entradas."
      : "Sin atajo es una simple cadena de capas.") +
      (st.branch ? " La rama paralela añade " + (st.nin * st.r + st.r) + " parámetros y ensancha la unión en " + st.r + "." : "") +
      "<br>La capa <b>salida</b> tiene " + salida.f + " parámetros. <b>Total del modelo: " + B.tot + "</b>.");
    view.redraw();
  }
  view.draw(draw); update();
});
