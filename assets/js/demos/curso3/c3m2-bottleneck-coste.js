/* Experimento: cómo recortar el coste de una convolución. Compara parámetros y multiplicaciones de:
   (A) 5×5 directa frente a 1×1 + 5×5 (Inception), (B) k×k normal frente a separable en profundidad (MobileNet),
   (C) dos 3×3 frente a un cuello de botella 1×1 → 3×3 → 1×1 (ResNet-50). Los números son exactos. */
Lab.register("curso3/c3m2-bottleneck-coste", function (root, api) {
  var st = { mode: "A", H: 28, cin: 192, cout: 32, k: 5, red: 16 };
  var DEF = {
    A: { H: 28, cin: 192, cout: 32, k: 5, red: 16 },
    B: { H: 56, cin: 64, cout: 128, k: 3, red: 16 },
    C: { H: 14, cin: 256, cout: 256, k: 3, red: 64 }
  };
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

  function variants() {
    var H2 = st.H * st.H, k = st.k, ci = st.cin, co = st.cout, r = st.red;
    if (st.mode === "A") {
      return { title: "Salida " + st.H + "×" + st.H + "×" + co + " a partir de " + st.H + "×" + st.H + "×" + ci, list: [
        { name: k + "×" + k + " directa", params: (k * k * ci + 1) * co, mults: H2 * co * k * k * ci },
        { name: "1×1 (" + r + ") → " + k + "×" + k, params: (ci + 1) * r + (k * k * r + 1) * co, mults: H2 * r * ci + H2 * co * k * k * r }
      ] };
    }
    if (st.mode === "B") {
      return { title: "Salida " + st.H + "×" + st.H + "×" + co + " a partir de " + st.H + "×" + st.H + "×" + ci, list: [
        { name: k + "×" + k + " normal", params: (k * k * ci + 1) * co, mults: H2 * co * k * k * ci },
        { name: k + "×" + k + " separable", params: k * k * ci + ci * co + co, mults: H2 * ci * k * k + H2 * ci * co }
      ] };
    }
    var c = ci, b = r;
    return { title: "Mismo tamaño " + st.H + "×" + st.H + "×" + c + " dentro y fuera", list: [
      { name: "dos 3×3 (bloque básico)", params: 2 * (9 * c * c + c), mults: 2 * H2 * 9 * c * c },
      { name: "1×1 → 3×3 → 1×1 (cuello " + b + ")", params: (c + 1) * b + (9 * b * b + b) + (b + 1) * c, mults: H2 * (c * b + 9 * b * b + b * c) }
    ] };
  }

  var ui = api.controls(root);
  ui.segmented({ label: "1 · Caso", options: [["A", "A · Inception 1×1"], ["B", "B · MobileNet"], ["C", "C · ResNet-50"]], value: "A", onChange: function (v) { st.mode = v; var d = DEF[v]; st.H = d.H; st.cin = d.cin; st.cout = d.cout; st.k = d.k; st.red = d.red; sync(); update(); } });
  var sR = ui.slider({ label: "Canales intermedios (cuello; casos A y C)", min: 4, max: 128, step: 4, value: st.red, onInput: function (v) { st.red = v; update(); } });
  var sCo = ui.slider({ label: "Canales de salida (casos A y B)", min: 16, max: 512, step: 16, value: st.cout, onInput: function (v) { st.cout = v; update(); } });
  var out = api.readout(root);
  var view = api.view(root, { aspect: 2.0, minH: 230, maxH: 290, label: "Barras comparando parámetros y multiplicaciones de dos diseños de convolución" });
  var ui2 = api.controls(root);
  var sH = ui2.slider({ label: "Lado del mapa (H = W)", min: 7, max: 112, step: 7, value: st.H, onInput: function (v) { st.H = v; update(); } });
  var sCi = ui2.slider({ label: "Canales de entrada", min: 16, max: 512, step: 16, value: st.cin, onInput: function (v) { st.cin = v; update(); } });
  var sK = ui2.slider({ label: "Lado del kernel k (casos A y B)", min: 3, max: 7, step: 2, value: st.k, onInput: function (v) { st.k = v; update(); } });
  function sync() { sH.set(st.H, true); sCi.set(st.cin, true); sCo.set(st.cout, true); sK.set(st.k, true); sR.set(st.red, true); }

  view.draw(function (ctx, w, h, C) {
    var D = api.d, V = variants(), a = V.list[0], b = V.list[1];
    var pad = 8, labW = Math.min(150, w * 0.36), bw = w - labW - pad - 70, fs = Math.min(11.5, w / 34);
    D.text(ctx, V.title, pad, 15, { size: Math.max(11, fs), weight: 600, color: C.ink2 });
    function group(y0, title, key, ratioTxt) {
      D.text(ctx, title, pad, y0, { size: Math.max(11, fs), weight: 600, color: C.cobaltoInk });
      var mx = Math.max(a[key], b[key]), rowH = Math.min(30, (h - 60) / 4), i;
      [a, b].forEach(function (v, idx) {
        var y = y0 + 6 + idx * (rowH + 4), len = Math.max(2, v[key] / mx * bw);
        D.text(ctx, v.name, pad, y + rowH / 2 + 4, { size: Math.max(11, Math.min(10.5, w / 36)), color: C.ink });
        D.rect(ctx, labW, y, len, rowH, idx === 0 ? C.terracota : C.oliva);
        D.text(ctx, fmt(v[key]), labW + len + 4, y + rowH / 2 + 4, { size: Math.max(11, Math.min(10.5, w / 36)), mono: true, color: C.ink2 });
      });
      D.text(ctx, ratioTxt, w - pad, y0, { size: Math.max(11, fs), weight: 700, align: "right", color: C.olivaInk });
    }
    var rp = a.params / b.params, rm = a.mults / b.mults;
    function veces(r) { return r >= 1 ? r.toFixed(1).replace(".", ",") + " veces menos" : (1 / r).toFixed(1).replace(".", ",") + " veces MÁS"; }
    group(36, "Parámetros", "params", veces(rp));
    group(36 + 2 * Math.min(30, (h - 60) / 4) + 28, "Multiplicaciones", "mults", veces(rm));
  });

  function update() {
    view.redraw();
    var V = variants(), a = V.list[0], b = V.list[1], rp = a.params / b.params, rm = a.mults / b.mults;
    function x(r) { return r.toFixed(1).replace(".", ","); }
    var html = "Diseño directo (<b>" + a.name + "</b>): " + fmt(a.params) + " parámetros y " + fmt(a.mults) + " multiplicaciones.<br>" +
      "Diseño ahorrador (<b>" + b.name + "</b>): " + fmt(b.params) + " parámetros y " + fmt(b.mults) + " multiplicaciones.<br>";
    html += rm >= 1.5 ? "<span class='good'>✓ El ahorrador hace <b>" + x(rm) + " veces menos</b> multiplicaciones y tiene " + x(rp) + " veces menos parámetros.</span>"
      : rm >= 1 ? "<span class='bad'>⚠ Apenas compensa: solo " + x(rm) + " veces menos multiplicaciones.</span>"
      : "<span class='bad'>⚠ Ya no compensa: el «ahorrador» hace " + x(1 / rm) + " veces <b>más</b> multiplicaciones.</span>";
    if (st.mode === "A") html += "<br>El 1×1 resume primero los " + st.cin + " canales en <b>" + st.red + "</b>, así que el " + st.k + "×" + st.k + " caro trabaja con " + st.red + " canales en vez de con " + st.cin + ".";
    if (st.mode === "B") html += "<br>La separable filtra cada canal por su cuenta (" + st.k + "×" + st.k + ") y luego los mezcla con un 1×1. Su ahorro máximo es k² = " + st.k * st.k + ": con " + st.cout + " canales de salida va por " + x(1 / (1 / st.cout + 1 / (st.k * st.k))) + ".";
    if (st.mode === "C") html += "<br>El primer 1×1 baja de " + st.cin + " a <b>" + st.red + "</b> canales, el 3×3 trabaja con esos pocos y el último 1×1 vuelve a " + st.cin + ".";
    out.set(html);
  }
  update();
});
