/* Experimento: montar el clasificador de pósters bloque a bloque. Cada bloque conv 3×3 → MaxPool 2×2
   reduce la imagen a la mitad, duplica los filtros y amplía lo que «ve» cada neurona (campo receptivo).
   La cabeza puede aplanar (Flatten) o promediar (GlobalAveragePooling): se ve dónde están los parámetros. */
Lab.register("curso6/c6m2-arquitectura", function (root, api) {
  var S = { bloques: 3, f0: 16, cabeza: "flatten" };

  var ui = api.controls(root);
  ui.slider({ label: "1 · Bloques (convolución + reducción)", min: 1, max: 4, step: 1, value: S.bloques,
    fmt: function (v) { return v; }, onInput: function (v) { S.bloques = v; update(); } });
  ui.segmented({ label: "2 · Filtros del primer bloque", value: "16",
    options: [["8", "8"], ["16", "16"], ["32", "32"]], onChange: function (v) { S.f0 = +v; update(); } });
  ui.segmented({ label: "3 · Cómo se pasa a la cabeza", value: "flatten",
    options: [["flatten", "Flatten (aplanar)"], ["gap", "GlobalAvgPool (promediar)"]], onChange: function (v) { S.cabeza = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 1.6, minH: 420, maxH: 440, label: "Esquema del clasificador de pósters: cada bloque convolucional encoge la imagen y añade filtros; abajo, barras con los parámetros de cada capa" });

  function capas() {
    var L = [], lado = 32, cin = 3, rf = 1, salto = 1, b, cout;
    L.push({ nombre: "entrada", lado: 32, c: 3, p: 0, tipo: "in", rf: 1 });
    for (b = 0; b < S.bloques; b++) {
      cout = S.f0 * Math.pow(2, b);
      rf += 2 * salto;
      L.push({ nombre: "conv " + (b + 1), lado: lado, c: cout, p: 9 * cin * cout + cout, tipo: "conv", rf: rf });
      rf += salto; salto *= 2; lado = lado / 2;
      L.push({ nombre: "pool " + (b + 1), lado: lado, c: cout, p: 0, tipo: "pool", rf: rf });
      cin = cout;
    }
    var plano = S.cabeza === "flatten" ? lado * lado * cin : cin;
    L.push({ nombre: S.cabeza === "flatten" ? "Flatten" : "GAP", lado: 0, n: plano, p: 0, tipo: "flat" });
    L.push({ nombre: "Dense 64", lado: 0, n: 64, p: plano * 64 + 64, tipo: "dense" });
    L.push({ nombre: "sigmoide", lado: 0, n: 1, p: 64 + 1, tipo: "out" });
    return L;
  }

  var fmtN = function (n) { return n.toLocaleString("es-ES"); };

  function draw(ctx, w, h, C) {
    var L = capas(), n = L.length, i;
    var colW = (w - 16) / n, estrecho = colW < 52;
    var top = 22, alto = h * (estrecho ? 0.34 : 0.5), gap = 4;
    var maxC = 0; L.forEach(function (l) { if (l.c) maxC = Math.max(maxC, l.c); });
    var total = 0; L.forEach(function (l) { total += l.p; });
    api.d.text(ctx, estrecho ? "Forma de cada capa (alto = tamaño)" : "Forma de cada capa (alto = tamaño de la imagen; ancho = nº de filtros)", 8, 14, { size: 11, color: C.muted });
    for (i = 0; i < n; i++) {
      var l = L[i], cx = 8 + colW * i + colW / 2, bw, bh, col;
      if (l.tipo === "flat" || l.tipo === "dense" || l.tipo === "out") {
        bw = Math.max(6, colW * 0.28);
        bh = l.tipo === "out" ? 10 : Math.max(14, Math.min(alto, alto * Math.log(l.n + 1) / Math.log(8193)));
        col = l.tipo === "out" ? C.terracota : C.oliva;
      } else {
        bh = Math.max(8, alto * l.lado / 32);
        bw = Math.max(5, (colW - gap) * (l.tipo === "in" ? 0.25 : 0.25 + 0.6 * l.c / maxC));
        col = l.tipo === "in" ? C.line : l.tipo === "conv" ? C.cobalto : C.cobaltoWash;
      }
      var y0 = top + (alto - bh) / 2;
      api.d.rect(ctx, cx - bw / 2, y0, bw, bh, col, C.ink2, 0.6);
      var etiqueta = l.lado ? l.lado + "×" + l.lado + "×" + l.c : String(l.n);
      if (estrecho) {           // en móvil: etiquetas al tresbolillo para que no se pisen
        var dy = (i % 3) * 27;
        api.d.line(ctx, cx, top + alto + 2, cx, top + alto + 4 + dy, C.line, 1);
        api.d.text(ctx, etiqueta, cx, top + alto + 14 + dy, { align: "center", size: 11, mono: true, color: C.ink2 });
        api.d.text(ctx, l.nombre, cx, top + alto + 26 + dy, { align: "center", size: 11, color: C.muted });
      } else {
        api.d.text(ctx, etiqueta, cx, top + alto + 14, { align: "center", size: 11, mono: true, color: C.ink2 });
        api.d.text(ctx, l.nombre, cx, top + alto + 28, { align: "center", size: 11, color: C.muted });
      }
    }
    // barras de parámetros
    var by = top + alto + (estrecho ? 96 : 48), bh2 = h - by - 8, maxP = 0;
    L.forEach(function (l) { maxP = Math.max(maxP, l.p); });
    api.d.text(ctx, "Parámetros de cada capa (% del total)", 8, by, { size: 11, color: C.muted });
    for (i = 0; i < n; i++) {
      var p = L[i].p; if (!p) continue;
      var cx2 = 8 + colW * i + colW / 2, hh = Math.max(2, (bh2 - 26) * p / maxP), wB = Math.max(6, colW * 0.5);
      var c2 = L[i].tipo === "conv" ? C.cobalto : L[i].tipo === "out" ? C.terracota : C.oliva;
      api.d.rect(ctx, cx2 - wB / 2, by + bh2 - hh - 4, wB, hh, c2);
      var pct = Math.round(100 * p / total);
      api.d.text(ctx, pct + "%", cx2, by + bh2 - hh - 8, { align: "center", size: 11, weight: 600, color: C.ink });
    }
  }

  function update() {
    view.redraw();
    var L = capas(), total = 0, densa = 0, conv = 0, ultimo = null;
    L.forEach(function (l) { total += l.p; if (l.tipo === "dense") densa = l.p; if (l.tipo === "conv") conv += l.p; if (l.tipo === "pool") ultimo = l; });
    var rf = Math.min(ultimo.rf, 32), pl = S.cabeza === "flatten" ? ultimo.lado * ultimo.lado * ultimo.c : ultimo.c;
    out.set("El modelo tiene <b>" + fmtN(total) + "</b> números que aprender (parámetros): <b>" + fmtN(conv) + "</b> en las convoluciones y <b>" + fmtN(densa) +
      "</b> en la capa Dense(64), que es el <b>" + Math.round(100 * densa / total) + " %</b> del total.<br>" +
      "Cada bloque reduce la imagen a la mitad y duplica los filtros: tras " + S.bloques + (S.bloques === 1 ? " bloque" : " bloques") + " queda un mapa de <b>" + ultimo.lado + "×" + ultimo.lado + "</b> con <b>" + ultimo.c +
      "</b> filtros, y cada punto de ese mapa «ve» una zona de <b>" + rf + "×" + rf + "</b> píxeles del póster" + (ultimo.rf >= 32 ? " (ya el póster entero)." : ".") + "<br>" +
      (S.cabeza === "flatten"
        ? "Flatten pone en fila todos esos números (<b>" + fmtN(pl) + "</b>) y cada una de las 64 neuronas de la Dense se conecta con todos ellos." +
          (densa / total > 0.6 ? "<br><span class='bad'>⚠ Casi todo el modelo está en la cabeza densa: muchos parámetros que pueden memorizar.</span>" : "")
        : "<span class='good'>✓ GlobalAvgPool resume cada mapa en un solo número (su media): a la Dense le llegan solo <b>" + fmtN(pl) + "</b> números y la cabeza adelgaza.</span>"));
  }
  view.draw(draw); update();
});
